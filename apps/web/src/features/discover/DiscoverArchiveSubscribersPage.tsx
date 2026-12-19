import { Navigate, useParams } from 'react-router-dom';
import { ArchiveSubscriberList } from '@/features/archive/components/ArchiveSubscriberList';
import { useDiscoverArchiveSubscribers } from './api';
import { findDiscoverArchive } from './data';

export function DiscoverArchiveSubscribersPage() {
  const { archiveId = '' } = useParams();
  const archive = findDiscoverArchive(archiveId);
  const query = useDiscoverArchiveSubscribers(archive?.id ?? '');
  if (!archive) return <Navigate to="/discover" replace />;
  return (
    <ArchiveSubscriberList
      archiveName={archive.title}
      query={{
        data: query.data?.subscribers,
        isError: query.isError,
        hasNextPage: false,
        isFetchingNextPage: false,
        fetchNextPage: () => {},
      }}
    />
  );
}
