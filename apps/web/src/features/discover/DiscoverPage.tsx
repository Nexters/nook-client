import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MainTabPageLayout } from '@/app/layouts/MainTabPageLayout';
import { CollectionCard } from '@/features/archive/components/CollectionCard';
import { useInfiniteScrollSentinel } from '@/shared/lib/useInfiniteScrollSentinel';
import { cn } from '@/shared/lib/utils';
import { COLOR_BG_CLASS } from '@/shared/ui/color-chip';
import {
  DISCOVER_ARCHIVES,
  DISCOVER_FEED,
  type DiscoverArchive,
  type DiscoverPost,
  findDiscoverPost,
  recommendPage,
} from './data';

type DiscoverTab = 'recommend' | 'feed';

/** 상세에서 돌아왔을 때 목록·스크롤을 유지한다(NOOK-411). 탭을 떠나면 새로 추천한다. */
const session = { pages: 1, scrollTop: 0, seed: Date.now() % 97, at: Date.now() };
/** 마지막 활동 후 30분이 지나면 새 추천 세션(NOOK-411). */
const SESSION_MS = 30 * 60 * 1000;

/**
 * Discover 탭(Figma 147:70334). 장소가 연결된 공개 게시물 피드 — 추천 / 내 피드.
 * 로컬 프로토타입에서만 하단 탭에 노출한다.
 */
export function DiscoverPage() {
  const [params, setParams] = useSearchParams();
  const tab: DiscoverTab = params.get('tab') === 'feed' ? 'feed' : 'recommend';
  const navigate = useNavigate();

  if (Date.now() - session.at > SESSION_MS) Object.assign(session, { pages: 1, scrollTop: 0 });
  session.at = Date.now();

  const [pages, setPages] = useState(session.pages);
  const [loadingMore, setLoadingMore] = useState(false);

  // 상세에서 돌아오면 떠날 때의 스크롤로 되돌린다(앱 스크롤러는 #root).
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    const top = session.scrollTop;
    const frame = requestAnimationFrame(() => root?.scrollTo(0, top));
    return () => {
      cancelAnimationFrame(frame);
      session.scrollTop = root?.scrollTop ?? 0;
    };
  }, []);
  useEffect(() => {
    session.pages = pages;
  }, [pages]);

  const sentinelRef = useInfiniteScrollSentinel({
    hasNextPage: tab === 'recommend' && pages < 5,
    isFetchingNextPage: loadingMore,
    fetchNextPage: () => {
      setLoadingMore(true);
      setTimeout(() => {
        setPages((value) => value + 1);
        setLoadingMore(false);
      }, 600);
    },
  });

  const selectTab = (next: DiscoverTab) => {
    session.scrollTop = 0;
    document.getElementById('root')?.scrollTo(0, 0);
    setParams(next === 'feed' ? { tab: 'feed' } : {}, { replace: true });
  };
  const openPost = (post: DiscoverPost) => navigate(`/discover/post/${post.id}`);
  const openArchive = (archive: DiscoverArchive) => navigate(`/discover/archive/${archive.id}`);

  return (
    <MainTabPageLayout
      variant="white"
      logo="character"
      headerTitle={
        <div className="flex" role="tablist">
          {(
            [
              ['recommend', '추천'],
              ['feed', '내 피드'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => selectTab(id)}
              className={cn(
                'px-2.5 py-3 text-b2 transition-colors',
                tab === id ? 'font-semibold text-gray-100' : 'font-medium text-gray-50',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      }
      // 캐릭터 폭만큼 오른쪽을 비워 탭이 화면 가운데에 오게 한다.
      headerRight={<span aria-hidden="true" className="w-[54px]" />}
    >
      {tab === 'recommend' ? (
        <main className="pb-24">
          {/* 공식 아카이브 1개 고정 + 자동 큐레이션(최대 4개) */}
          <CurationRow onOpen={openArchive} />
          <div className="grid grid-cols-2 gap-x-2 gap-y-5 px-4 pt-2">
            {Array.from({ length: pages }, (_, page) => recommendPage(page, session.seed))
              .flat()
              .map(({ key, post }) => (
                <CollectionCard
                  key={key}
                  archive={{
                    name: post.title,
                    placeCount: post.placeIds.length,
                    thumbnails: [post.image],
                    coverType: 'IMAGE',
                    authorHandle: post.authorHandle,
                  }}
                  onClick={() => openPost(post)}
                />
              ))}
          </div>
          <div ref={sentinelRef} className="flex h-16 items-center justify-center">
            {loadingMore ? (
              <span className="size-5 animate-spin rounded-full border-2 border-gray-20 border-t-gray-90" />
            ) : null}
          </div>
        </main>
      ) : (
        <MyFeed onOpenPost={openPost} onOpenArchive={(id) => navigate(`/archive/${id}`)} />
      )}
    </MainTabPageLayout>
  );
}

/**
 * 공식 아카이브 + 큐레이션 가로 행. 터치는 네이티브 스크롤 그대로, 마우스(프로토타입 미리보기)는
 * 끌어서 자유롭게 넘긴다. 끌고 난 직후의 클릭은 카드 열기로 이어지지 않게 삼킨다.
 */
function CurationRow({ onOpen }: { onOpen: (archive: DiscoverArchive) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const leftFade = useRef<HTMLSpanElement>(null);
  const rightFade = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  useLayoutEffect(() => {
    const viewport = ref.current;
    const left = leftFade.current;
    const right = rightFade.current;
    if (!viewport || !left || !right) return;
    const updateFades = () => {
      const remaining = viewport.scrollWidth - viewport.clientWidth - viewport.scrollLeft;
      left.style.opacity = String(Math.min(1, Math.max(0, viewport.scrollLeft / 24)));
      right.style.opacity = String(Math.min(1, Math.max(0, remaining / 24)));
    };
    updateFades();
    viewport.addEventListener('scroll', updateFades, { passive: true });
    const observer = new ResizeObserver(updateFades);
    observer.observe(viewport);
    return () => {
      observer.disconnect();
      viewport.removeEventListener('scroll', updateFades);
    };
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || event.button !== 0 || !ref.current) return;
    suppressClick.current = false;
    drag.current = { x: event.clientX, left: ref.current.scrollLeft, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state || !ref.current) return;
    const dx = event.clientX - state.x;
    if (!state.moved && Math.abs(dx) < 5) return;
    if (!state.moved) ref.current.setPointerCapture(event.pointerId);
    state.moved = true;
    ref.current.scrollLeft = state.left - dx;
  };
  const onPointerUp = () => {
    suppressClick.current = Boolean(drag.current?.moved);
    drag.current = null;
  };

  return (
    <div className="relative">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: 스크롤 보조, 카드마다 버튼이 있다. */}
      <div
        ref={ref}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onDragStart={(event) => event.preventDefault()}
        className="flex cursor-grab touch-pan-x gap-2 overflow-x-auto overscroll-x-contain p-4 select-none [scrollbar-width:none] active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
      >
        {DISCOVER_ARCHIVES.map((archive) => (
          <CurationCard key={archive.id} archive={archive} onClick={() => onOpen(archive)} />
        ))}
      </div>
      <span
        ref={leftFade}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-4 left-0 w-6 bg-linear-to-r from-gray-0/90 to-gray-0/0 opacity-0"
      />
      <span
        ref={rightFade}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-4 right-0 w-6 bg-linear-to-l from-gray-0/90 to-gray-0/0 opacity-0"
      />
    </div>
  );
}

/**
 * Figma 147:70373 — 큰 사진 1장 + 작은 사진 2장 콜라주. 사진 아래 글자는 아카이브 게시물
 * 카드(CollectionCard)와 같은 타이포·간격을 쓴다. 공식 아카이브엔 인증 배지.
 */
export function CurationCard({
  archive,
  onClick,
}: {
  archive: DiscoverArchive;
  onClick: () => void;
}) {
  const [main, top, bottom] = archive.covers;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-[calc((100%-var(--spacing)*2)/2)] shrink-0 flex-col items-start gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100 focus-visible:ring-offset-2"
    >
      <span className="flex h-[123px] w-full gap-px overflow-hidden rounded-sm border border-gray-20 bg-gray-20">
        <img src={main} alt="" draggable={false} className="h-full min-w-0 flex-1 object-cover" />
        <span className="flex min-w-0 flex-1 flex-col gap-px">
          <img src={top} alt="" draggable={false} className="min-h-0 w-full flex-1 object-cover" />
          <img
            src={bottom}
            alt=""
            draggable={false}
            className="min-h-0 w-full flex-1 object-cover"
          />
        </span>
      </span>
      <span className="flex w-full min-w-0 flex-col">
        <span className="truncate text-b3 font-semibold text-gray-90">{archive.title}</span>
        <span className="flex items-center gap-1">
          <span className="flex shrink-0 items-center font-mono text-e2 text-gray-60">
            {archive.owner}
            {archive.official ? (
              <img src="/discover/check-badge.svg" alt="공식" width={12} height={12} />
            ) : null}
          </span>
          <span className="size-0.5 shrink-0 rounded-full bg-gray-60" aria-hidden="true" />
          <span className="shrink-0 font-mono text-e2 text-gray-60">
            {archive.postIds.length} Places
          </span>
        </span>
      </span>
    </button>
  );
}

/**
 * 내 피드(NOOK-417 · Figma 1154:28935). 내 아카이브와 추가한 남의 아카이브의 새 게시물을
 * 추가된 시점 최신순으로 모은다. 사진은 회색 판 가운데에 세로로 놓인다.
 */
function MyFeed({
  onOpenPost,
  onOpenArchive,
}: {
  onOpenPost: (post: DiscoverPost) => void;
  onOpenArchive: (archiveId: number) => void;
}) {
  return (
    <main className="flex flex-col gap-6 pt-2 pb-24">
      {DISCOVER_FEED.map((item) => {
        const post = findDiscoverPost(item.postId);
        if (!post) return null;
        return (
          <article key={item.id} className="flex flex-col gap-2 px-4">
            <div className="flex flex-col gap-0.5">
              <p className="flex min-w-0 items-center gap-1 text-b2 text-gray-100">
                <span className="shrink-0 font-mono text-e1">
                  <span className="text-gray-80">{item.actor}</span>님이
                </span>
                <span className="flex min-w-0 items-center">
                  <button
                    type="button"
                    onClick={() => onOpenArchive(item.archiveId)}
                    className="flex min-w-0 items-center gap-1 font-semibold text-gray-80"
                  >
                    <span
                      aria-hidden="true"
                      className={cn('size-2 shrink-0', COLOR_BG_CLASS[item.archiveColor])}
                    />
                    <span className="truncate">{item.archiveName}</span>
                  </button>
                  <span className="shrink-0">에 게시물을 추가함</span>
                </span>
              </p>
              <p className="text-b3 text-gray-60">{item.time}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenPost(post)}
              className="flex flex-col gap-2 text-left"
            >
              <span className="relative flex h-[212px] w-full items-center justify-center overflow-hidden rounded-sm border border-gray-20 bg-gray-10">
                <img
                  src={post.image}
                  alt=""
                  draggable={false}
                  className="h-full w-[167px] object-cover"
                />
                <img
                  src="/discover/play-mini.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="absolute top-[7px] right-2"
                />
              </span>
              <span className="flex w-full min-w-0 flex-col gap-0.5">
                <span className="truncate text-b3 font-semibold text-gray-90">{post.title}</span>
                <span className="flex items-center gap-1 font-mono text-e2 text-gray-60">
                  {post.authorHandle}
                  <span className="size-0.5 shrink-0 rounded-full bg-gray-60" aria-hidden="true" />
                  {post.placeIds.length} Places
                </span>
              </span>
            </button>
          </article>
        );
      })}
    </main>
  );
}
