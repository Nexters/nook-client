import { type CSSProperties, useEffect, useState } from 'react';
import { ArchiveSelectRow } from '@/features/archive/components/ArchiveSelectRow';
import { CollectionCard } from '@/features/archive/components/CollectionCard';
import { CurationCard } from '@/features/discover/DiscoverPage';
import { DISCOVER_ARCHIVES, findDiscoverPost } from '@/features/discover/data';
import { PlaceRow } from '@/features/place';
import type { Place } from '@/features/place/types';
import { Icon24Back, Icon24More } from '@/shared/icons/NookIcons';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui';
import { COLOR_BG_CLASS } from '@/shared/ui/color-chip';

const img = (name: string) => `/discover/${name}`;

/**
 * Discover 머리 — 실제 화면(MainTabPageLayout · logo="character")처럼 왼쪽 캐릭터,
 * 가운데 추천/내 피드 탭, 오른쪽은 캐릭터 폭만큼 비운다.
 */
function DiscoverTabs({ active }: { active: 'recommend' | 'feed' }) {
  return (
    <div className="relative z-10 flex h-12 shrink-0 items-center justify-between bg-gray-0">
      <img src="/discover/header-character.svg" alt="" className="h-[32px] w-[54px]" />
      <div className="flex">
        {(
          [
            ['recommend', '추천'],
            ['feed', '내 피드'],
          ] as const
        ).map(([id, label]) => (
          <span
            key={id}
            className={cn(
              'px-2.5 py-3 text-b2',
              id === active ? 'font-semibold text-gray-100' : 'font-medium text-gray-50',
            )}
          >
            {label}
          </span>
        ))}
      </div>
      <span className="w-[54px]" />
    </div>
  );
}

const RECOMMEND_POSTS = [1, 2, 3, 4, 5, 6].flatMap((id) => findDiscoverPost(id) ?? []);

/**
 * 추천 — 실제 추천 탭 구성(큐레이션 가로 행 + 게시물 2열)을 그대로 줄여 얹는다.
 * 큐레이션 행이 한 장 반쯤 옆으로 넘어가 다른 아카이브를 보여준 뒤, 화면이 위로 올라가
 * 게시물을 보여주고 다시 처음으로 돌아온다(whats-new.css · discover-preview-*).
 */
export function DiscoverRecommendPreview() {
  return (
    <div inert className="-mx-4 -mt-5 flex h-[300px] flex-col overflow-hidden rounded-t-xl">
      <div className="relative z-10 bg-gray-0 px-4 pt-5">
        <DiscoverTabs active="recommend" />
      </div>
      <div className="discover-preview-page flex flex-col">
        <div className="overflow-hidden">
          <div className="discover-preview-curation flex gap-2 p-4">
            {DISCOVER_ARCHIVES.map((archive) => (
              <CurationCard key={archive.id} archive={archive} onClick={() => {}} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-2 gap-y-5 px-4 pt-2">
          {RECOMMEND_POSTS.map((post) => (
            <CollectionCard
              key={post.id}
              archive={{
                name: post.title,
                placeCount: post.placeIds.length,
                thumbnails: [post.image],
                coverType: 'IMAGE',
                authorHandle: post.authorHandle,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const FEED_ITEMS = [
  { actor: 'purr', archive: '식당', color: 'red', time: '방금', src: 'post_cafe_hopper.jpg' },
  { actor: 'ehoidi', archive: '카페', color: 'yellow', time: '1시간 전', src: 'thumb_green.jpg' },
  { actor: 'ehoidi', archive: '카페', color: 'yellow', time: '1시간 전', src: 'thumb_eulji.jpg' },
] as const;

/** 내 피드 — 맨 위에 새 소식이 한 칸 내려앉고, 아래 소식들은 그만큼 밀려난다. */
export function DiscoverFeedPreview() {
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setArrived(true), 900);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex h-[300px] flex-col overflow-hidden">
      <DiscoverTabs active="feed" />
      <div className="discover-preview-feed flex flex-col" data-arrived={arrived}>
        {FEED_ITEMS.map((item, index) => (
          <article
            // biome-ignore lint/suspicious/noArrayIndexKey: 고정 샘플
            key={index}
            className={cn('flex flex-col gap-2 pb-5', index === 0 && 'discover-preview-feed-new')}
          >
            <div className="flex flex-col gap-0.5">
              <p className="flex min-w-0 items-center gap-1 text-b2 text-gray-100">
                <span className="shrink-0 font-mono text-e1">
                  <span className="text-gray-80">{item.actor}</span>님이
                </span>
                <span className="flex min-w-0 items-center gap-1 font-semibold text-gray-80">
                  <span
                    aria-hidden="true"
                    className={cn('size-2 shrink-0', COLOR_BG_CLASS[item.color])}
                  />
                  {item.archive}
                </span>
                <span className="shrink-0">에 게시물을 추가함</span>
              </p>
              <p className="text-b3 text-gray-60">{item.time}</p>
            </div>
            <img src={img(item.src)} alt="" className="h-[150px] w-full rounded-sm object-cover" />
          </article>
        ))}
      </div>
    </div>
  );
}

const SAVE_ARCHIVES = [
  { name: '카페', color: 'yellow' },
  { name: '산책', color: 'green' },
  { name: '식당', color: 'red' },
] as const;

const SAVE_PLACES: Place[] = [
  {
    id: 'p1',
    name: '동네 레코드',
    category: '문화·공간',
    address: '서울 송파구 잠실동 샘플길 37',
    thumbnail: img('place_iso.jpg'),
  },
  {
    id: 'p2',
    name: '느린 산책',
    category: '공원',
    address: '서울 송파구 잠실동 샘플길 38',
    thumbnail: img('thumb_healing.jpg'),
  },
  {
    id: 'p3',
    name: '빛의 전시실',
    category: '문화·공간',
    address: '서울 송파구 잠실동 샘플길 39',
    thumbnail: img('place_permanent.jpg'),
  },
];

/** 미리보기 창(300)이 보여주는 화면 높이. 375×812 화면을 343 폭으로 줄인 비율이다. */
const SCREEN_H = 743;
const WINDOW_H = 300;

type SaveStep =
  | 'top'
  | 'bottom'
  | 'aim'
  | 'press'
  | 'sheet'
  | 'select'
  | 'confirmAim'
  | 'confirm'
  | 'saved'
  | 'fade';

type TouchState = 'hidden' | 'aim' | 'press' | 'release';

/** 손가락이 닿는 자리 — 먼저 떠서 누를 곳을 알려주고, 누르면 줄었다가 퍼지며 사라진다. */
function TouchDot({ state }: { state: TouchState }) {
  return (
    <span
      aria-hidden
      className="discover-preview-touch pointer-events-none absolute top-1/2 left-1/2 z-10 size-11 rounded-full border-2 border-gray-0/90 bg-gray-100/25"
      data-state={state}
    />
  );
}

/** 저장 토스트를 보여준 뒤 잠깐 사라졌다가 처음부터 다시 재생한다. */
const SAVE_LOOP_MS = 7750;

/**
 * 아카이브 추가 — Discover 게시물 상세(DiscoverPostPage) 한 화면을 그대로 두고, 미리보기 창이
 * 화면 위쪽에서 아래쪽으로 내려가 실제 자리(화면 하단 28px)에 떠 있는 플로팅 바를 보여준다.
 * [아카이브 추가]를 누르면 저장 시트가 올라오고, 저장하면 장소 핀이 켜지고(NOOK-472), 토스트는 실제처럼 화면 하단(24px)에 뜬다.
 */
export function DiscoverSavePreview() {
  const [step, setStep] = useState<SaveStep>('top');
  // 회차가 바뀌면 화면을 새로 그려 스크롤·시트가 되감기는 모습 없이 맨 위에서 다시 시작한다.
  const [cycle, setCycle] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 회차(cycle)가 바뀔 때마다 타이머를 처음부터 다시 건다.
  useEffect(() => {
    const timers = (
      [
        ['bottom', 900],
        ['aim', 1900],
        ['press', 2600],
        ['sheet', 2800],
        ['select', 3500],
        ['confirmAim', 3900],
        ['confirm', 4400],
        ['saved', 4600],
        ['fade', 7400],
      ] as const
    ).map(([next, at]) => setTimeout(() => setStep(next), at));
    timers.push(
      setTimeout(() => {
        setStep('top');
        setCycle((value) => value + 1);
      }, SAVE_LOOP_MS),
    );
    return () => timers.forEach(clearTimeout);
  }, [cycle]);

  const sheetOpen =
    step === 'sheet' || step === 'select' || step === 'confirmAim' || step === 'confirm';
  const addTouch: TouchState =
    step === 'aim' ? 'aim' : step === 'press' ? 'press' : step === 'sheet' ? 'release' : 'hidden';
  const confirmTouch: TouchState =
    step === 'confirmAim'
      ? 'aim'
      : step === 'confirm'
        ? 'press'
        : step === 'saved'
          ? 'release'
          : 'hidden';
  const saved = step === 'saved' || step === 'fade';

  return (
    <div inert className="relative -mx-4 -mt-5 h-[300px] overflow-hidden rounded-t-xl">
      <div
        key={cycle}
        className="discover-preview-loop absolute inset-0"
        data-fading={step === 'fade'}
      >
        <div
          className="discover-preview-screen absolute inset-x-0 top-0 overflow-hidden bg-gray-0"
          data-at={step === 'top' ? 'top' : 'bottom'}
          style={
            {
              height: SCREEN_H,
              '--discover-screen-shift': `${WINDOW_H - SCREEN_H}px`,
            } as CSSProperties
          }
        >
          {/* 머리 — 실제 헤더(Header/54)처럼 왼쪽 뒤로가기, 오른쪽 더보기 */}
          <div className="flex h-[54px] items-center justify-between px-4">
            <Icon24Back />
            <Icon24More />
          </div>
          <p className="p-4 text-b3 text-gray-60">{saved ? 9 : 8}명이 저장함</p>
          <div className="px-4">
            <img
              src={img('thumb_place.jpg')}
              alt=""
              className="aspect-[343/429] w-full rounded-sm bg-gray-10 object-cover"
            />
          </div>
          <div className="flex flex-col gap-2 px-4 pt-3">
            <p className="text-h1 font-semibold text-gray-100">주말 산책 코스</p>
            <p className="truncate text-b3 text-gray-80">
              초록뷰가 아름다운 카페 공간 아직 4월 말인데도 여름이 벌써
            </p>
          </div>
          <p className="px-4 pt-4 pb-3 text-b1 font-semibold text-gray-100">게시물에 포함된 장소</p>
          <div className="flex flex-col gap-3">
            {SAVE_PLACES.map((place) => (
              <PlaceRow
                key={place.id}
                place={place}
                bookmarked={false}
                bookmarkDisabled={!saved}
                onBookmarkedChange={() => {}}
              />
            ))}
          </div>

          {/* 하단 플로팅 바 — DiscoverPostPage 와 같은 모양·자리(화면 하단 28px, Figma 147:73563). */}
          <div className="absolute bottom-7 left-1/2 flex h-12 -translate-x-1/2 items-center gap-4 rounded-[26px] border border-gray-20 bg-gray-0 py-2.5 pr-5 pl-6 drop-shadow-[0_4px_5px_rgba(0,0,0,0.1)]">
            <span className="relative grid size-6 place-items-center">
              <span
                className={cn(
                  'grid size-6 place-items-center transition-transform duration-150 ease-out',
                  step === 'press' && 'scale-[0.85]',
                )}
              >
                {/* 저장한 뒤에도 실제 화면처럼 아카이브 추가 아이콘 그대로 둔다. */}
                <img
                  src="/discover/archive-plus.svg"
                  alt=""
                  width={24}
                  height={24}
                  className="-scale-y-100"
                />
              </span>
              <TouchDot state={addTouch} />
            </span>
            <img src="/discover/arrow-up-tray.svg" alt="" width={24} height={24} />
          </div>

          {/* 저장 시트 — SavePostSheet 의 아카이브 선택 행과 [저장하기] 버튼만 옮긴다. */}
          <div
            className="discover-preview-dim absolute inset-0 bg-gray-100/40"
            data-shown={sheetOpen}
          />
          <div
            className="discover-preview-sheet absolute inset-x-0 bottom-0 flex flex-col gap-4 rounded-t-xl bg-gray-0 p-4 pb-8"
            data-shown={sheetOpen}
          >
            <div className="flex flex-col gap-1">
              {SAVE_ARCHIVES.map((archive, index) => (
                <ArchiveSelectRow
                  key={archive.name}
                  archive={archive}
                  selected={index === 0 && step !== 'sheet'}
                  onSelectedChange={() => {}}
                />
              ))}
            </div>
            <div
              className={cn(
                'relative transition-transform duration-150 ease-out',
                step === 'confirm' && 'scale-[0.98]',
              )}
            >
              <TouchDot state={confirmTouch} />
              <Button size="lg" fullWidth disabled={step === 'sheet'}>
                저장하기
              </Button>
            </div>
          </div>

          {/* 앱 토스트(ToastProvider · action) — 실제와 같은 화면 하단 24px 자리에 뜬다. */}
          <div
            className="discover-preview-toast absolute inset-x-4 bottom-6 flex h-15 items-center gap-2.5 rounded-xl bg-gray-100/80 px-3 py-2 shadow-[0_5px_16px_0_rgba(0,0,0,0.22)] backdrop-blur-[2px]"
            data-shown={saved}
          >
            <span className="min-w-0 flex-1 truncate text-b2 font-medium text-gray-0">
              내 아카이브에 저장했어요
            </span>
            <Button size="sm" className="shrink-0 bg-gray-0 text-gray-100">
              보러가기
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
