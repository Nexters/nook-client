import './recap.css';
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import nookLogo from '@/assets/logo/header_logo.svg';
import { Icon24Close } from '@/shared/icons/NookIcons';
import { RECAP_SLIDES } from './RecapSlides';
import { MOCK_RECAP, type MyRecap } from './recapData';

/** 이만큼 누르고 있으면 "넘기기"가 아니라 "멈춤"으로 본다. */
const HOLD_MS = 220;

/** 화면 전체에 옅게 까는 노이즈 타일. 한 번만 만들어 data URL 로 쓴다. */
function useGrain() {
  return useMemo(() => {
    if (typeof document === 'undefined') return undefined;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    // 캔버스를 못 쓰는 환경(테스트 jsdom 등)에서는 그레인 없이 그린다.
    const g = (() => {
      try {
        return c.getContext('2d');
      } catch {
        return null;
      }
    })();
    const im = g?.createImageData?.(128, 128);
    if (!g || !im?.data) return undefined;
    for (let k = 0; k < im.data.length; k += 4) {
      const v = (Math.random() * 255) | 0;
      im.data[k] = im.data[k + 1] = im.data[k + 2] = v;
      im.data[k + 3] = (Math.random() * 30) | 0;
    }
    g.putImageData(im, 0, 0);
    return `url(${c.toDataURL()})`;
  }, []);
}

/**
 * 나의 nook 연말 결산. 인스타그램 스토리처럼 장마다 정해진 시간 동안 진행 막대가 차고 다음 장으로 넘어간다.
 * 화면 왼쪽·오른쪽을 누르면 이전·다음 장, 누르고 있으면 멈춘다. 마지막 장에서는 멈춰 있는다.
 */
export function RecapPage({ recap = MOCK_RECAP }: { recap?: MyRecap }) {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const holdTimer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const grain = useGrain();
  const slide = RECAP_SLIDES[index] ?? RECAP_SLIDES[0];
  const last = RECAP_SLIDES.length - 1;

  const go = useCallback((next: number) => setIndex(Math.max(0, Math.min(last, next))), [last]);
  const close = useCallback(() => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/my', { replace: true });
  }, [navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, close]);

  const pressStart = () => {
    held.current = false;
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, HOLD_MS);
  };
  const pressEnd = () => {
    window.clearTimeout(holdTimer.current);
    setPaused(false);
  };
  const tap = (step: number) => () => {
    // 길게 눌러 멈췄다 뗀 것은 넘기기가 아니다.
    if (held.current) {
      held.current = false;
      return;
    }
    go(index + step);
  };

  return (
    <section
      className={`recap ${paused ? 'is-paused' : ''}`}
      data-key={slide.key}
      style={{ '--logo': `url("${nookLogo}")`, '--grain': grain } as CSSProperties}
      aria-roledescription="스토리"
      aria-label={`${recap.nickname}님의 nook ${recap.year} 결산`}
    >
      <div className="recap-bars" aria-hidden>
        {RECAP_SLIDES.map((s, i) => (
          <i
            // biome-ignore lint/suspicious/noArrayIndexKey: 장 순서는 바뀌지 않는다
            key={i}
            className={i < index ? 'done' : i === index ? 'now' : ''}
          >
            <b
              style={i === index ? ({ '--ms': `${s.ms}ms` } as CSSProperties) : undefined}
              onAnimationEnd={i === index && index < last ? () => go(index + 1) : undefined}
            />
          </i>
        ))}
      </div>
      <div className={`recap-head ${slide.photo ? 'recap-photo-head' : ''}`}>
        <i className="recap-logo" aria-hidden />
        <button type="button" className="recap-close" aria-label="결산 닫기" onClick={close}>
          <Icon24Close />
        </button>
      </div>

      {/* key 로 다시 마운트해 장마다 등장 애니메이션을 처음부터 재생한다. */}
      <section key={index} aria-live="polite" aria-label={`${index + 1} / ${RECAP_SLIDES.length}`}>
        {slide.render(recap)}
      </section>

      <button
        type="button"
        className="recap-tap prev"
        aria-label="이전 장"
        onPointerDown={pressStart}
        onPointerUp={pressEnd}
        onPointerCancel={pressEnd}
        onPointerLeave={pressEnd}
        onClick={tap(-1)}
      />
      <button
        type="button"
        className="recap-tap next"
        aria-label="다음 장"
        onPointerDown={pressStart}
        onPointerUp={pressEnd}
        onPointerCancel={pressEnd}
        onPointerLeave={pressEnd}
        onClick={tap(1)}
      />
      <div className="recap-grain" />
    </section>
  );
}
