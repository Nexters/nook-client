import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon32Delete } from '@/shared/icons/NookIcons';
import { useToast } from '@/shared/toast';
import { Button } from '@/shared/ui';
import { usePlaceReminder, useUnlinkedPosts, useUpdatePlaceReminder } from '../api/queries';
import {
  clearReminderHidden,
  hideReminderFor24h,
  isReminderHidden,
} from '../lib/reminderDismissal';

/** 등장 전 기다리는 시간(ms) — 아카이브 목록이 자리 잡은 뒤 배너가 열린다. */
const REVEAL_DELAY_MS = 900;
/** 사진 카드 기울기(장수별). 기획 프로토타입(`prototype/purr`) 값 그대로. */
const PHOTO_ANGLES: Record<number, number[]> = { 1: [0], 2: [-4, 4], 3: [-8, 0, 8] };
/** 기울인 사진이 차지하는 바깥 상자(회전 후 외접 사각형) — 장수별. */
const PHOTO_BOX: Record<number, { width: number; height: number }> = {
  1: { width: 90, height: 112 },
  2: { width: 97.593, height: 118.005 },
  3: { width: 104.712, height: 123.436 },
};
/** 이번 앱 실행에서 이미 펼쳐 보였는지 — 다른 화면에 다녀와도 등장 애니메이션을 다시 돌리지 않는다. */
let revealedThisSession = false;

/**
 * 장소 미연결 게시물 배너 카드(NOOK-419). 등장·닫힘 인터랙션은 `global.css` 의 `.reminder-*`.
 * 사진이 있으면 다 받은 뒤에 열린다 — 빈 사진 자리로 열리지 않게.
 */
export function PlaceConnectionReminderCard({
  count,
  thumbnails,
  visible,
  onDismiss,
  onDisable,
  onView,
  revealDelay = REVEAL_DELAY_MS,
  rememberReveal = true,
}: {
  count: number;
  thumbnails: string[];
  /** false 면 접히며 사라진다(닫기·다시 보지 않음). 다시 true 가 되면 펼쳐진다. */
  visible: boolean;
  onDismiss: () => void;
  onDisable: () => void;
  onView: () => void;
  /** 등장 전 기다리는 시간(ms). 릴리즈 노트 미리보기는 더 빨리 연다. */
  revealDelay?: number;
  /** false 면 이번 실행의 "이미 펼쳐 보임" 기억을 읽지도 남기지도 않는다(미리보기용). */
  rememberReveal?: boolean;
}) {
  const [instant, setInstant] = useState(() => rememberReveal && revealedThisSession);
  // 닫았다가 토스트 취소로 되살릴 때는 다시 펼쳐지는 모습을 보여준다.
  if (instant && !visible) setInstant(false);
  const [delayElapsed, setDelayElapsed] = useState(instant);
  const [readySources, setReadySources] = useState<ReadonlySet<string>>(() => new Set());
  const photos = thumbnails.slice(0, Math.min(count, 3));
  const revealed = instant || (delayElapsed && photos.every((src) => readySources.has(src)));
  if (revealed && visible && rememberReveal) revealedThisSession = true;
  const markReady = (src: string) =>
    setReadySources((previous) => (previous.has(src) ? previous : new Set(previous).add(src)));

  useEffect(() => {
    if (delayElapsed) return;
    const timer = window.setTimeout(() => setDelayElapsed(true), revealDelay);
    return () => window.clearTimeout(timer);
  }, [delayElapsed, revealDelay]);

  const angles = PHOTO_ANGLES[photos.length] ?? [];
  const box = PHOTO_BOX[photos.length];

  return (
    <div
      className="reminder-reveal"
      data-revealed={revealed}
      data-instant={instant}
      data-visible={visible}
      aria-hidden={!visible}
      inert={!visible}
    >
      <div className="reminder-reveal-clip">
        <section
          aria-label="장소 미연결 게시물 안내"
          className="reminder-card relative mb-2 flex flex-col items-center rounded bg-gray-0 p-4"
        >
          <div className="flex w-full flex-col gap-1 p-2">
            <p className="text-b1 font-semibold text-gray-100">
              장소 없는 게시물이 <span className="text-nook-blue">{count}개</span> 있어요!
            </p>
            <p className="text-b2 text-gray-70">게시물 확인하고 장소를 직접 추가해보세요.</p>
          </div>
          {photos.length > 0 && box ? (
            <div className="flex items-start justify-center pt-4">
              {photos.map((src, index) => {
                const angle = angles[index] ?? 0;
                return (
                  <div
                    key={src}
                    className="flex shrink-0 items-center justify-center"
                    style={{
                      width: angle === 0 ? 90 : box.width,
                      height: angle === 0 ? 112 : box.height,
                      marginRight: index < photos.length - 1 ? -20 : 0,
                    }}
                  >
                    <div
                      className="reminder-photo relative h-28 w-[90px] overflow-hidden rounded-lg shadow-[0_10px_10px_rgba(0,0,0,0.1)]"
                      style={{
                        // 모여 있다가 카드가 거의 다 열린 뒤 부채꼴로 펼친다.
                        transform: revealed
                          ? `rotate(${angle}deg)`
                          : `translate3d(${((photos.length - 1) / 2 - index) * 16}px, 8px, 0) scale(.97)`,
                        transitionDelay: `${420 + ([0, 70, 120][index] ?? 0)}ms`,
                      }}
                    >
                      <img
                        src={src}
                        onLoad={() => markReady(src)}
                        onError={() => markReady(src)}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      {count > 3 && index === 2 ? (
                        <span className="absolute inset-0 flex items-center justify-center bg-black/50 font-mono text-e2 text-gray-0">
                          +{count - 3}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
          <div className="reminder-actions mt-4 flex w-full gap-2">
            {/* 시안의 Secondary 는 gray-20 바탕이라 공용 secondary(gray-60)를 여기서만 덮는다. */}
            <Button
              variant="secondary"
              className="flex-1 bg-gray-20 text-gray-90 hover:bg-gray-30 active:bg-gray-30"
              onClick={onDisable}
            >
              다시 보지 않음
            </Button>
            <Button className="flex-1" onClick={onView}>
              게시물 보기
            </Button>
          </div>
          <button
            type="button"
            aria-label="미연결 게시물 안내 닫기"
            className="absolute top-3 right-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100"
            onClick={onDismiss}
          >
            <Icon32Delete />
          </button>
        </section>
      </div>
    </div>
  );
}

/**
 * 아카이브 메인의 장소 미연결 배너(NOOK-419).
 *
 * - 서버 `showBanner`(설정 ON + 대상 1개 이상) 이고 X 로 24시간 숨긴 중이 아니면 보인다.
 * - X: 토스트 없이 24시간 숨김(기기 기준). 숨김 여부는 진입할 때 읽는다 — 24시간이 지나면
 *   "다음 아카이브 진입 시" 다시 보인다(보고 있는 중에 불쑥 나타나지 않는다).
 * - `held`: 먼저 뜬 다른 배너(연말 결산)가 있는 동안 접어 두고, 그 배너가 닫히면 이어서 연다.
 * - 다시 보지 않음: 설정 OFF + 안내 토스트. 토스트의 취소는 설정을 되돌려 배너를 다시 연다.
 */
export function PlaceConnectionReminder({ held = false }: { held?: boolean }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const reminder = usePlaceReminder();
  const updateReminder = useUpdatePlaceReminder();
  const [hidden, setHidden] = useState(isReminderHidden);
  const count = reminder.data?.unlinkedPostCount ?? 0;
  const wanted = Boolean(reminder.data?.showBanner) && !hidden;
  const visible = wanted && !held;
  const posts = useUnlinkedPosts(wanted);

  // 대상이 없으면 접힐 자리도 없다. 설정 OFF 여도 수는 오므로, 그때는 접힌 채로 둬서
  // 토스트의 취소로 되살릴 때 그 자리에서 펼쳐지게 한다.
  if (count < 1) return null;
  // 사진 목록이 오기 전에 열면 사진 없는 카드로 열렸다가 사진이 붙으며 한 번 더 늘어난다.
  if (wanted && posts.isPending) return null;

  const restore = () => {
    clearReminderHidden();
    setHidden(false);
    updateReminder.mutate(true, {
      onError: () => showToast({ variant: 'simple', title: '설정을 변경하지 못했어요.' }),
    });
  };

  return (
    <PlaceConnectionReminderCard
      count={count}
      visible={visible}
      thumbnails={(posts.data ?? [])
        .flatMap((post) => (post.thumbnails ?? []).slice(0, 1))
        .slice(0, 3)}
      onDismiss={() => {
        hideReminderFor24h();
        setHidden(true);
      }}
      onDisable={() =>
        updateReminder.mutate(false, {
          onSuccess: () =>
            showToast({
              variant: 'link',
              title: '마이페이지> 설정에서 다시 킬 수 있어요.',
              actionLabel: '취소',
              onAction: restore,
            }),
          onError: () => showToast({ variant: 'simple', title: '설정을 변경하지 못했어요.' }),
        })
      }
      onView={() => navigate('/archive/unlinked-posts')}
    />
  );
}
