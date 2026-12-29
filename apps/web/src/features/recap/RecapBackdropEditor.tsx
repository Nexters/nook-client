import './recap-backdrop-editor.css';
import { useEffect, useState } from 'react';
import { DEFAULT_BACKDROP, type RecapBackdrop, TINT_GROUPS } from './recapBackdrop';

const SLIDERS: {
  key: Exclude<keyof RecapBackdrop, 'photo' | 'tint'>;
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: 'blur', label: '흐림', min: 0, max: 120, step: 1 },
  { key: 'brightness', label: '밝기', min: 0.3, max: 1.4, step: 0.01 },
  { key: 'saturate', label: '채도', min: 0, max: 2.5, step: 0.05 },
  { key: 'zoom', label: '확대', min: 1, max: 2.5, step: 0.05 },
  { key: 'shade', label: '어둡게', min: 0, max: 2, step: 0.05 },
  { key: 'tintAmount', label: '색 투명도', min: 0, max: 1, step: 0.05 },
];

export type BackdropOverrides = Record<string, Partial<RecapBackdrop>>;

const STORE_KEY = 'nook.recap.backdrops';

function readStore(): BackdropOverrides {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as BackdropOverrides;
  } catch {
    return {};
  }
}

/** 개발용 — 장(slide id)마다 고친 배경 값을 이 브라우저에만 저장한다. */
function useBackdropOverrides() {
  const [store, setStore] = useState<BackdropOverrides>(readStore);
  const save = (next: BackdropOverrides) => {
    setStore(next);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      // 저장소를 못 쓰면 이번 화면에서만 유지한다.
    }
  };
  return {
    store,
    set: (id: string, patch: Partial<RecapBackdrop>) =>
      save({ ...store, [id]: { ...store[id], ...patch } }),
    reset: (id: string) => {
      const { [id]: _removed, ...rest } = store;
      save(rest);
    },
  };
}

/**
 * 로컬 전용 배경 편집기. 지금 보고 있는 장의 배경(사진 · 흐림 · 밝기 · 채도 · 확대 · 어둡게)을 슬라이더로 고친다.
 * 열려 있는 동안 스토리는 멈추고, 화면 탭(이전·다음 장)도 편집기 위에서는 먹지 않는다.
 */
function RecapBackdropEditor({
  slideId,
  value,
  photos,
  autoPhoto,
  onChange,
  onReset,
  onClose,
}: {
  slideId: string;
  value: RecapBackdrop;
  photos: string[];
  /** photo 가 null 일 때 실제로 깔리는 사진 번호 */
  autoPhoto: number;
  onChange: (patch: Partial<RecapBackdrop>) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const current = value.photo ?? autoPhoto;
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  const copy = () => {
    void navigator.clipboard?.writeText(JSON.stringify({ slideId, ...value }));
  };
  return (
    <div
      className="recap-bd-editor"
      role="dialog"
      aria-label="배경 편집"
      onPointerDown={stop}
      onClick={stop}
      onKeyDown={stop}
    >
      <div className="recap-bd-head">
        <b>{slideId} 배경</b>
        <button type="button" onClick={onClose} aria-label="배경 편집 닫기">
          닫기
        </button>
      </div>
      <fieldset className="recap-bd-photos" aria-label="배경 사진">
        {photos.map((src, i) => (
          <button
            key={src}
            type="button"
            aria-pressed={i === current}
            aria-label={`사진 ${i + 1}`}
            onClick={() => onChange({ photo: i })}
          >
            <img src={src} alt="" referrerPolicy="no-referrer" draggable={false} />
          </button>
        ))}
      </fieldset>
      <button
        type="button"
        className="recap-bd-none"
        aria-pressed={value.tint === null}
        onClick={() => onChange({ tint: null })}
      >
        색 없음
      </button>
      {TINT_GROUPS.map((group) => (
        <fieldset key={group.label} className="recap-bd-tints" aria-label={group.label}>
          <span>{group.label}</span>
          {group.tints.map((tint) => (
            <button
              key={tint.id}
              type="button"
              aria-pressed={value.tint === tint.id}
              aria-label={tint.label}
              title={tint.label}
              style={{ background: tint.value }}
              onClick={() => onChange({ tint: tint.id })}
            />
          ))}
        </fieldset>
      ))}
      {SLIDERS.map((s) => (
        <label key={s.key} className="recap-bd-row">
          <span>{s.label}</span>
          <input
            type="range"
            min={s.min}
            max={s.max}
            step={s.step}
            value={value[s.key]}
            onChange={(e) => onChange({ [s.key]: Number(e.target.value) })}
          />
          <output>{value[s.key]}</output>
        </label>
      ))}
      <div className="recap-bd-foot">
        <button type="button" onClick={onReset}>
          이 장 초기화
        </button>
        <button type="button" onClick={copy}>
          값 복사
        </button>
      </div>
    </div>
  );
}

/** 개발용 도구 묶음 — 오른쪽 아래 버튼이나 B 키로 편집기를 연다. 고친 값은 `onOverridesChange` 로 화면에 알린다. */
export function RecapBackdropDevTools({
  slideId,
  base,
  photos,
  autoPhoto,
  onOverridesChange,
  onOpenChange,
}: {
  slideId: string;
  base?: Partial<RecapBackdrop>;
  photos: string[];
  autoPhoto: number;
  onOverridesChange: (overrides: BackdropOverrides) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const { store, set, reset } = useBackdropOverrides();
  const [open, setOpen] = useState(false);

  useEffect(() => onOverridesChange(store), [store, onOverridesChange]);
  useEffect(() => onOpenChange(open), [open, onOpenChange]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'KeyB') setOpen((prev) => !prev);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!open) {
    return (
      <button type="button" className="recap-bd-open" onClick={() => setOpen(true)}>
        배경 편집 (B)
      </button>
    );
  }
  return (
    <RecapBackdropEditor
      slideId={slideId}
      value={{ ...DEFAULT_BACKDROP, ...base, ...store[slideId] }}
      photos={photos}
      autoPhoto={autoPhoto}
      onChange={(patch) => set(slideId, patch)}
      onReset={() => reset(slideId)}
      onClose={() => setOpen(false)}
    />
  );
}
