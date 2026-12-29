import './recap.css';
import { type CSSProperties, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import nookLogo from '@/assets/logo/header_logo.svg';
import { useMyProfile } from '@/features/my/api/queries';
import { Icon24Close } from '@/shared/icons/NookIcons';
import { useMyRecap } from './api/queries';
import type { BackdropOverrides } from './RecapBackdropEditor';
import { recapSlides } from './RecapSlides';
import { backdropVars, DEFAULT_BACKDROP } from './recapBackdrop';
import { type MyRecap, recapPhotos } from './recapData';

/** 이만큼 누르고 있으면 "넘기기"가 아니라 "멈춤"으로 본다. */
const HOLD_MS = 220;

const BackdropDevTools = import.meta.env.DEV
  ? lazy(async () => ({
      default: (await import('./RecapBackdropEditor')).RecapBackdropDevTools,
    }))
  : null;

/** 화면 전체에 옅게 까는 노이즈 타일. */
function createGrain(): string | undefined {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const image = context?.createImageData(128, 128);
  if (!context || !image?.data) return undefined;
  for (let k = 0; k < image.data.length; k += 4) {
    image.data.fill(Math.random() * 255, k, k + 3);
    image.data[k + 3] = Math.random() * 30;
  }
  context.putImageData(image, 0, 0);
  return `url(${canvas.toDataURL()})`;
}

/**
 * 연말 결산 스토리. 진행 막대가 다 차면 다음 장으로 넘어가고 마지막 장에서 멈춘다.
 * 화면 왼쪽·오른쪽을 누르면 이전·다음 장, 어디든 누르고 있으면 멈춘다.
 */
export function RecapStory({
  recap,
  nickname,
  onClose,
}: {
  recap: MyRecap;
  nickname: string;
  onClose: () => void;
}) {
  const slides = useMemo(() => recapSlides(recap, nickname), [recap, nickname]);
  const photos = useMemo(() => recapPhotos(recap), [recap]);
  const [grain] = useState(createGrain);
  const [index, setIndex] = useState(0);
  const [holding, setHolding] = useState(false);
  // 개발 환경 전용: 스페이스바 멈춤과 배경 편집기.
  const [devPaused, setDevPaused] = useState(false);
  const [editing, setEditing] = useState(false);
  const [overrides, setOverrides] = useState<BackdropOverrides>({});
  const holdTimer = useRef<number | undefined>(undefined);
  const held = useRef(false);

  const last = slides.length - 1;
  const move = (step: number) => setIndex((prev) => Math.max(0, Math.min(last, prev + step)));

  useEffect(() => () => window.clearTimeout(holdTimer.current), []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowRight') setIndex((prev) => Math.min(last, prev + 1));
      else if (event.key === 'ArrowLeft') setIndex((prev) => Math.max(0, prev - 1));
      else if (event.key === 'Escape') onClose();
      else if (import.meta.env.DEV && event.code === 'Space') {
        event.preventDefault();
        setDevPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last, onClose]);

  const slide = slides[index];
  if (!slide) return null;

  const backdrop = { ...DEFAULT_BACKDROP, ...slide.backdrop, ...overrides[slide.id] };
  const autoPhoto = index % Math.max(1, photos.length);
  const backdropPhoto = photos[backdrop.photo ?? autoPhoto] ?? photos[autoPhoto];

  const pressStart = () => {
    held.current = false;
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      setHolding(true);
    }, HOLD_MS);
  };
  const pressEnd = () => {
    window.clearTimeout(holdTimer.current);
    setHolding(false);
  };
  const tap = (step: number) => () => {
    // 길게 눌러 멈췄다 뗀 것은 넘기기가 아니다.
    if (held.current) held.current = false;
    else move(step);
  };

  return (
    <section
      className={`recap ${holding || devPaused || editing ? 'is-paused' : ''}`}
      style={
        {
          '--logo': `url("${nookLogo}")`,
          '--grain': grain,
          ...backdropVars(backdrop),
        } as CSSProperties
      }
      aria-roledescription="스토리"
      aria-label={`${nickname}님의 nook ${recap.year} 결산`}
      onPointerDown={pressStart}
      onPointerUp={pressEnd}
      onPointerCancel={pressEnd}
      onPointerLeave={pressEnd}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="recap-backdrop" aria-hidden>
        {backdropPhoto ? (
          <img
            key={backdropPhoto}
            src={backdropPhoto}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
          />
        ) : null}
        <i className="recap-tint" />
      </div>
      <div className="recap-bars" aria-hidden>
        {slides.map((item, i) => (
          <i key={item.id} className={i < index ? 'done' : i === index ? 'now' : ''}>
            <b
              style={i === index ? ({ '--ms': `${item.ms}ms` } as CSSProperties) : undefined}
              onAnimationEnd={i === index && index < last ? () => move(1) : undefined}
            />
          </i>
        ))}
      </div>
      <div className="recap-head">
        <i className="recap-logo" aria-hidden />
        <button type="button" className="recap-close" aria-label="결산 닫기" onClick={onClose}>
          <Icon24Close />
        </button>
      </div>

      {/* key 로 다시 마운트해 장마다 등장 애니메이션을 처음부터 재생한다. */}
      <section key={slide.id} aria-live="polite" aria-label={`${index + 1} / ${slides.length}`}>
        {slide.content}
      </section>

      <button
        type="button"
        className="recap-tap prev"
        aria-label="이전 장"
        disabled={index === 0}
        onClick={tap(-1)}
      />
      <button
        type="button"
        className="recap-tap next"
        aria-label="다음 장"
        disabled={index === last}
        onClick={tap(1)}
      />
      <div className="recap-grain" />
      {BackdropDevTools ? (
        <Suspense>
          <BackdropDevTools
            slideId={slide.id}
            base={slide.backdrop}
            photos={photos}
            autoPhoto={autoPhoto}
            onOverridesChange={setOverrides}
            onOpenChange={setEditing}
          />
        </Suspense>
      ) : null}
    </section>
  );
}

/** `/recap` — 볼 결산이 없으면(운영 공개 전, 조회 실패 포함) 아카이브로 보낸다. */
export function RecapPage() {
  const navigate = useNavigate();
  const recap = useMyRecap();
  const profile = useMyProfile();

  if (recap.isPending || profile.isPending) return <div className="recap" aria-busy />;
  if (!recap.data) return <Navigate to="/archive" replace />;

  const close = () => {
    // 푸시·링크로 바로 들어와 돌아갈 화면이 없으면 아카이브로 간다.
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate('/archive', { replace: true });
  };

  return (
    <RecapStory recap={recap.data} nickname={profile.data?.nickname || '회원'} onClose={close} />
  );
}
