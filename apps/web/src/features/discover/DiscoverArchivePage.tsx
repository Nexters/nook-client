import { useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  PINNED_HEADER_STICKY,
  PinnedHeaderLayout,
  PinnedHeaderTitle,
} from '@/app/layouts/PinnedHeaderLayout';
import { ARCHIVE_MORE_TRIGGER } from '@/features/archive/components/ArchiveDetailMenu';
import {
  ARCHIVE_ACTION_CHIP,
  ArchiveAddButton,
  ArchiveSubscriberLink,
} from '@/features/archive/components/ArchiveSubscription';
import { ArchiveViewFilterSheet } from '@/features/archive/components/ArchiveViewFilterSheet';
import { CollectionCard } from '@/features/archive/components/CollectionCard';
import { useArchiveView } from '@/features/archive/lib/viewPreferences';
import { useLoginGate } from '@/features/auth/session/useLoginGate';
import { PlaceCard } from '@/features/place';
import { Icon16AdjustmentsVertical, Icon16ArrowUpTray } from '@/shared/icons/NookIcons';
import { cn } from '@/shared/lib/utils';
import { useToast } from '@/shared/toast';
import { BackButton, Header, MoreMenu } from '@/shared/ui';
import {
  useDiscoverArchiveSubscribers,
  useDiscoverPlaces,
  useSubscribeDiscoverArchive,
} from './api';
import { DISCOVER_POSTS, findDiscoverArchive, findDiscoverPost } from './data';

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
  const { gate, wall } = useLoginGate();
  const subscribers = useDiscoverArchiveSubscribers(archive?.id ?? '');
  const subscribe = useSubscribeDiscoverArchive();
  const infoRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>('posts');
  const [viewOpen, setViewOpen] = useState(false);
  const [preferences, applyPreferences] = useArchiveView(`discover:${archiveId}`);

  const posts = (archive?.postIds ?? []).flatMap((id) => findDiscoverPost(id) ?? []);
  const placeIds = [...new Set(posts.flatMap((post) => post.placeIds))];
  const places = useDiscoverPlaces(
    archive ? { ...(DISCOVER_POSTS[0] as (typeof DISCOVER_POSTS)[number]), placeIds } : undefined,
  );
  if (!archive) return <Navigate to="/discover" replace />;

  // The prototype fixture lists entries newest first and has no timestamps.
  const displayedPosts = preferences.sort === 'OLDEST' ? [...posts].reverse() : posts;
  const displayedPlaces = preferences.sort === 'OLDEST' ? [...places].reverse() : places;
  const gridClass = cn(
    'grid gap-2 px-4 pt-4',
    preferences.view === 'grid' ? 'grid-cols-2' : 'grid-cols-1',
  );

  const addArchive = () =>
    gate('아카이브 서비스는 로그인이 필요해요', () => {
      subscribe.mutate(archive.id, {
        onSuccess: () =>
          showToast({
            variant: 'link',
            title: '아카이브를 추가했어요!',
            actionLabel: '보러가기',
            onAction: () => navigate('/archive'),
          }),
        onError: () => showToast({ variant: 'simple', title: '아카이브를 저장하지 못했어요' }),
      });
    });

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
        <ArchiveSubscriberLink
          count={subscribers.data?.subscribers.length ?? 0}
          to={`/discover/archive/${archive.id}/subscribers`}
        />
      </div>

      <div className="flex items-center gap-2 px-4 pb-4">
        <ArchiveAddButton
          variant="primary"
          saved={subscribers.data?.saved ?? false}
          pending={subscribers.isPending || subscribe.isPending}
          onAdd={addArchive}
        />
        <button
          type="button"
          onClick={() => showToast({ variant: 'simple', title: '링크를 복사했어요' })}
          className={ARCHIVE_ACTION_CHIP}
        >
          공유
          <Icon16ArrowUpTray />
        </button>
        {posts.length > 0 ? (
          <div className="ml-auto">
            <MoreMenu
              triggerClassName={ARCHIVE_MORE_TRIGGER}
              items={[
                {
                  label: '아카이브 정렬',
                  icon: <Icon16AdjustmentsVertical />,
                  onSelect: () => setViewOpen(true),
                },
              ]}
            />
          </div>
        ) : null}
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
          <div data-view={preferences.view} className={gridClass}>
            {displayedPosts.map((post) => (
              <CollectionCard
                key={post.id}
                archive={{
                  name: post.title,
                  placeCount: post.placeIds.length,
                  thumbnails: [post.image],
                  coverType: 'IMAGE',
                  authorHandle: post.authorHandle,
                }}
                view={preferences.view}
                onClick={() => navigate(`/discover/post/${post.id}`)}
              />
            ))}
          </div>
        ) : (
          <div data-view={preferences.view} className={gridClass}>
            {displayedPlaces.map((query, index) =>
              query.data ? (
                <PlaceCard
                  key={query.data.place.id}
                  place={query.data.place}
                  variant={preferences.view === 'grid' ? 'default' : preferences.view}
                  onClick={() => navigate(`/map?placeId=${query.data.place.id}`)}
                />
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: 로딩 자리 표시
                <div key={index} className="h-16 animate-pulse rounded-sm bg-gray-10" />
              ),
            )}
          </div>
        )}
      </main>
      <ArchiveViewFilterSheet
        open={viewOpen}
        onOpenChange={setViewOpen}
        value={preferences}
        onApply={applyPreferences}
      />
      {wall}
    </PinnedHeaderLayout>
  );
}
