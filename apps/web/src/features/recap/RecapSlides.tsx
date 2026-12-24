import type { CSSProperties, ImgHTMLAttributes, ReactNode } from 'react';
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

export const RECAP_SLIDES: [RecapSlide, ...RecapSlide[]] = [
  {
    key: 'blue',
    ms: 4800,
    render: (r) => {
      const photos = [
        r.hoodPlaces[0],
        r.savedPosts[0],
        r.firstSave,
        r.hoodPlaces[1],
        r.savedPosts[1],
        r.hoodPlaces[2],
        r.savedPosts[3],
      ]
        .flatMap((p) => (p ? [p.imageUrl] : []))
        .filter((src, i, all) => all.indexOf(src) === i);
      const spots: [number, number, number][] = [
        [-22, 18, -8],
        [68, 0, 5],
        [164, 26, -4],
        [266, 4, 7],
        [26, 112, 4],
        [134, 120, 2],
        [240, 108, -5],
      ];
      return (
        <>
          <div className="recap-collage">
            {photos.slice(0, spots.length).map((src, i) => {
              const [left, top, rot] = spots[i] ?? [0, 0, 0];
              return (
                <Img
                  key={src}
                  src={src}
                  data-a="drop"
                  style={
                    {
                      left,
                      top,
                      '--rr': `${rot}deg`,
                      '--d': (0.1 + i * 0.12).toFixed(2),
                    } as Vars
                  }
                />
              );
            })}
          </div>
          <div className="recap-cover">
            <p className="ey" {...a('rise', 0.7)}>
              {r.nickname}님의
            </p>
            <p className="big">
              <Roll value={String(r.year)} delay={0.75} />
            </p>
            <p className="ln" {...a('rise', 1.3)}>
              올해 {r.nickname}님이 누크에 담은 장소를
              <br />
              함께 돌아볼게요
            </p>
          </div>
        </>
      );
    },
  },
  {
    key: 'yellow',
    ms: 4600,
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
    key: 'yellow',
    ms: 4600,
    render: (r) => (
      <>
        <i
          className="recap-blob"
          {...a('pop', 0, { width: 280, height: 280, left: -120, bottom: -110 })}
        />
        <div className="recap-box">
          <p className="ey" {...a('rise', 0.1)}>
            누크에서 장소를 많이 담은 사람
          </p>
          <p className="big mt-auto" style={{ fontSize: 80, marginLeft: -3 }}>
            <span className="u" {...a('rise', 0.2, { marginLeft: 0, marginRight: '0.12em' })}>
              상위
            </span>
            <Roll value={String(r.rankPercent)} delay={0.3} />
            <span className="u" {...a('rise', 0.9)}>
              %
            </span>
          </p>
          <p className="p" {...a('rise', 1.2, { marginTop: 12, marginBottom: 'auto' })}>
            {r.nickname}님은 올해 누구보다 부지런히
            <br />
            좋은 장소를 모았어요.
          </p>
        </div>
      </>
    ),
  },
  {
    key: 'blue',
    ms: 8000,
    render: () => (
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
      </>
    ),
  },
];
