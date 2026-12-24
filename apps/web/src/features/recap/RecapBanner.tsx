import '@/features/archive/components/place-connection-reminder.css';
import './recap-banner.css';
import { type CSSProperties, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon24Delete } from '@/shared/icons/NookIcons';
import { Button } from '@/shared/ui';
import { MOCK_RECAP, type MyRecap } from './recapData';

/** 닫기(X) — 이번 방문(세션) 동안만 숨긴다. */
export const RECAP_BANNER_DISMISSED_KEY = 'nook.recap-banner.dismissed';

/**
 * 오른쪽 사진 카드 자리(카드 오른쪽 위 기준, px) — 누크 사진처럼 모서리가 둥근 세로 사진을 살짝씩 기울여 겹친다.
 * 맨 오른쪽 사진은 일부러 카드 밖으로 조금 잘린다.
 */
/** 등장 뒤 사진을 기다리는 최대 시간(ms). */
const PHOTO_WAIT_MS = 1500;

const PHOTO_CARDS = [
  { right: 52, top: 46, rotate: -8 },
  { right: 10, top: 38, rotate: 6 },
  { right: -30, top: 58, rotate: -3 },
];

/** 이번 방문에서 결산 배너를 닫았는지. */
export function readRecapDismissed(year: number) {
  try {
    return sessionStorage.getItem(RECAP_BANNER_DISMISSED_KEY) === String(year);
  } catch {
    return false;
  }
}

/**
 * 연말 결산 인앱 배너 — 장소 미연결 게시물 배너(PlaceConnectionReminderCard)와 같은 흰 카드·버튼·닫기를 쓰고,
 * 오른쪽에 결산에 나오는 장소 사진 3장을 살짝 기울여 겹쳐 둔다(맨 오른쪽은 카드 밖으로 조금 잘린다).
 * 등장·닫힘 모션도 같은 배너와 같고, 사진은 카드가 열린 뒤 하나씩 떠올라 기울어진다.
 */
export function RecapBannerCard({
  recap,
  onDismiss,
  onView,
  revealDelay = 900,
  visible: shown = true,
}: {
  recap: MyRecap;
  onDismiss: () => void;
  onView: () => void;
  revealDelay?: number;
  visible?: boolean;
}) {
  const photos = [recap.firstSave, ...recap.hoodPlaces, ...recap.savedPosts]
    .slice(0, PHOTO_CARDS.length)
    .map((item) => item.imageUrl);
  const [delayElapsed, setDelayElapsed] = useState(false);
  const [readySources, setReadySources] = useState<Set<string>>(() => new Set());
  // 사진을 다 받은 뒤 열되, 바깥 사진이 느리면 오래 기다리지 않는다.
  const [waitedEnough, setWaitedEnough] = useState(false);
  const revealed = delayElapsed && (waitedEnough || photos.every((src) => readySources.has(src)));
  const markReady = (src: string) =>
    setReadySources((previous) => {
      if (previous.has(src)) return previous;
      return new Set(previous).add(src);
    });
  useEffect(() => {
    const timer = window.setTimeout(() => setDelayElapsed(true), revealDelay);
    const fallback = window.setTimeout(() => setWaitedEnough(true), revealDelay + PHOTO_WAIT_MS);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fallback);
    };
  }, [revealDelay]);

  return (
    <div
      className="reminder-reveal"
      data-revealed={revealed}
      data-visible={shown}
      aria-hidden={!shown}
      inert={!shown}
    >
      <div className="reminder-reveal-clip">
        <section
          aria-label={`${recap.year} 결산 안내`}
          className="reminder-card relative mb-2 overflow-hidden rounded-sm bg-gray-0 p-4"
        >
          {/* 모서리·바깥 여백은 아래 아카이브 폴더 카드(ArchiveCard: rounded-sm · p-4)와 같다. */}
          <div className="relative z-10 flex w-[180px] flex-col gap-4">
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-b1 text-gray-100">
                <span className="text-nook-blue">{recap.year}</span> 누크 연말 결산이
                <br />
                도착했어요
              </p>
              <p className="whitespace-nowrap text-b2 text-gray-70">
                올해 저장한 장소 {recap.totals.places}곳 돌아보기
              </p>
            </div>
            <div className="reminder-actions flex gap-2">
              <Button size="sm" onClick={onView}>
                결산 보러가기
              </Button>
            </div>
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-[150px]">
            {photos.map((src, index) => {
              const card = PHOTO_CARDS[index];
              if (!card) return null;
              return (
                <div
                  key={src}
                  className="recap-banner-photo absolute h-[88px] w-[68px] overflow-hidden rounded-lg shadow-[0_10px_10px_rgba(0,0,0,0.1)]"
                  style={
                    {
                      right: card.right,
                      top: card.top,
                      '--recap-photo-rotate': `${card.rotate}deg`,
                      transitionDelay: `${360 + index * 70}ms`,
                    } as CSSProperties
                  }
                >
                  <img
                    src={src}
                    onLoad={() => markReady(src)}
                    onError={() => markReady(src)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              );
            })}
          </div>
          {/* 닫기 — 사진 위에 놓여도 눌리도록 맨 위에 둔다. */}
          <button
            type="button"
            aria-label="결산 안내 닫기"
            className="absolute top-2 right-2 z-20 rounded-full focus-visible:ring-2"
            onClick={onDismiss}
          >
            <Icon24Delete />
          </button>
        </section>
      </div>
    </div>
  );
}

/** 아카이브 탭 맨 위에 뜨는 결산 배너. 결산 API 전까지 예시 데이터(MOCK_RECAP)로 그린다.
 * `hidden`·`onDismiss` 를 넘기면 숨김 상태를 사용처가 쥔다 — 아카이브 탭은 결산 배너를 닫은 뒤에
 * 장소 미연결 배너를 이어서 띄운다. */
export function RecapBanner({
  recap = MOCK_RECAP,
  hidden: hiddenProp,
  onDismiss,
}: {
  recap?: MyRecap;
  hidden?: boolean;
  onDismiss?: () => void;
}) {
  const navigate = useNavigate();
  const [ownHidden, setOwnHidden] = useState(() => readRecapDismissed(recap.year));
  const hidden = hiddenProp ?? ownHidden;
  const dismiss = () => {
    try {
      sessionStorage.setItem(RECAP_BANNER_DISMISSED_KEY, String(recap.year));
    } catch {
      // 저장소를 못 쓰면 이번 화면에서만 숨긴다.
    }
    setOwnHidden(true);
    onDismiss?.();
  };

  return (
    <RecapBannerCard
      recap={recap}
      visible={!hidden}
      onDismiss={dismiss}
      onView={() => navigate('/recap')}
    />
  );
}
