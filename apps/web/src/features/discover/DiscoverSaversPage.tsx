import { Navigate, useParams } from 'react-router-dom';
import { ArchiveSubscriberList } from '@/features/archive/components/ArchiveSubscriberList';
import { useDiscoverSaved } from './api';
import { discoverSavers, findDiscoverPost } from './data';

/** `N명이 저장함`을 눌렀을 때 — 아카이브의 `추가한 사람` 화면과 같은 목록을 쓴다. */
export function DiscoverSaversPage() {
  const { postId } = useParams();
  const post = findDiscoverPost(Number(postId));
  const saved = useDiscoverSaved().data ?? {};
  if (!post) return <Navigate to="/discover" replace />;
  const savers = discoverSavers(post.savedCount);
  if (saved[String(post.id)]) savers.unshift({ nickname: '나' });

  return (
    <ArchiveSubscriberList
      archiveName={post.title}
      title="저장한 사람"
      query={{
        data: savers,
        isError: false,
        hasNextPage: false,
        isFetchingNextPage: false,
        fetchNextPage: () => {},
      }}
    />
  );
}
