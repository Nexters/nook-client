import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { PinnedHeaderLayout } from '@/app/layouts/PinnedHeaderLayout';
import { CollectionCard } from '@/features/archive/components/CollectionCard';
import { Icon24Share } from '@/shared/icons/NookIcons';
import { useToast } from '@/shared/toast';
import { BackButton, Header } from '@/shared/ui';
import { findDiscoverArchive, findDiscoverPost } from './data';

/**
 * 공식 아카이브·자동 큐레이션 상세(Figma 147:74640). 추천·큐레이션엔 원본 아카이브 정보를
 * 노출하지 않으므로 게시물 그리드만 보여준다.
 */
export function DiscoverArchivePage() {
  const { archiveId = '' } = useParams();
  const archive = findDiscoverArchive(archiveId);
  const navigate = useNavigate();
  const { showToast } = useToast();
  if (!archive) return <Navigate to="/discover" replace />;

  const posts = archive.postIds.flatMap((id) => findDiscoverPost(id) ?? []);

  return (
    <PinnedHeaderLayout
      header={
        <Header
          left={<BackButton onClick={() => navigate(-1)} />}
          title={archive.title}
          right={
            <button
              type="button"
              aria-label="공유"
              onClick={() => showToast({ variant: 'simple', title: '링크를 복사했어요' })}
            >
              <Icon24Share />
            </button>
          }
        />
      }
    >
      <main className="grid grid-cols-2 gap-x-2 gap-y-5 px-4 pt-2 pb-24">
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
      </main>
    </PinnedHeaderLayout>
  );
}
