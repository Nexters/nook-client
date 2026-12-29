import type { CSSProperties, ReactNode } from 'react';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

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

/** 칸이 지도처럼 깔리고, 그 위에서 그림(연도 · 누크 캐릭터) 칸이 아래 줄부터 켜진다. 군데군데 칸이 깜빡인다. */
function PixelMap({ shapes }: { shapes: PixelShape[] }) {
  const cells: ReactNode[] = [];
  // 그림 칸이 모두 켜지는 시각(초). 그때까지만 배경 칸이 반짝인다.
  let done = 0;
  for (let row = 0; row < MAP_ROWS; row += 1) {
    for (let col = 0; col < MAP_COLS; col += 1) {
      const shape = shapes.find((s) => s.pixels[row - s.row]?.[col - s.col] === '#');
      // 고정된 의사 난수: 다시 그려도 같은 칸이 깜빡인다.
      const seed = (row * 37 + col * 61 + row * col * 7) % 101;
      const blink = !shape && seed < 6;
      const dist = Math.hypot(col - MAP_COLS / 2, (row - MAP_ROWS / 2) * 0.6);
      const on = shape
        ? shape.at + (shape.pixels.length - (row - shape.row)) * 0.06 + (col % 3) * 0.03
        : 0;
      done = Math.max(done, on + 0.5);
      cells.push(
        <i
          key={`${row}-${col}`}
          className={shape ? 'on' : blink ? 'blink' : undefined}
          style={
            {
              '--d': (dist * 0.04).toFixed(3),
              '--od': on.toFixed(3),
              // 반짝이는 칸마다 0~4초(한 주기)에 고르게 흩어 둔다.
              '--bd': (((row * 13 + col * 29) % 40) / 10).toFixed(1),
            } as Vars
          }
        />,
      );
    }
  }
  return (
    <div
      className="recap-pixmap"
      aria-hidden
      style={{ '--cols': MAP_COLS, '--done': done.toFixed(2) } as Vars}
    >
      {cells}
    </div>
  );
}

/** 표지 — 칸판 위에 연도 · RECAP · 누크 캐릭터가 차례로 켜진다. */
export function RecapCover({ year }: { year: number }) {
  return (
    <>
      <h1 className="sr-only">{year} 누크 연말 결산</h1>
      <PixelMap
        shapes={[
          { pixels: digitsPixels(String(year)), col: 1, row: 6, at: 0.6 },
          { pixels: lettersPixels('RECAP'), col: 1, row: 15, at: 0.95 },
          { pixels: NOOK_PIXELS, col: 1, row: 24, at: 1.3 },
        ]}
      />
    </>
  );
}
