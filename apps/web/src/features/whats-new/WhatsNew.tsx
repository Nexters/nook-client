import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useHasSaveHistory } from '@/features/archive/api/queries';
import { PlaceConnectionReminderCard } from '@/features/archive/components/PlaceConnectionReminder';
import { useIsAuthenticated } from '@/features/auth/session/AuthSessionProvider';
import { Icon16Archive } from '@/shared/icons/NookIcons';
import { PostSharePreview } from './PostSharePreview';
import { ViewModePreview } from './ViewModePreview';
import { type WhatsNewItem, WhatsNewSheet } from './WhatsNewSheet';

/**
 * 지금 안내하는 릴리즈 노트. 다음 업데이트 때 버전과 항목을 바꾸면, 아직 이 버전을 닫지 않은
 * 기기에서 한 번 더 자동으로 뜬다.
 */
export const RELEASE_NOTE: { version: string; items: WhatsNewItem[] } = {
  version: '1.3.0',
  items: [
    {
      id: 'archive-view',
      title: '게시물 보기 방식',
      description: '피드, 그리드, 리스트 중\n원하는 방식을 선택해 게시물을 볼 수 있어요.',
      preview: <ViewModePreview />,
    },
    {
      id: 'post-share',
      title: '게시물 공유',
      description: '게시물 더보기에서 바로 링크를 보낼 수 있어요.\n받은 사람도 장소까지 함께 봐요.',
      preview: <PostSharePreview />,
    },
    {
      id: 'unlinked-places',
      title: '장소 없는 게시물 알림',
      description: '장소가 연결되지 않은 게시물을\n확인하고 장소를 추가해보세요.',
      preview: (
        <div className="pointer-events-none -mx-4 -mt-5 bg-gray-10 px-3 pt-3">
          <PlaceConnectionReminderCard
            count={12}
            visible
            revealDelay={250}
            rememberReveal={false}
            thumbnails={[
              '/whats-new/view-1.jpg',
              '/whats-new/pangyo-cafe.jpg',
              '/whats-new/view-3.jpg',
            ]}
            onDismiss={() => {}}
            onDisable={() => {}}
            onView={() => {}}
          />
          <div className="flex items-center gap-2 rounded bg-gray-0 p-4 text-b2 text-gray-90">
            <Icon16Archive />
            커피 한 잔의 여유
          </div>
        </div>
      ),
    },
  ],
};

export const WHATS_NEW_SEEN_KEY = 'nook.whats-new.seen';
/** QA 용 — `?whatsNew=1` 로 들어오면 이미 닫은 버전도 다시 연다. */
const REPLAY_PARAM = 'whatsNew';

function markSeen() {
  try {
    localStorage.setItem(WHATS_NEW_SEEN_KEY, RELEASE_NOTE.version);
  } catch {
    // 저장소가 막혀도 이번 실행에서는 닫힌 채로 둔다.
  }
}

function readSeen() {
  try {
    return localStorage.getItem(WHATS_NEW_SEEN_KEY);
  } catch {
    return null;
  }
}

/**
 * 릴리즈 노트 자동 안내(NOOK-444). 로그인한 사용자에게 새 버전을 한 번 띄우고, 닫으면
 * 그 버전을 기기에 기억해 다시 띄우지 않는다.
 * 아직 아무것도 저장하지 않은 새 사용자는 "새로워진 점"이 의미가 없고 첫 저장 안내
 * (FirstSaveModal)와 겹치므로 띄우지 않고 본 것으로 둔다.
 */
export function WhatsNewHost() {
  const isAuthenticated = useIsAuthenticated();
  const [params, setParams] = useSearchParams();
  const [unseen, setUnseen] = useState(() => readSeen() !== RELEASE_NOTE.version);
  const hasSaveHistory = useHasSaveHistory();
  const replay = params.get(REPLAY_PARAM) === '1';

  useEffect(() => {
    if (isAuthenticated && unseen && hasSaveHistory === false) {
      markSeen();
      setUnseen(false);
    }
  }, [isAuthenticated, unseen, hasSaveHistory]);

  if (!isAuthenticated) return null;
  if (!replay && !(unseen && hasSaveHistory === true)) return null;

  return (
    <WhatsNewSheet
      open
      onOpenChange={(open) => {
        if (open) return;
        setUnseen(false);
        markSeen();
        if (replay) {
          const next = new URLSearchParams(params);
          next.delete(REPLAY_PARAM);
          setParams(next, { replace: true });
        }
      }}
      version={RELEASE_NOTE.version}
      items={RELEASE_NOTE.items}
    />
  );
}
