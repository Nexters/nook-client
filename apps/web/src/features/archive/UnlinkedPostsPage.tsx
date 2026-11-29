import { useNavigate } from 'react-router-dom';
import { useHideBottomMenu } from '@/app/bottom-menu-visibility';
import { PinnedHeaderLayout } from '@/app/layouts/PinnedHeaderLayout';
import { POST_FROM_LIST_STATE } from '@/features/post/postEntry';
import { useInfiniteScrollSentinel } from '@/shared/lib/useInfiniteScrollSentinel';
import { BackButton, Header } from '@/shared/ui';
import { useUnlinkedPosts } from './api/queries';
import { CollectionCard } from './components/CollectionCard';

/**
 * 장소 미연결 게시물 목록(NOOK-419) — 아카이브 배너의 "게시물 보기". 게시물을 열어 장소를
 * 직접 추가하고 돌아오면 다시 읽어(진입마다 재조회) 연결된 게시물은 빠진다.
 */
export function UnlinkedPostsPage() {
  const navigate = useNavigate();
  useHideBottomMenu();
  const postsQuery = useUnlinkedPosts(true);
  const posts = postsQuery.data ?? [];
  const sentinelRef = useInfiniteScrollSentinel(postsQuery);

  return (
    <PinnedHeaderLayout header={<Header left={<BackButton />} title="장소 없는 게시물" />}>
      {postsQuery.isError ? (
        <p className="pt-10 text-center text-b2 text-gray-60">게시물을 불러오지 못했어요</p>
      ) : postsQuery.isSuccess && posts.length === 0 ? (
        <p className="pt-10 text-center text-b2 text-gray-60">장소 없는 게시물이 없어요</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 px-4 pt-4 pb-8">
          {posts.map((post) => (
            <CollectionCard
              key={post.id}
              archive={post}
              onClick={() => navigate(`/post/${post.id}`, { state: POST_FROM_LIST_STATE })}
            />
          ))}
          <div ref={sentinelRef} aria-hidden="true" className="col-span-2 h-1" />
        </div>
      )}
    </PinnedHeaderLayout>
  );
}
