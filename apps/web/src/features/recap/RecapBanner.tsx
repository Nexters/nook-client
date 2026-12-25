import './recap-banner.css';
import { type CSSProperties, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon24Delete } from '@/shared/icons/NookIcons';
import { Button } from '@/shared/ui';
import { useMyRecap } from './api/queries';
import { type MyRecap, recapPhotos } from './recapData';
import { dismissRecapBanner, isRecapBannerDismissed } from './recapDismissal';

/** 등장 전 기다리는 시간(ms) — 장소 미연결 배너와 같다. */
const REVEAL_DELAY_MS = 900;
/** 그 뒤로 사진을 더 기다리는 최대 시간(ms). */
const PHOTO_WAIT_MS = 1500;
/** 사진 카드 자리(카드 오른쪽 위 기준, px). 맨 오른쪽은 일부러 카드 밖으로 조금 잘린다. */
const PHOTO_CARDS = [
  { right: 52, top: 46, rotate: -8 },
  { right: 10, top: 38, rotate: 6 },
  { right: -30, top: 58, rotate: -3 },
];
/** 이보다 적게 담았으면 결산에 볼 내용이 적어 배너를 띄우지 않는다. */
const MIN_PLACES = 5;
/** 이번 앱 실행에서 이미 펼쳐 보였는지 — 결산을 보고 돌아와도 등장 애니메이션을 다시 돌리지 않는다. */
let revealedThisSession = false;

/** 배너 노출 기간 — 결산 연도의 12월 28일부터 이듬해 1월 31일까지(KST). */
function isBannerPeriod(year: number): boolean {
  const now = Date.now();
  return (
    now >= Date.parse(`${year}-12-28T00:00:00+09:00`) &&
    now < Date.parse(`${year + 1}-02-01T00:00:00+09:00`)
  );
}

/** 아카이브 탭의 결산 배너 상태. 아래 배너가 순서를 맞출 수 있게 `blocking` 을 함께 준다. */
export function useRecapBanner() {
  const { data: recap, isPending } = useMyRecap();
  const [dismissed, setDismissed] = useState(false);
  const available = Boolean(
    recap && recap.totals.places >= MIN_PLACES && isBannerPeriod(recap.year),
  );
  const visible = Boolean(recap && available && !dismissed && !isRecapBannerDismissed(recap.year));

  return {
    recap: available ? recap : null,
    visible,
    /** 결산 배너가 떠 있거나 뜰지 아직 모르는 동안 true */
    blocking: isPending || visible,
    dismiss: () => {
      if (recap) dismissRecapBanner(recap.year);
      setDismissed(true);
    },
  };
}

/** 아카이브 탭 맨 위의 연말 결산 배너(NOOK-480). 등장·닫힘은 장소 미연결 배너의 `.reminder-*` 를 같이 쓴다. */
export function RecapBanner({
  recap,
  visible,
  onDismiss,
}: {
  recap: MyRecap;
  visible: boolean;
  onDismiss: () => void;
}) {
  const navigate = useNavigate();
  const [instant] = useState(revealedThisSession);
  const [delayElapsed, setDelayElapsed] = useState(instant);
  const [waitedEnough, setWaitedEnough] = useState(instant);
  const [readySources, setReadySources] = useState<ReadonlySet<string>>(() => new Set());
  const photos = recapPhotos(recap).slice(0, PHOTO_CARDS.length);
  const revealed = delayElapsed && (waitedEnough || photos.every((src) => readySources.has(src)));
  const markReady = (src: string) =>
    setReadySources((previous) => (previous.has(src) ? previous : new Set(previous).add(src)));

  useEffect(() => {
    if (instant) return;
    const delay = window.setTimeout(() => setDelayElapsed(true), REVEAL_DELAY_MS);
    const limit = window.setTimeout(() => setWaitedEnough(true), REVEAL_DELAY_MS + PHOTO_WAIT_MS);
    return () => {
      window.clearTimeout(delay);
      window.clearTimeout(limit);
    };
  }, [instant]);
  useEffect(() => {
    if (revealed && visible) revealedThisSession = true;
  }, [revealed, visible]);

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
          aria-label={`${recap.year} 결산 안내`}
          className="reminder-card relative mb-2 overflow-hidden rounded-sm bg-gray-0 p-4"
        >
          <div className="relative z-10 flex w-[180px] flex-col gap-4">
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-b1 text-gray-100">
                <span className="text-nook-blue">{recap.year}</span> 누크 연말 결산이
                <br />
                도착했어요
              </p>
              <p className="whitespace-nowrap text-b2 text-gray-70">
                올해 저장한 장소 {recap.totals.places.toLocaleString('ko-KR')}곳 돌아보기
              </p>
            </div>
            <div className="reminder-actions flex gap-2">
              <Button size="sm" onClick={() => navigate('/recap')}>
                결산 보러가기
              </Button>
            </div>
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-[150px]">
            {PHOTO_CARDS.map((card, index) => {
              const src = photos[index];
              if (!src) return null;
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
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              );
            })}
          </div>
          {/* 사진 위에 놓여도 눌리도록 맨 위에 둔다. */}
          <button
            type="button"
            aria-label="결산 안내 닫기"
            className="absolute top-2 right-2 z-20 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100"
            onClick={onDismiss}
          >
            <Icon24Delete />
          </button>
        </section>
      </div>
    </div>
  );
}
