import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useHideBottomMenu } from '@/app/bottom-menu-visibility';
import { PinnedHeaderLayout, PinnedHeaderTitle } from '@/app/layouts/PinnedHeaderLayout';
import { useLoginGate } from '@/features/auth/session/useLoginGate';
import { PlaceRow } from '@/features/place';
import { ExpandableCaption } from '@/features/post/components/ExpandableCaption';
import { OriginalPostLink } from '@/features/post/components/OriginalPostLink';
import { SavePostSheet } from '@/features/share/components/SavePostSheet';
import { Icon16Share, Icon24ArchiveCheck } from '@/shared/icons/NookIcons';
import { useToast } from '@/shared/toast';
import { BackButton, Header, MoreMenu } from '@/shared/ui';
import {
  useDiscoverPlaces,
  useDiscoverSaved,
  useSaveDiscoverPost,
  useToggleDiscoverPlace,
} from './api';
import { findDiscoverPost } from './data';

/**
 * Discover 게시물 상세(Figma 147:73513 · 147:73576). 공유받은 게시물 상세와 같은 부품을 쓰고,
 * 저장은 하단 플로팅 바의 [아카이브 추가]로 내 아카이브에 독립 저장한다(NOOK-411).
 * 장소 목록은 최초 AI 추출 장소 전체이고, 장소를 누르면 지도의 장소 상세로 간다.
 */
export function DiscoverPostPage() {
  const { postId } = useParams();
  const post = findDiscoverPost(Number(postId));
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { gate, wall } = useLoginGate();
  const [sheetOpen, setSheetOpen] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useHideBottomMenu();

  const saved = useDiscoverSaved().data ?? {};
  const places = useDiscoverPlaces(post);
  const save = useSaveDiscoverPost();
  const togglePlace = useToggleDiscoverPlace();
  if (!post) return <Navigate to="/discover" replace />;

  const savedPostId = saved[String(post.id)];
  const savedCount = post.savedCount + (savedPostId ? 1 : 0);

  return (
    <PinnedHeaderLayout
      // 헤더는 아카이브 게시물 상세(PostDetailPage)와 같다 — 스크롤하면 제목이 붙고, 오른쪽은 더보기.
      // Discover 게시물은 내 것이 아니라 이동·삭제는 없고 공유만 둔다.
      header={
        <Header
          left={<BackButton onClick={() => navigate(-1)} />}
          title={<PinnedHeaderTitle target={titleRef}>{post.title}</PinnedHeaderTitle>}
          right={
            <MoreMenu
              items={[
                {
                  label: '게시물 공유',
                  icon: <Icon16Share />,
                  onSelect: () => showToast({ variant: 'simple', title: '링크를 복사했어요' }),
                },
              ]}
            />
          }
        />
      }
      contentStyle={{ paddingBottom: 'calc(6rem + env(safe-area-inset-bottom))' }}
    >
      <main>
        <Link
          to={`/discover/post/${post.id}/savers`}
          className="block p-4 text-b3 text-gray-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100 focus-visible:ring-inset"
        >
          {savedCount}명이 저장함
        </Link>
        {/* Discover 게시물은 시안의 세로 4:5(343:429) 프레임에 cover 로 채운다 — 샘플 사진 중
            가로 사진이 섞여 있어도 게시물마다 이미지 높이가 같게 보인다. */}
        <div className="px-4">
          <img
            src={post.image}
            alt=""
            draggable={false}
            className="aspect-[343/429] w-full rounded-sm bg-gray-10 object-cover"
          />
        </div>
        <div className="flex flex-col gap-2 px-4 pt-3">
          <h1 ref={titleRef} className="text-h1 font-semibold text-gray-100">
            {post.title}
          </h1>
          <ExpandableCaption caption={post.caption} />
          <OriginalPostLink
            label="@nook.official on instagram"
            href="https://www.instagram.com/"
            className="mt-2"
          />
        </div>
        <section className="pb-6">
          <h2 className="px-4 pt-4 pb-3 text-b1 font-semibold text-gray-100">
            게시물에 포함된 장소
          </h2>
          <div className="flex flex-col gap-3">
            {places.map((query, index) =>
              query.data ? (
                <PlaceRow
                  key={query.data.place.id}
                  place={query.data.place}
                  bookmarked={Boolean(savedPostId) && query.data.bookmarked}
                  bookmarkDisabled={!savedPostId}
                  onBookmarkedChange={(bookmarked) =>
                    gate('장소를 저장하려면 로그인이 필요해요', () =>
                      togglePlace.mutate({ placeId: Number(query.data.place.id), bookmarked }),
                    )
                  }
                  onClick={() => navigate(`/map?placeId=${query.data.place.id}`)}
                />
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: 로딩 자리 표시
                <div key={index} className="mx-4 h-16 animate-pulse rounded-sm bg-gray-10" />
              ),
            )}
          </div>
        </section>
      </main>

      {/* Figma 147:73563 — 화면 하단에 떠 있는 아카이브 추가 · 공유 */}
      {createPortal(
        <div
          className="fixed left-1/2 z-40 flex h-12 -translate-x-1/2 items-center gap-4 rounded-[26px] border border-gray-20 bg-gray-0 py-2.5 pr-5 pl-6 drop-shadow-[0_4px_5px_rgba(0,0,0,0.1)]"
          style={{ bottom: 'calc(1.75rem + env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            aria-label={savedPostId ? '내 아카이브에 저장됨' : '아카이브 추가'}
            onClick={() => gate('아카이브 서비스는 로그인이 필요해요', () => setSheetOpen(true))}
          >
            {savedPostId ? (
              <Icon24ArchiveCheck />
            ) : (
              // 시안 레이어가 세로로 뒤집혀 있다(-scale-y-100).
              <img
                src="/discover/archive-plus.svg"
                alt=""
                width={24}
                height={24}
                className="-scale-y-100"
              />
            )}
          </button>
          <button
            type="button"
            aria-label="공유"
            onClick={() => showToast({ variant: 'simple', title: '링크를 복사했어요' })}
          >
            <img src="/discover/arrow-up-tray.svg" alt="" width={24} height={24} />
          </button>
        </div>,
        document.body,
      )}

      <SavePostSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        pending={save.isPending}
        title="내 아카이브에 저장"
        onSave={(input) =>
          save.mutate(
            { post, ...input },
            {
              onSuccess: (myPostId) => {
                setSheetOpen(false);
                showToast({
                  variant: 'action',
                  title: '내 아카이브에 저장했어요',
                  actionLabel: '보러가기',
                  onAction: () => navigate(`/post/${myPostId}`),
                });
              },
              onError: () => showToast({ variant: 'simple', title: '저장하지 못했어요' }),
            },
          )
        }
      />
      {wall}
    </PinnedHeaderLayout>
  );
}
