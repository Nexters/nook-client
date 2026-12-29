import type { CSSProperties, ImgHTMLAttributes, ReactNode } from 'react';
import { RecapCover } from './RecapCover';
import type { RecapBackdrop } from './recapBackdrop';
import {
  hourLabel,
  josa,
  MOOD_LABEL,
  type MyRecap,
  type RecapMoodTag,
  type RecapPost,
} from './recapData';

export interface RecapSlide {
  id: string;
  /** 다음 장으로 넘어가기까지(ms). 진행 막대가 이 시간 동안 찬다. */
  ms: number;
  /** 이 장의 배경 기본값(사진 번호 · 색 등). 없는 값은 `DEFAULT_BACKDROP` 을 쓴다. */
  backdrop?: Partial<RecapBackdrop>;
  content: ReactNode;
}

const fmt = (n: number) => n.toLocaleString('ko-KR');
type Vars = CSSProperties & Record<`--${string}`, string | number>;
/** 등장 애니메이션 종류와 시작 지연(초) */
const a = (kind: string, delay = 0, style?: CSSProperties) => ({
  'data-a': kind,
  style: { ...style, '--d': delay } as Vars,
});

/** 각 자리가 0→9 를 한 바퀴 돌고 제자리에 서는 숫자. 쉼표는 그대로 둔다. */
function Roll({ value, delay = 0 }: { value: string; delay?: number }) {
  let digits = 0;
  return (
    <>
      <span className="sr-only">{value}</span>
      {[...value].map((ch, idx) => {
        const key = idx;
        if (!/\d/.test(ch)) {
          return (
            <span key={key} aria-hidden className="c">
              {ch}
            </span>
          );
        }
        const order = digits++;
        return (
          <span
            key={key}
            aria-hidden
            className="dg"
            style={{ '--d': (delay + order * 0.08).toFixed(2) } as Vars}
          >
            <span style={{ '--to': `-${10 + Number(ch)}em` } as Vars}>
              {Array.from({ length: 20 }, (_, n) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 0~9 를 두 번 늘어놓은 고정 목록
                <i key={n}>{n % 10}</i>
              ))}
            </span>
          </span>
        );
      })}
    </>
  );
}

/** 사진이 없는 항목은 투명 이미지로 자리와 배경색만 남긴다. */
const BLANK_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

function Img({ src, ...rest }: { src: string } & ImgHTMLAttributes<HTMLImageElement>) {
  // 네이버 플레이스 이미지는 리퍼러가 있으면 막혀서 늘 no-referrer 로 부른다.
  return (
    <img src={src || BLANK_IMAGE} alt="" referrerPolicy="no-referrer" draggable={false} {...rest} />
  );
}

/**
 * 옆으로 끊김 없이 흐르는 줄. 한 바퀴가 화면보다 짧으면 빈틈이 보이므로 `min` 개 이상으로 채운 뒤
 * 같은 줄을 두 번 이어 붙여 -50% 만큼 흘린다. 되풀이한 항목은 스크린리더에서 숨긴다.
 */
function Marquee<T>({
  items,
  min,
  seconds,
  reverse,
  render,
}: {
  items: T[];
  min: number;
  seconds: number;
  reverse?: boolean;
  render: (item: T, index: number, hidden: boolean) => ReactNode;
}) {
  if (items.length === 0) return null;
  const lap = Array.from({ length: Math.ceil(min / items.length) }, () => items).flat();
  return (
    <div className={`track ${reverse ? 'rev' : ''}`} style={{ '--t': `${seconds}s` } as Vars}>
      {[...lap, ...lap].map((item, index) => render(item, index, index >= items.length))}
    </div>
  );
}

/** 무드 태그 세 줄에 놓는 순위(0부터). 1·2위는 여러 줄에 섞어 자주 보이게 한다. */
const MOOD_ROWS = [
  { order: [1, 2, 3, 0], seconds: 22, reverse: false, from: 0 },
  { order: [4, 5, 2, 6], seconds: 26, reverse: true, from: 4 },
  { order: [7, 8, 1, 9], seconds: 20, reverse: false, from: 7 },
];

function MoodRows({ moods }: { moods: [RecapMoodTag, number][] }) {
  return MOOD_ROWS.filter((row) => moods.length > row.from).map((row) => (
    <Marquee
      key={row.from}
      items={row.order.filter((rank) => rank < moods.length)}
      min={4}
      seconds={row.seconds}
      reverse={row.reverse}
      render={(rank, index, hidden) => {
        const tag = moods[rank]?.[0];
        if (!tag) return null;
        return (
          <span
            key={index}
            aria-hidden={hidden}
            className={`tagc ${rank === 0 ? 'r1' : rank === 1 ? 'r2' : ''}`}
          >
            <i>{rank + 1}</i>
            {MOOD_LABEL[tag]}
          </span>
        );
      }}
    />
  ));
}

function moodTitle(moods: [RecapMoodTag, number][]): string {
  const [first, second] = moods.map(([tag]) => MOOD_LABEL[tag]);
  if (!first) return '';
  if (!second) return `'${first}'${josa(first, '을', '를')}`;
  return `'${first}'${josa(first, '과', '와')} '${second}'${josa(second, '을', '를')}`;
}

/** 순위 목록(번호 · 동그란 사진 · 이름 · 주소) — 결산 안의 순위는 모두 이 모양을 쓴다. */
function RankRows({ rows }: { rows: { title: string; area: string; imageUrl: string }[] }) {
  return (
    <ol className="rows">
      {rows.map((row, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: 순서가 고정된 순위 목록
        <li key={i} {...a('left', 0.35 + i * 0.1)}>
          <em className="n">{i + 1}</em>
          <Img src={row.imageUrl} />
          <div className="t">
            <b>{row.title}</b>
            <span>{row.area}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** 사진이 화면을 채우고 아래에 글이 놓이는 장. */
function PhotoSlide({
  imageUrl,
  eyebrow,
  title,
  children,
}: {
  imageUrl: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="recap-photo">
        <Img src={imageUrl} data-a="kb" />
      </div>
      <div className="recap-over ivory">
        <p className="eyc" {...a('rise', 0.4)}>
          {eyebrow}
        </p>
        <p className="title" {...a('rise', 0.55)}>
          {title}
        </p>
        {children}
      </div>
    </>
  );
}

function BigStat({
  label,
  value,
  unit,
  delay,
  className = '',
}: {
  label: string;
  value: number;
  unit: string;
  delay: number;
  className?: string;
}) {
  return (
    <div className={`stat ${className}`}>
      <p className="p" {...a('rise', delay)}>
        {label}
      </p>
      <p className="big">
        <Roll value={fmt(value)} delay={delay + 0.05} />
        <span className="u" {...a('rise', delay + 0.7)}>
          {unit}
        </span>
      </p>
    </div>
  );
}

/** 동네 장 썸네일 원의 최대 장수와 반지름(px). 바깥에서 모여든 뒤 원 전체가 아주 느리게 돈다. */
const HOOD_RING_COUNT = 5;
const HOOD_RING_RADIUS = 108;
/** 썸네일이 출발하는 거리(px) — 화면 밖 */
const HOOD_RING_OUTSIDE = 300;

function HoodRing({ images }: { images: string[] }) {
  return (
    <div className="hood-ring" aria-hidden>
      <div className="orbit">
        {images.slice(0, HOOD_RING_COUNT).map((src, i, all) => {
          const rad = ((2 * Math.PI) / all.length) * i;
          const at = (radius: number) => [
            `${Math.round(Math.sin(rad) * radius)}px`,
            `${Math.round(-Math.cos(rad) * radius)}px`,
          ];
          const [x = '0px', y = '0px'] = at(HOOD_RING_RADIUS);
          const [ox = '0px', oy = '0px'] = at(HOOD_RING_OUTSIDE);
          return (
            <div key={src} className="slot" style={{ '--x': x, '--y': y } as Vars}>
              <span className="up">
                <Img
                  src={src}
                  data-a="gather"
                  style={{ '--ox': ox, '--oy': oy, '--d': (0.3 + i * 0.12).toFixed(2) } as Vars}
                />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PostCard({ post, hidden }: { post: RecapPost; hidden: boolean }) {
  return (
    <div className="pc" aria-hidden={hidden}>
      <Img src={post.imageUrl} />
      <b>{post.title}</b>
      <small>{post.savedOn} 저장</small>
    </div>
  );
}

/** 마지막 장에서 사진이 흐르는 줄. 줄마다 시작 사진을 밀어 같은 사진이 세로로 겹쳐 보이지 않게 한다. */
const PILE_ROWS = [
  { shift: 0, seconds: 38, reverse: false },
  { shift: 5, seconds: 30, reverse: true },
  { shift: 10, seconds: 44, reverse: false },
];

function PhotoPile({ photos }: { photos: string[] }) {
  return (
    <div className="recap-pile" aria-hidden>
      {PILE_ROWS.map(({ shift, seconds, reverse }, row) => {
        const start = photos.length > 0 ? shift % photos.length : 0;
        return (
          <div key={shift} {...a('rise', 0.3 + row * 0.15)}>
            <Marquee
              items={[...photos.slice(start), ...photos.slice(0, start)]}
              min={8}
              seconds={seconds}
              reverse={reverse}
              render={(src, i) => (
                <Img
                  key={i}
                  src={src}
                  style={{ '--rr': `${((i * 7 + row * 3) % 11) - 5}deg` } as Vars}
                />
              )}
            />
          </div>
        );
      })}
    </div>
  );
}

/** 작은 화면에서도 목록이 제목과 겹치지 않는 최대 줄 수 */
const HOOD_PLACE_COUNT = 4;
/** 흐르는 카드에 담는 최대 게시물 수 */
const SAVED_POST_COUNT = 10;

/** 결산 장 목록. 보여줄 데이터가 없는 장은 뺀다 — 표지와 마지막 장은 늘 있다. */
export function recapSlides(recap: MyRecap, nickname: string): RecapSlide[] {
  const slides: RecapSlide[] = [];
  const { totals, firstSave, busiestDay, nookTopPlace } = recap;

  slides.push({
    id: 'cover',
    ms: 9000,
    backdrop: { tint: 'nook-blue' },
    content: <RecapCover year={recap.year} />,
  });

  if (totals.places > 0) {
    slides.push({
      id: 'places',
      ms: 4600,
      backdrop: {
        shade: 0,
        brightness: 1.24,
        blur: 70,
        tint: 'pink',
        saturate: 1.05,
        tintAmount: 0.55,
      },
      content: (
        <div className="recap-box">
          <p className="ey" {...a('rise', 0.1)}>
            올해 {nickname}님이
            <br />
            누크에 담은 장소
          </p>
          <p className="big mt-auto" style={{ fontSize: 80, marginLeft: -4 }}>
            <Roll value={fmt(totals.places)} delay={0.3} />
            <span className="u" {...a('rise', 0.9)}>
              곳
            </span>
          </p>
          <p className="p" {...a('rise', 1.3, { marginTop: 12, marginBottom: 'auto' })}>
            마음에 드는 곳을 하나씩 모았어요.
          </p>
        </div>
      ),
    });
  }

  if (totals.posts > 0 || totals.archives > 0) {
    slides.push({
      id: 'totals',
      ms: 4600,
      backdrop: { photo: 3 },
      content: (
        <div className="recap-box">
          <p className="h" {...a('rise', 0.1)}>
            그렇게
            <br />
            모인 것들
          </p>
          {totals.posts > 0 && totals.places > 0 ? (
            <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
              게시물 하나에서 장소를 평균
              <br />
              <b>{(totals.places / totals.posts).toFixed(1)}곳</b>씩 꺼내 담았어요.
            </p>
          ) : null}
          <BigStat
            className="mt-auto"
            label="담아 간 게시물"
            value={totals.posts}
            unit="개"
            delay={0.3}
          />
          <div className="rule" {...a('growx', 0.8)} />
          <BigStat label="만든 아카이브" value={totals.archives} unit="개" delay={0.9} />
        </div>
      ),
    });
  }

  if (firstSave) {
    slides.push({
      id: 'first-save',
      ms: 5200,
      content: (
        <PhotoSlide
          imageUrl={firstSave.imageUrl}
          eyebrow={`${firstSave.savedOn} · 처음 담은 곳`}
          title={firstSave.name}
        >
          <p className="sub" {...a('rise', 0.7)}>
            {nickname}님의 누크는 여기서 시작됐어요
            <span className="addr">{firstSave.area}</span>
          </p>
          <div className="kws">
            {firstSave.moods.map((mood, i) => (
              <span key={mood} {...a('pop', 0.9 + i * 0.08)}>
                {MOOD_LABEL[mood]}
              </span>
            ))}
          </div>
        </PhotoSlide>
      ),
    });
  }

  const monthMax = Math.max(0, ...recap.months.map(([, count]) => count));
  if (monthMax > 0) {
    slides.push({
      id: 'months',
      ms: 4600,
      backdrop: { tint: 'gray-30' },
      content: (
        <div className="recap-box">
          <p className="ey" {...a('rise', 0.1)}>
            가장 많이 담은 달
          </p>
          <p className="word" {...a('rise', 0.2)}>
            {recap.months.find(([, count]) => count === monthMax)?.[0]}
          </p>
          <div className="bars mt-auto">
            {recap.months.map(([month, count], i) => (
              <div key={month} className={count === monthMax ? 'pk' : ''}>
                <em {...a('rise', 0.7 + i * 0.08)}>{fmt(count)}</em>
                <i
                  data-a="growy"
                  style={
                    {
                      // 숫자와 달 이름 몫(약 20%)을 남겨야 큰 막대끼리도 높이 차이가 난다.
                      '--h': `${Math.round((count / monthMax) * 80)}%`,
                      '--d': (0.4 + i * 0.08).toFixed(2),
                    } as Vars
                  }
                />
                <small>{month}</small>
              </div>
            ))}
          </div>
        </div>
      ),
    });
  }

  const [topHood] = recap.hoods;
  if (topHood) {
    const [hood, count] = topHood;
    slides.push({
      id: 'hood',
      ms: 4600,
      backdrop: { tint: 'ivory' },
      content: (
        <div className="recap-box">
          <p className="ey" {...a('rise', 0.1)}>
            {nickname}님의 동네
          </p>
          <p className="word" {...a('rise', 0.2, { fontSize: 60 })}>
            {hood}
          </p>
          <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
            올해 담은 장소 중 <b>{fmt(count)}곳</b>이 {hood}에 있어요.
          </p>
          <HoodRing images={[...new Set(recap.hoodPostImages)]} />
        </div>
      ),
    });

    if (recap.hoodPlaces.length > 0) {
      slides.push({
        id: 'hood-places',
        ms: 4600,
        backdrop: { tint: 'sky' },
        content: (
          <div className="recap-box">
            <p className="h" {...a('rise', 0.1)}>
              {hood}에서 담은
              <br />
              {nickname}님의 장소들
            </p>
            <RankRows
              rows={recap.hoodPlaces
                .slice(0, HOOD_PLACE_COUNT)
                .map(({ name, ...place }) => ({ title: name, ...place }))}
            />
          </div>
        ),
      });
    }
  }

  if (recap.moods.length > 0) {
    slides.push({
      id: 'moods',
      ms: 5000,
      backdrop: { photo: 4, tint: 'nook-blue' },
      content: (
        <div className="recap-box">
          <p className="h" {...a('rise', 0.1)}>
            {moodTitle(recap.moods)}
            <br />
            가장 많이 찾았어요
          </p>
          <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
            담은 장소에 붙은 무드 태그 순위예요.
          </p>
          <div className="flow mt-auto" {...a('rise', 0.4)}>
            <MoodRows moods={recap.moods.slice(0, 10)} />
          </div>
        </div>
      ),
    });
  }

  if (recap.savedPosts.length > 0) {
    slides.push({
      id: 'saved-posts',
      ms: 5200,
      backdrop: { tint: 'red' },
      content: (
        <div className="recap-box">
          <p className="h" {...a('rise', 0.1)}>
            {nickname}님이 올해
            <br />
            담아 간 게시물
          </p>
          <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
            게시물 <b>{fmt(totals.posts)}개</b>에서 장소를 꺼내 담았어요.
          </p>
          <div className="flow pcards mt-auto" {...a('rise', 0.35)}>
            <Marquee
              items={recap.savedPosts.slice(0, SAVED_POST_COUNT)}
              min={4}
              seconds={26}
              render={(post, i, hidden) => <PostCard key={i} post={post} hidden={hidden} />}
            />
          </div>
        </div>
      ),
    });
  }

  if (recap.nookTopPosts.length > 0) {
    slides.push({
      id: 'nook-top-posts',
      ms: 4800,
      content: (
        <div className="recap-box">
          <p className="h" {...a('rise', 0.1)}>
            올해 누크에서
            <br />
            가장 많이 저장된 게시물
          </p>
          <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
            사람들이 가장 많이 담아 간 게시물이에요.
          </p>
          <RankRows rows={recap.nookTopPosts.slice(0, 3)} />
        </div>
      ),
    });
  }

  if (nookTopPlace) {
    slides.push({
      id: 'nook-top-place',
      ms: 5200,
      content: (
        <PhotoSlide
          imageUrl={nookTopPlace.imageUrl}
          eyebrow="올해 가장 많은 게시물에 나온 곳"
          title={nookTopPlace.name}
        >
          <p className="sub" {...a('rise', 0.7)}>
            게시물 {fmt(nookTopPlace.postCount)}개에 등장했어요
            <span className="addr">{nookTopPlace.area}</span>
          </p>
        </PhotoSlide>
      ),
    });
  }

  const hourMax = Math.max(0, ...recap.hours);
  if (hourMax > 0) {
    const peak = recap.hours.indexOf(hourMax);
    slides.push({
      id: 'hours',
      ms: 4800,
      content: (
        <div className="recap-box">
          <p className="ey" {...a('rise', 0.1)}>
            가장 많이 담은 시간
          </p>
          <p className="word" {...a('rise', 0.2, { fontSize: 60 })}>
            {hourLabel(peak)}
          </p>
          {busiestDay ? (
            <p className="p" {...a('rise', 0.25, { marginTop: 12 })}>
              가장 바빴던 날은 <b>{busiestDay.date}</b>,
              <br />
              하루에 <b>{fmt(busiestDay.places)}곳</b>을 담았어요.
            </p>
          ) : null}
          <div className="mt-auto" aria-hidden>
            <div className="hours">
              {recap.hours.map((count, hour) => (
                <i
                  // biome-ignore lint/suspicious/noArrayIndexKey: 0~23시 고정 순서
                  key={hour}
                  className={hour === peak ? 'on' : ''}
                  data-a="growy"
                  style={
                    {
                      '--h': `${Math.max(4, Math.round((count / hourMax) * 100))}%`,
                      '--d': (0.4 + hour * 0.025).toFixed(3),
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
      ),
    });
  }

  slides.push({
    id: 'closing',
    ms: 8000,
    content: (
      <>
        <div className="recap-box">
          <p className="h" {...a('rise', 0.1)}>
            내년에도 좋은 장소를
            <br />
            함께 모아요
          </p>
        </div>
        <PhotoPile photos={[...new Set(recap.placePhotos)]} />
      </>
    ),
  });

  return slides;
}
