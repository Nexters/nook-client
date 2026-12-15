import { useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  PINNED_HEADER_STICKY,
  PinnedHeaderLayout,
  PinnedHeaderTitle,
} from '@/app/layouts/PinnedHeaderLayout';
import { CollectionCard } from '@/features/archive/components/CollectionCard';
import { PlaceRow } from '@/features/place';
import { Icon16ArrowUpTray } from '@/shared/icons/NookIcons';
import { cn } from '@/shared/lib/utils';
import { useToast } from '@/shared/toast';
import { BackButton, Header } from '@/shared/ui';
import { useDiscoverPlaces } from './api';
import { DISCOVER_POSTS, findDiscoverArchive, findDiscoverPost } from './data';

/** 아카이브 상세의 공유 칩과 같은 스타일. */
const ACTION_CHIP = cn(
  'inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-lg bg-gray-10 px-4',
  'text-b3 font-medium text-gray-100',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100',
);

type Tab = 'posts' | 'places';

/**
 * 공식 아카이브·자동 큐레이션 상세(Figma 147:74640). 아카이브 상세(ArchiveDetailPage)와 같은
 * 구조 — 이름·작성자 정보, 공유 칩, 게시물/장소 탭 — 로 보여준다.
 */
export function DiscoverArchivePage() {
  const { archiveId = '' } = useParams();
  const archive = findDiscoverArchive(archiveId);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const infoRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>('posts');

  const posts = (archive?.postIds ?? []).flatMap((id) => findDiscoverPost(id) ?? []);
  const placeIds = [...new Set(posts.flatMap((post) => post.placeIds))];
  const places = useDiscoverPlaces(
    archive ? { ...(DISCOVER_POSTS[0] as (typeof DISCOVER_POSTS)[number]), placeIds } : undefined,
  );
  if (!archive) return <Navigate to="/discover" replace />;

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'posts', label: '게시물', count: posts.length },
    { key: 'places', label: '장소', count: placeIds.length },
  ];

  return (
    <PinnedHeaderLayout
      collapseAfter={infoRef}
      header={
        <Header
          left={<BackButton onClick={() => navigate(-1)} />}
          title={<PinnedHeaderTitle target={infoRef}>{archive.title}</PinnedHeaderTitle>}
        />
      }
    >
      <div ref={infoRef} className="flex flex-col gap-1 px-4 pt-2 pb-4">
        <h1 className="min-w-0 truncate text-h1 font-semibold text-gray-100">{archive.title}</h1>
        <p className="flex items-center gap-0.5 font-mono text-e2 text-gray-60">
          {archive.official ? 'by ' : ''}
          {archive.owner}
          {archive.official ? (
            <img src="/discover/check-badge.svg" alt="공식" width={12} height={12} />
          ) : null}
        </p>
      </div>

      <div className="flex items-center gap-1.5 px-4 pb-4">
        <button
          type="button"
          onClick={() => showToast({ variant: 'simple', title: '링크를 복사했어요' })}
          className={ACTION_CHIP}
        >
          공유
          <Icon16ArrowUpTray />
        </button>
      </div>

      <div role="tablist" className={cn('flex bg-gray-0 px-4', PINNED_HEADER_STICKY)}>
        {tabs.map((item) => {
          const selected = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.key)}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 border-b px-2.5 py-3',
                selected ? 'border-gray-100 text-gray-100' : 'border-gray-20 text-gray-50',
              )}
            >
              <span className={cn('text-b2', selected ? 'font-semibold' : 'font-medium')}>
                {item.label}
              </span>
              <span className="font-mono text-e2">{item.count}</span>
            </button>
          );
        })}
      </div>

      <main className="pb-24">
        {tab === 'posts' ? (
          <div className="grid grid-cols-2 gap-2 px-4 pt-4">
            {posts.map((post) => (
              <CollectionCard
                key={post.id}
                archive={{
                  name: post.title,
                  placeCount: post.placeIds.length,
                  thumbnails: [post.image],
                  coverType: 'IMAGE',
                  authorHandle: post.authorHandle,
                }}
                onClick={() => navigate(`/discover/post/${post.id}`)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3 pt-4">
            {places.map((query, index) =>
              query.data ? (
                <PlaceRow
                  key={query.data.place.id}
                  place={query.data.place}
                  bookmarked={query.data.bookmarked}
                  onClick={() => navigate(`/map?placeId=${query.data.place.id}`)}
                />
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: 로딩 자리 표시
                <div key={index} className="mx-4 h-16 animate-pulse rounded-sm bg-gray-10" />
              ),
            )}
          </div>
        )}
      </main>
    </PinnedHeaderLayout>
  );
}
