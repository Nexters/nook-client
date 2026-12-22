import './whats-new.css';
import { type ReactNode, useState } from 'react';
import { PlaceConnectionReminderCard } from '@/features/archive/components/PlaceConnectionReminder';
import {
  Icon24ArchiveAdd,
  Icon24Filter,
  Icon24MappinOn,
  Icon24Share,
  Icon32DiscoverSelected,
} from '@/shared/icons/NookIcons';
import {
  Button,
  CarouselIndicator,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  SwipePager,
} from '@/shared/ui';
import {
  DiscoverFeedPreview,
  DiscoverRecommendPreview,
  DiscoverSavePreview,
} from './DiscoverPreviews';
import { PostSharePreview } from './PostSharePreview';
import { ViewModePreview } from './ViewModePreview';

export interface WhatsNewItem {
  id: string;
  icon: ReactNode;
  title: string;
  description: string;
  /**
   * 미리보기 영역 343×220 (rounded-xl). 업데이트마다 Figma 에서 이 프레임 크기로 잡아
   * @3x(1029×660) PNG/WebP 로 내보내 `image` 로 넣는다. 이미지가 없을 때만 `preview`
   * (실제 컴포넌트를 줄여 얹은 임시 화면)를 쓴다.
   */
  image?: string;
  preview?: ReactNode;
}

/**
 * 업데이트 안내 바텀시트 — "새로워진 점".
 * 버전 → 큰 제목 → 미리보기(실제 컴포넌트) → 아이콘·설명 한 줄 → 하단 버튼.
 * 항목이 여럿이면 좌우로 넘기고, 마지막 장에서 버튼이 '확인'이 된다.
 */
export function WhatsNewSheet({
  open,
  onOpenChange,
  version,
  items,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  version: string;
  items: WhatsNewItem[];
}) {
  const [index, setIndex] = useState(0);
  const last = index >= items.length - 1;
  const close = () => onOpenChange(false);

  // 우리 제목형 바텀시트 규격(ArchiveFilterSheet 와 같다): 핸들 없음, rounded-t-xl,
  // 헤더 px-4 pt-5 pb-4 에 버전과 제목, 탭바 위 z-[70],
  // 하단 버튼 Button_52(lg) 풀폭 p-4 + safe-area.
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setIndex(0);
      }}
    >
      <DrawerContent
        aria-describedby={undefined}
        showHandle={false}
        overlayClassName="z-[70]"
        className="z-[70] max-h-[calc(100dvh-2.5rem)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex flex-col px-4 pt-5 pb-4">
          <p className="text-b3 font-normal text-gray-60">버전 {version}</p>
          <DrawerTitle className="text-b1 font-semibold text-gray-100">
            이번에 업데이트 됐어요
          </DrawerTitle>
        </div>

        <SwipePager index={index} onIndexChange={setIndex} className="h-[310px] min-h-0 shrink-0">
          {items.map((item) => (
            <section key={item.id} aria-label={item.title} className="flex flex-col gap-5 px-4">
              <div
                aria-hidden="true"
                className="whats-new-enter whats-new-enter-2 relative h-[220px] overflow-hidden rounded-xl bg-gray-10"
              >
                {item.image ? (
                  <img src={item.image} alt="" className="size-full object-cover" />
                ) : (
                  // 임시 화면 — 실제 컴포넌트를 343 폭 그대로 그리고 줄여 얹는다.
                  <div className="absolute top-5 left-1/2 w-[343px] origin-top -translate-x-1/2 scale-[0.66] rounded-t-xl bg-gray-0 px-4 pt-5 pb-6 shadow-[0_4px_20px_0_rgba(0,0,0,0.1)]">
                    {item.preview}
                  </div>
                )}
              </div>
              <div className="whats-new-enter whats-new-enter-3 flex items-start gap-3">
                <div className="flex min-w-0 flex-col gap-0.5 pt-0.5">
                  <p className="text-b1 font-semibold text-gray-100">{item.title}</p>
                  <DrawerDescription className="whitespace-pre-line text-b2 font-normal tracking-[-0.4304px] text-gray-80">
                    {item.description}
                  </DrawerDescription>
                </div>
              </div>
            </section>
          ))}
        </SwipePager>

        {items.length > 1 ? (
          <CarouselIndicator
            count={items.length}
            activeIndex={index}
            onIndexChange={setIndex}
            className="mt-4"
          />
        ) : null}
        <div className="flex h-[87px] shrink-0 items-end px-4 pt-5 pb-4">
          <Button size="lg" fullWidth onClick={() => (last ? close() : setIndex(index + 1))}>
            {last ? '확인' : '다음'}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

const SAMPLE_PHOTOS = [1, 2, 3].map((n) => `/prototype/reminder/post-${n}.png`);

/** 프로토타입용 안내 항목 — 최근에 붙인 기능을 실제 컴포넌트로 보여준다. */
export const SAMPLE_WHATS_NEW: WhatsNewItem[] = [
  {
    id: 'archive-view',
    icon: <Icon24Filter />,
    title: '게시물 보기 방식',
    description: '피드, 그리드, 리스트 중\n원하는 방식을 선택해 게시물을 볼 수 있어요.',
    preview: <ViewModePreview />,
  },
  {
    id: 'post-share',
    icon: <Icon24Share />,
    title: '게시물 공유',
    description: '게시물 더보기에서 바로 링크를 보낼 수 있어요.\n받은 사람도 장소까지 함께 봐요.',
    preview: <PostSharePreview />,
  },
  {
    id: 'unlinked-places',
    icon: <Icon24MappinOn />,
    title: '장소 없는 게시물 알림',
    description: '장소가 연결되지 않은 게시물을\n확인하고 장소를 추가해보세요.',
    // 카드 자리는 처음부터 잡아 두고(화면이 아래로 펼쳐지지 않게) 카드 안에서
    // 카드 → 사진 → 버튼 순으로 등장한다. 스타일은 whats-new.css 의 .whats-new-reminder.
    preview: (
      <div className="whats-new-reminder pointer-events-none -mx-4 -mt-5 bg-gray-10 px-3 pt-3">
        <PlaceConnectionReminderCard
          count={12}
          revealDelay={250}
          thumbnails={SAMPLE_PHOTOS}
          onDismiss={() => {}}
          onDisable={() => {}}
          onView={() => {}}
        />
      </div>
    ),
  },
];

/** Discover 탭 업데이트 안내 — 추천(큐레이션) → 아카이브 추가 → 내 피드 순으로 새 탭을 소개한다. */
export const DISCOVER_WHATS_NEW: WhatsNewItem[] = [
  {
    id: 'discover-recommend',
    icon: <Icon32DiscoverSelected />,
    title: 'Discover 탭',
    description: '큐레이션으로 키워드순으로 정리된\n장소를 만나보세요.',
    preview: <DiscoverRecommendPreview />,
  },
  {
    id: 'discover-save',
    icon: <Icon24ArchiveAdd />,
    title: '아카이브 추가',
    description: '게시물과 장소를 탐색하며\n원하는 장소를 내 아카이브에 추가해보세요.',
    preview: <DiscoverSavePreview />,
  },
  {
    id: 'discover-feed',
    icon: <Icon24Filter />,
    title: '내 피드',
    description: '추가한 아카이브에 새 게시물이 올라오면\n내 피드에서 모아 볼 수 있어요.',
    preview: <DiscoverFeedPreview />,
  },
];

/** 버전별 안내 — 첫 항목이 최신이고, 아직 보지 않았다면 자동으로 한 번 띄운다. */
export const WHATS_NEW_RELEASES: { version: string; items: WhatsNewItem[] }[] = [
  { version: '1.2.9', items: DISCOVER_WHATS_NEW },
  { version: '1.4.0', items: SAMPLE_WHATS_NEW },
];
