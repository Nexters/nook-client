import { useEffect, useMemo, useRef } from 'react';

/** 누크 로고 캐릭터를 로고 픽셀 2칸 = 1칸으로 옮긴 그림. # 이 켜지는 칸이다. */
const NOOK_PIXELS = [
  '......######......',
  '...############...',
  '..#############...',
  '..#############...',
  '..##############..',
  '.###############..',
  '.################.',
  '.#######.##.#####.',
  '.#######.##.#####.',
  '.################.',
  '##################',
  '.###############..',
  '...############...',
  '....###########...',
  '....##########....',
  '.....###...###....',
];
/** 숫자 픽셀 글꼴(가로 4칸, 세로 7칸) */
const DIGIT_PIXELS: Record<string, string[]> = {
  '0': ['.##.', '#..#', '#..#', '#..#', '#..#', '#..#', '.##.'],
  '1': ['.##.', '..#.', '..#.', '..#.', '..#.', '..#.', '.###'],
  '2': ['.##.', '#..#', '...#', '..#.', '.#..', '#...', '####'],
  '3': ['###.', '...#', '...#', '.##.', '...#', '...#', '###.'],
  '4': ['#..#', '#..#', '#..#', '####', '...#', '...#', '...#'],
  '5': ['####', '#...', '#...', '###.', '...#', '...#', '###.'],
  '6': ['.##.', '#...', '#...', '###.', '#..#', '#..#', '.##.'],
  '7': ['####', '...#', '...#', '..#.', '.#..', '.#..', '.#..'],
  '8': ['.##.', '#..#', '#..#', '.##.', '#..#', '#..#', '.##.'],
  '9': ['.##.', '#..#', '#..#', '.###', '...#', '...#', '.##.'],
};
/** 글자 픽셀 글꼴(가로 3칸, 세로 5칸) */
const LETTER_PIXELS: Record<string, string[]> = {
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  E: ['###', '#..', '##.', '#..', '###'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
};
/** 글자를 한 칸씩 띄워 이어 붙인 픽셀 그림 */
const lettersPixels = (text: string) =>
  Array.from({ length: 5 }, (_, y) =>
    [...text].map((ch) => LETTER_PIXELS[ch]?.[y] ?? '...').join('.'),
  );
/** 숫자를 한 칸씩 띄워 이어 붙인 픽셀 그림 */
const digitsPixels = (text: string) =>
  Array.from({ length: 7 }, (_, y) =>
    [...text].map((ch) => DIGIT_PIXELS[ch]?.[y] ?? '....').join('.'),
  );

/** 표지 칸판: 가로 칸 수, 세로 칸 수 */
const MAP_COLS = 21;
const MAP_ROWS = 48;

interface PixelShape {
  pixels: string[];
  col: number;
  row: number;
  /** 이 그림이 켜지기 시작하는 시각(초) */
  at: number;
}

interface Cell {
  col: number;
  row: number;
  /** 깔리기 시작하는 시각(초) */
  inAt: number;
  /** 그림 칸이 켜지는 시각(초). 그림이 아니면 null */
  onAt: number | null;
  /** 반짝이는 칸의 주기 어긋남(초). 반짝이지 않으면 null */
  blinkShift: number | null;
}

function buildCells(shapes: PixelShape[]) {
  const cells: Cell[] = [];
  // 그림 칸이 모두 켜지는 시각(초). 그때까지만 배경 칸이 반짝인다.
  let done = 0;
  for (let row = 0; row < MAP_ROWS; row += 1) {
    for (let col = 0; col < MAP_COLS; col += 1) {
      const shape = shapes.find((s) => s.pixels[row - s.row]?.[col - s.col] === '#');
      // 고정된 의사 난수: 다시 그려도 같은 칸이 깜빡인다.
      const seed = (row * 37 + col * 61 + row * col * 7) % 101;
      const onAt = shape
        ? shape.at + (shape.pixels.length - (row - shape.row)) * 0.06 + (col % 3) * 0.03
        : null;
      if (onAt !== null) done = Math.max(done, onAt + 0.5);
      cells.push({
        col,
        row,
        inAt: Math.hypot(col - MAP_COLS / 2, (row - MAP_ROWS / 2) * 0.6) * 0.04,
        onAt,
        // 반짝이는 칸마다 한 주기(1.6초)에 고르게 흩어 둔다.
        blinkShift: !shape && seed < 6 ? ((row * 13 + col * 29) % 40) * 0.04 : null,
      });
    }
  }
  return { cells, done };
}

/** 꺼진 칸과 켜진 칸의 불투명도 */
const DIM = 0.08;
const LIT = 0.94;
const GAP = 3;
const RADIUS = 3;
const GLOW = 12;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const easeOut = (t: number) => 1 - (1 - t) ** 2;
const wave = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** 시각 t(초)에 칸의 불투명도와 번지는 빛의 세기(0~1) */
function cellLook(cell: Cell, t: number, done: number): [alpha: number, glow: number] {
  if (cell.blinkShift !== null) {
    const phase = ((t + cell.blinkShift) % 1.6) / 1.6;
    const flash = phase < 0.7 ? 0 : phase < 0.8 ? wave((phase - 0.7) * 10) : wave((1 - phase) * 5);
    const amount = flash * (1 - easeOut(clamp((t - done) / 0.5)));
    return [DIM + 0.61 * amount, 0.75 * amount];
  }
  const shown = easeOut(clamp((t - cell.inAt) / 0.6));
  if (cell.onAt === null || t < cell.onAt) return [DIM * shown, 0];
  const on = t >= cell.onAt + 0.5 ? 1 : 1 - 2 ** (-20 * (t - cell.onAt));
  // 켜진 뒤에는 3.2초마다 숨 쉬듯 살짝 어두워졌다 돌아온다.
  const breathe = wave(Math.max(0, t - cell.onAt - 0.6) / 1.6);
  return [(DIM + (LIT - DIM) * on - 0.18 * breathe) * shown, on * shown];
}

/** 칸 하나와 그 둘레로 번지는 빛을 미리 그려 둔다. 매 프레임 그림자를 계산하지 않기 위해서다. */
function createSprites(size: number, scale: number) {
  const draw = (paint: (context: CanvasRenderingContext2D, path: Path2D) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.ceil((size + GLOW * 2) * scale);
    const context = canvas.getContext('2d');
    if (!context) return canvas;
    context.scale(scale, scale);
    const path = new Path2D();
    // iOS 15 에는 roundRect 가 없다.
    if ('roundRect' in path) path.roundRect(GLOW, GLOW, size, size, RADIUS);
    else (path as Path2D).rect(GLOW, GLOW, size, size);
    context.fillStyle = '#fff';
    paint(context, path);
    return canvas;
  };
  return {
    cell: draw((context, path) => context.fill(path)),
    glow: draw((context, path) => {
      context.shadowColor = '#ffffff66';
      context.shadowBlur = GLOW * scale;
      context.fill(path);
      context.shadowColor = 'transparent';
      context.globalCompositeOperation = 'destination-out';
      context.fill(path);
    }),
  };
}

/** 칸이 지도처럼 깔리고, 그 위에서 그림(연도 · 누크 캐릭터) 칸이 아래 줄부터 켜진다. 칸이 1,000개가 넘어 캔버스 한 장에 그린다. */
function PixelMap({ shapes }: { shapes: PixelShape[] }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const { cells, done } = buildCells(shapes);
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const story = canvas.closest('.recap');
    let sprites: ReturnType<typeof createSprites> | undefined;
    let size = 0;
    let scale = 1;
    let frame = 0;
    let previous: number | undefined;
    let elapsed = 0;

    const draw = (t: number) => {
      if (!sprites) return;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      const box = size + GLOW * 2;
      for (const cell of cells) {
        const [alpha, glow] = still ? [cell.onAt === null ? DIM : LIT, 0] : cellLook(cell, t, done);
        const x = cell.col * (size + GAP) - GLOW;
        const y = cell.row * (size + GAP) - GLOW;
        if (glow > 0) {
          context.globalAlpha = glow;
          context.drawImage(sprites.glow, x, y, box, box);
        }
        context.globalAlpha = alpha;
        context.drawImage(sprites.cell, x, y, box, box);
      }
    };
    const resize = () => {
      scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      size = (canvas.clientWidth - GAP * (MAP_COLS - 1)) / MAP_COLS;
      sprites = size > 0 ? createSprites(size, scale) : undefined;
      draw(elapsed);
    };
    const tick = (now: number) => {
      // 길게 눌러 멈춘 동안에는 시간도 멈춘다.
      if (!story?.classList.contains('is-paused')) {
        elapsed += (now - (previous ?? now)) / 1000;
        draw(elapsed);
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener('resize', resize);
    if (!still) frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(frame);
    };
  }, [shapes]);

  return <canvas ref={ref} className="recap-pixmap" aria-hidden />;
}

/** 표지 — 칸판 위에 연도 · RECAP · 누크 캐릭터가 차례로 켜진다. */
export function RecapCover({ year }: { year: number }) {
  const shapes = useMemo(
    () => [
      { pixels: digitsPixels(String(year)), col: 1, row: 6, at: 0.6 },
      { pixels: lettersPixels('RECAP'), col: 1, row: 15, at: 0.95 },
      { pixels: NOOK_PIXELS, col: 1, row: 24, at: 1.3 },
    ],
    [year],
  );
  return (
    <>
      <h1 className="sr-only">{year} 누크 연말 결산</h1>
      <PixelMap shapes={shapes} />
    </>
  );
}
