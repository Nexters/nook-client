import type { CSSProperties, ImgHTMLAttributes, ReactNode } from 'react';
import type { RecapBackdrop } from './RecapBackdropEditor';
import { hourLabel, MOOD_LABEL, type MyRecap, type RecapMoodTag } from './recapData';

export type RecapColor = 'blue' | 'yellow' | 'green' | 'pink' | 'purple';

export interface RecapSlide {
  key: RecapColor;
  /** 다음 장으로 넘어가기까지(ms). 진행 막대가 이 시간 동안 찬다. */
  ms: number;
  /** 사진이 화면을 채우는 장. 로고를 흰색으로 그린다. */
  photo?: boolean;
  /** 어두운 장: 결산 사진을 흐려 깔고 미색 글자를 쓴다. 없으면 nook 색을 흐려 섞은 밝은 바탕에 검정 글자. */
  tone?: 'dark';
  /** 이 장의 배경 기본값(사진 번호 · 색 등). 로컬 편집기에서 고친 값이 있으면 그쪽이 이긴다. */
  backdrop?: Partial<RecapBackdrop>;
  render: (recap: MyRecap) => ReactNode;
}

const fmt = (n: number) => n.toLocaleString('ko-KR');
/** 순위 목록의 n번째 이름. 목록이 비어 있어도 빈 칸으로 그린다. */
const nameAt = (list: [string, number][], n: number) => list[n]?.[0] ?? '';
const moodAt = (list: [RecapMoodTag, number][], n: number) => {
  const tag = list[n]?.[0];
  return tag ? MOOD_LABEL[tag] : '';
};
type Vars = CSSProperties & Record<`--${string}`, string | number>;
/** 등장 애니메이션 종류와 시작 지연(초) */
const a = (kind: string, delay = 0, style?: CSSProperties) => ({
  'data-a': kind,
  style: { ...style, '--d': delay } as Vars,
});

/** 각 자리가 0→9 를 한 바퀴 돌고 제자리에 서는 숫자. 쉼표는 그대로 둔다. */
function Roll({ value, delay = 0 }: { value: string; delay?: number }) {
  let k = 0;
  return (
    <>
      {[...value].map((ch, idx) => {
        if (!/\d/.test(ch)) {
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: 고정 순서 목록
              key={idx}
              className="c"
            >
              {ch}
            </span>
          );
        }
        const i = k++;
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: 고정 순서 목록
            key={idx}
            className="dg"
            style={{ '--d': (delay + i * 0.08).toFixed(2) } as Vars}
          >
            <span style={{ '--to': `-${10 + Number(ch)}em` } as Vars}>
              {'01234567890123456789'.split('').map((x, j) => (
                <i
                  // biome-ignore lint/suspicious/noArrayIndexKey: 고정 순서 목록
                  key={j}
                >
                  {x}
                </i>
              ))}
            </span>
          </span>
        );
      })}
    </>
  );
}

function Img({ src, ...rest }: { src: string } & ImgHTMLAttributes<HTMLImageElement>) {
  // 네이버 플레이스 이미지는 리퍼러가 있으면 막혀서 늘 no-referrer 로 부른다.
  return <img src={src} alt="" referrerPolicy="no-referrer" draggable={false} {...rest} />;
}

function MoodRow({
  moods,
  order,
  reverse,
  seconds,
}: {
  moods: [RecapMoodTag, number][];
  order: number[];
  reverse?: boolean;
  seconds: number;
}) {
  const chips = order.map((k) => (
    <span key={k} className={`tagc ${k === 0 ? 'r1' : k === 1 ? 'r2' : ''}`}>
      <i>{k + 1}</i>
      {moodAt(moods, k)}
    </span>
  ));
  return (
    // 같은 줄을 두 번 이어 붙여 -50% 만큼 흘리면 끊김 없이 돈다.
    <div className={`track ${reverse ? 'rev' : ''}`} style={{ '--t': `${seconds}s` } as Vars}>
      {chips}
      {order.map((k) => (
        <span key={`b${k}`} aria-hidden className={`tagc ${k === 0 ? 'r1' : k === 1 ? 'r2' : ''}`}>
          <i>{k + 1}</i>
          {moodAt(moods, k)}
        </span>
      ))}
    </div>
  );
}

/** 동네 장 썸네일 원: 장 수와 원 반지름(px). 바깥에서 모여든 뒤 원 전체가 아주 느리게 돈다. */
const HOOD_RING_COUNT = 5;
const HOOD_RING_RADIUS = 108;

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

export const RECAP_SLIDES: [RecapSlide, ...RecapSlide[]] = [
  {
    key: 'blue',
    ms: 9000,
    backdrop: { tint: 'nook-blue' },
    render: (r) => (
      <>
        <PixelMap
          shapes={[
            { pixels: digitsPixels(String(r.year)), col: 1, row: 6, at: 0.6 },
            { pixels: lettersPixels('RECAP'), col: 1, row: 15, at: 0.95 },
            { pixels: NOOK_PIXELS, col: 1, row: 24, at: 1.3 },
          ]}
        />
      </>
    ),
  },
  {
    key: 'yellow',
    ms: 4600,
    backdrop: {
      shade: 0,
      brightness: 1.24,
      blur: 70,
      tint: 'pink',
      saturate: 1.05,
      tintAmount: 0.55,
    },
    render: (r) => (
      <>
        <i
          className="recap-blob"
          {...a('pop', 0, { width: 300, height: 300, right: -120, top: -90 })}
        />
        <div className="recap-box">
          <p className="ey" {...a('rise', 0.1)}>
            올해 {r.nickname}님이
            <br />
            누크에 담은 장소
          </p>
          <p className="big mt-auto" style={{ fontSize: 80, marginLeft: -4 }}>
            <Roll value={fmt(r.totals.places)} delay={0.3} />
            <span className="u" {...a('rise', 0.9)}>
              곳
            </span>
          </p>
          <p className="p" {...a('rise', 1.3, { marginTop: 12, marginBottom: 'auto' })}>
            하루에 <b>한 곳</b> 꼴로 꾸준히 모았어요.
          </p>
        </div>
      </>
    ),
  },
  {
    key: 'purple',
    ms: 4600,
    backdrop: { photo: 3 },
    render: (r) => (
      <div className="recap-box">
        <p className="h" {...a('rise', 0.1)}>
          그렇게
          <br />
          모인 것들
        </p>
        <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
          게시물 하나에서 장소를 평균
          <br />
          <b>{(r.totals.places / r.totals.posts).toFixed(1)}곳</b>씩 꺼내 담았어요.
        </p>
        <div className="stat mt-auto">
          <p className="p" {...a('rise', 0.3)}>
            담아 간 게시물
          </p>
          <p className="big">
            <Roll value={fmt(r.totals.posts)} delay={0.35} />
            <span className="u" {...a('rise', 1)}>
              개
            </span>
          </p>
        </div>
        <div className="rule" {...a('growx', 0.8)} />
        <div className="stat" style={{ marginTop: 0 }}>
          <p className="p" {...a('rise', 0.9)}>
            만든 아카이브
          </p>
          <p className="big">
            <Roll value={fmt(r.totals.archives)} delay={0.95} />
            <span className="u" {...a('rise', 1.5)}>
              개
            </span>
          </p>
        </div>
      </div>
    ),
  },
  {
    key: 'green',
    ms: 5200,
    photo: true,
    render: (r) => (
      <>
        <div className="recap-photo">
          <Img src={r.firstSave.imageUrl} data-a="kb" />
        </div>
        <div className="recap-over ivory">
          <p className="eyc" {...a('rise', 0.4)}>
            {r.firstSave.savedOn} · 처음 담은 곳
          </p>
          <p className="title" {...a('rise', 0.55)}>
            {r.firstSave.name}
          </p>
          <p className="sub" {...a('rise', 0.7)}>
            {r.nickname}님의 누크는 여기서 시작됐어요
            <span className="addr">{r.firstSave.area}</span>
          </p>
          <div className="kws">
            {r.firstSave.moods.map((m, i) => (
              <span key={m} {...a('pop', 0.9 + i * 0.08)}>
                {MOOD_LABEL[m]}
              </span>
            ))}
          </div>
        </div>
      </>
    ),
  },
  {
    key: 'pink',
    ms: 4600,
    backdrop: { tint: 'gray-30' },
    render: (r) => {
      const max = Math.max(...r.months.map((m) => m[1]));
      const peak = r.months.find((m) => m[1] === max)?.[0] ?? '';
      return (
        <div className="recap-box">
          <p className="ey" {...a('rise', 0.1)}>
            가장 많이 담은 달
          </p>
          <p className="word" {...a('rise', 0.2)}>
            {peak}
          </p>
          <div className="bars mt-auto">
            {r.months.map(([m, v], i) => (
              <div key={m} className={v === max ? 'pk' : ''}>
                <em {...a('rise', 0.7 + i * 0.08)}>{fmt(v)}</em>
                <i
                  data-a="growy"
                  style={
                    {
                      '--h': `${Math.round((v / max) * 100)}%`,
                      '--d': (0.4 + i * 0.08).toFixed(2),
                    } as Vars
                  }
                />
                <small>{m}</small>
              </div>
            ))}
          </div>
        </div>
      );
    },
  },
  {
    key: 'yellow',
    ms: 4600,
    backdrop: { tint: 'ivory' },
    render: (r) => {
      return (
        <div className="recap-box">
          <p className="ey" {...a('rise', 0.1)}>
            {r.nickname}님의 동네
          </p>
          <p className="word" {...a('rise', 0.2, { fontSize: 60 })}>
            {nameAt(r.hoods, 0)}
          </p>
          <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
            올해 담은 장소 중 <b>{fmt(r.hoods[0]?.[1] ?? 0)}곳</b>이 {nameAt(r.hoods, 0)}에 있어요.
          </p>
          {/* 이 동네 게시물 썸네일: 바깥에서 원 위 자리로 천천히 모여들고, 모인 뒤에는 원이 느리게 돈다 */}
          <div className="hood-ring" aria-hidden>
            <div className="orbit">
              {r.hoodPostImages.slice(0, HOOD_RING_COUNT).map((src, i, all) => {
                const deg = (360 / all.length) * i;
                const rad = (deg * Math.PI) / 180;
                // 자기 자리에서 원 바깥쪽으로 더 멀리(화면 밖) 떨어진 곳에서 출발한다
                const out = 300;
                return (
                  <div
                    key={src}
                    className="slot"
                    style={
                      {
                        '--x': `${Math.round(Math.sin(rad) * HOOD_RING_RADIUS)}px`,
                        '--y': `${Math.round(-Math.cos(rad) * HOOD_RING_RADIUS)}px`,
                      } as Vars
                    }
                  >
                    <span className="up">
                      <Img
                        src={src}
                        data-a="gather"
                        style={
                          {
                            '--ox': `${Math.round(Math.sin(rad) * out)}px`,
                            '--oy': `${Math.round(-Math.cos(rad) * out)}px`,
                            '--d': (0.3 + i * 0.12).toFixed(2),
                          } as Vars
                        }
                      />
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    key: 'blue',
    ms: 4600,
    backdrop: { tint: 'sky' },
    render: (r) => (
      <>
        <i
          className="recap-blob"
          {...a('pop', 0, { width: 280, height: 280, right: -130, top: -120 })}
        />
        <div className="recap-box">
          <p className="h" {...a('rise', 0.1)}>
            {nameAt(r.hoods, 0)}에서 담은
            <br />
            {r.nickname}님의 장소들
          </p>
          {/* 장소 순위 목록 UI(번호 · 동그란 사진 · 이름 · 주소)는 결산 안에서 이 모양으로 통일한다 */}
          <ol className="rows">
            {r.hoodPlaces.map((p, i) => (
              <li key={p.name} {...a('left', 0.35 + i * 0.1)}>
                <em className="n">{i + 1}</em>
                <Img src={p.imageUrl} />
                <div className="t">
                  <b>{p.name}</b>
                  <span>{p.area}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </>
    ),
  },
  {
    key: 'pink',
    ms: 5000,
    // 상위 % 장에 쓰던 배경: 회색 사진에 nook-blue 를 옅게 덮는다
    backdrop: { photo: 4, tint: 'nook-blue' },
    render: (r) => (
      <div className="recap-box">
        <p className="h" {...a('rise', 0.1)}>
          '{moodAt(r.moods, 0)}'와 '{moodAt(r.moods, 1)}'를
          <br />
          가장 많이 찾았어요
        </p>
        <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
          담은 장소에 붙은 무드 태그 순위예요.
        </p>
        <div className="flow mt-auto" {...a('rise', 0.4)}>
          <MoodRow moods={r.moods} order={[1, 2, 3, 0]} seconds={22} />
          <MoodRow moods={r.moods} order={[4, 5, 2, 6]} seconds={26} reverse />
          <MoodRow moods={r.moods} order={[7, 8, 1, 9]} seconds={20} />
        </div>
      </div>
    ),
  },
  {
    key: 'purple',
    ms: 5200,
    backdrop: { tint: 'red' },
    render: (r) => {
      const cards = r.savedPosts.map((p) => (
        <div key={p.title} className="pc">
          <Img src={p.imageUrl} />
          <b>{p.title}</b>
          <small>{p.savedOn} 저장</small>
        </div>
      ));
      return (
        <div className="recap-box">
          <p className="h" {...a('rise', 0.1)}>
            {r.nickname}님이 올해
            <br />
            담아 간 게시물
          </p>
          <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
            게시물 <b>{fmt(r.totals.posts)}개</b>에서 장소를 꺼내 담았어요.
          </p>
          <div className="flow pcards mt-auto" {...a('rise', 0.35)}>
            <div className="track" style={{ '--t': '26s' } as Vars}>
              {cards}
              {r.savedPosts.map((p) => (
                <div key={`b${p.title}`} className="pc" aria-hidden>
                  <Img src={p.imageUrl} />
                  <b>{p.title}</b>
                  <small>{p.savedOn} 저장</small>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    key: 'yellow',
    ms: 4800,
    render: (r) => (
      <div className="recap-box">
        <p className="h" {...a('rise', 0.1)}>
          올해 누크에서
          <br />
          가장 많이 저장된 게시물
        </p>
        <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
          사람들이 가장 많이 담아 간 게시물이에요.
        </p>
        <ol className="rows">
          {r.nookTopPosts.map((p, i) => (
            <li key={p.title} {...a('left', 0.35 + i * 0.1)}>
              <em className="n">{i + 1}</em>
              <Img src={p.imageUrl} />
              <div className="t">
                <b>{p.title}</b>
                <span>{p.area}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    ),
  },
  {
    key: 'blue',
    ms: 5200,
    photo: true,
    render: (r) => (
      <>
        <div className="recap-photo">
          <Img src={r.nookTopPlace.imageUrl} data-a="kb" />
        </div>
        <div className="recap-over ivory">
          <p className="eyc" {...a('rise', 0.4)}>
            올해 가장 많은 게시물에 나온 곳
          </p>
          <p className="title" {...a('rise', 0.55)}>
            {r.nookTopPlace.name}
          </p>
          <p className="sub" {...a('rise', 0.7)}>
            게시물 {fmt(r.nookTopPlace.postCount)}개에 등장했어요
            <span className="addr">{r.nookTopPlace.area}</span>
          </p>
        </div>
      </>
    ),
  },
  {
    key: 'green',
    ms: 4800,
    tone: 'dark',
    render: (r) => {
      const max = Math.max(...r.hours);
      const peak = r.hours.indexOf(max);
      return (
        <div className="recap-box">
          <p className="ey" {...a('rise', 0.1)}>
            가장 많이 담은 시간
          </p>
          <p className="word" {...a('rise', 0.2, { fontSize: 60 })}>
            {hourLabel(peak)}
          </p>
          <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
            가장 바빴던 날은 <b>{r.busiestDay.date}</b>,
            <br />
            하루에 <b>{r.busiestDay.places}곳</b>을 담았어요.
          </p>
          <div className="mt-auto">
            <div className="hours">
              {r.hours.map((v, h) => (
                <i
                  // biome-ignore lint/suspicious/noArrayIndexKey: 고정 순서 목록
                  key={h}
                  className={h === peak ? 'on' : ''}
                  data-a="growy"
                  style={
                    {
                      '--h': `${Math.max(4, Math.round((v / max) * 100))}%`,
                      '--d': (0.4 + h * 0.025).toFixed(3),
                    } as Vars
                  }
                />
              ))}
            </div>
            <div className="axis">
              <span>0</span>
              <span>6</span>
              <span>12</span>
              <span>18</span>
              <span>24시</span>
            </div>
          </div>
        </div>
      );
    },
  },
  {
    key: 'blue',
    ms: 8000,
    render: (r) => {
      const photos = r.placePhotos.length > 0 ? r.placePhotos : [r.firstSave.imageUrl];
      // 줄마다 시작 사진을 밀어 같은 사진이 세로로 겹쳐 보이지 않게 한다.
      const row = (shift: number) => {
        const list = photos.map((_, i) => photos[(i + shift) % photos.length] ?? '');
        // 한 바퀴(-50%)가 화면보다 길도록 최소 8장을 채운다.
        while (list.length < 8) list.push(...list.slice(0, 8 - list.length));
        return list;
      };
      return (
        <>
          <i
            className="recap-blob"
            {...a('pop', 0, { width: 320, height: 320, left: -140, top: -150 })}
          />
          <div className="recap-box">
            <p className="h" {...a('rise', 0.1)}>
              내년에도 좋은 장소를
              <br />
              함께 모아요
            </p>
          </div>
          <div className="recap-pile" aria-hidden>
            {[
              { shift: 0, t: '38s', rev: false },
              { shift: 5, t: '30s', rev: true },
              { shift: 10, t: '44s', rev: false },
            ].map(({ shift, t, rev }, ri) => {
              const list = row(shift);
              return (
                <div key={shift} className="pile-row" {...a('rise', 0.3 + ri * 0.15)}>
                  <div className={`track${rev ? ' rev' : ''}`} style={{ '--t': t } as Vars}>
                    {[...list, ...list].map((src, i) => (
                      <Img
                        // biome-ignore lint/suspicious/noArrayIndexKey: 같은 사진이 두 번 들어가 순서로 구분한다
                        key={i}
                        src={src}
                        style={{ '--rr': `${((i * 7 + ri * 3) % 11) - 5}deg` } as Vars}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      );
    },
  },
];
