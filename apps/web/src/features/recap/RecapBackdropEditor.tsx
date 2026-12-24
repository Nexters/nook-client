import { type CSSProperties, useCallback, useEffect, useState } from 'react';

/** 장 하나의 배경 값. 결산 사진 한 장을 크게 흐려 깔고, 그 위를 어둡게 눌러 흰 글자가 읽히게 한다. */
export interface RecapBackdrop {
  /** 깔 사진 번호(결산 사진 목록 안). null 이면 장 순서대로 돌아가며 고른다. */
  photo: number | null;
  /** 흐림(px) */
  blur: number;
  /** 밝기(1 = 원본) */
  brightness: number;
  /** 채도(1 = 원본) */
  saturate: number;
  /** 확대(1 = 화면 크기) */
  zoom: number;
  /** 위·아래 어둡게 누르는 세기(0 = 없음, 1 = 기본) */
  shade: number;
  /** 사진 위에 덮는 색(TINT_GROUPS 의 id). null 이면 사진 색 그대로. */
  tint: string | null;
  /** 시스템 색의 불투명도(0 = 안 보임, 1 = 색으로 다 덮음) */
  tintAmount: number;
}

/** 배경에 덮을 수 있는 색. 바탕(캔버스·그레이·미색)과 nook 시스템 색 두 묶음. */
export const TINT_GROUPS = [
  {
    label: '바탕',
    tints: [
      { id: 'gray-0', label: '흰색 gray-0', value: 'var(--color-gray-0)' },
      { id: 'gray-10', label: '앱 캔버스 gray-10', value: 'var(--color-gray-10)' },
      { id: 'gray-20', label: 'gray-20', value: 'var(--color-gray-20)' },
      { id: 'gray-30', label: 'gray-30', value: 'var(--color-gray-30)' },
      { id: 'gray-50', label: 'gray-50', value: 'var(--color-gray-50)' },
      { id: 'gray-70', label: 'gray-70', value: 'var(--color-gray-70)' },
      { id: 'gray-90', label: 'gray-90', value: 'var(--color-gray-90)' },
      { id: 'gray-100', label: 'gray-100', value: 'var(--color-gray-100)' },
      { id: 'ivory', label: '미색 #fffaf1', value: '#fffaf1' },
      { id: 'cream', label: '미색 진하게 #fff4df', value: '#fff4df' },
      { id: 'mist', label: '푸른 그레이 #eff2f6', value: '#eff2f6' },
    ],
  },
  {
    label: '시스템 색',
    tints: [
      { id: 'cement', label: 'cement', value: 'var(--color-cement)' },
      { id: 'nook-blue', label: 'nook-blue', value: 'var(--color-nook-blue)' },
      { id: 'blue', label: 'blue', value: 'var(--color-blue)' },
      { id: 'sky', label: 'sky', value: 'var(--color-sky)' },
      { id: 'green', label: 'green', value: 'var(--color-green)' },
      { id: 'yellow', label: 'yellow', value: 'var(--color-yellow)' },
      { id: 'red', label: 'red', value: 'var(--color-red)' },
      { id: 'pink', label: 'pink', value: 'var(--color-pink)' },
      { id: 'purple', label: 'purple', value: 'var(--color-purple)' },
    ],
  },
] as const;
const TINT_VALUE: Record<string, string> = Object.fromEntries(
  TINT_GROUPS.flatMap((g) => g.tints.map((tint) => [tint.id, tint.value])),
);

export const DEFAULT_BACKDROP: RecapBackdrop = {
  photo: null,
  blur: 60,
  brightness: 0.95,
  saturate: 0.6,
  zoom: 1,
  shade: 0.5,
  tint: null,
  tintAmount: 0.35,
};

const STORE_KEY = 'nook.recap.backdrops';

type Store = Record<number, Partial<RecapBackdrop>>;

function readStore(): Store {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
}

/** 장마다 저장해 둔 배경 값. 로컬에서 편집기로 고친 값은 이 브라우저(localStorage)에만 남는다. */
export function useRecapBackdrops() {
  const [store, setStore] = useState<Store>(readStore);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {
      // 저장소를 못 쓰면 이번 화면에서만 유지한다.
    }
  }, [store]);
  const get = useCallback(
    (index: number, base?: Partial<RecapBackdrop>): RecapBackdrop => ({
      ...DEFAULT_BACKDROP,
      ...base,
      ...store[index],
    }),
    [store],
  );
  const set = useCallback(
    (index: number, patch: Partial<RecapBackdrop>) =>
      setStore((prev) => ({ ...prev, [index]: { ...prev[index], ...patch } })),
    [],
  );
  const reset = useCallback(
    (index: number) =>
      setStore((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      }),
    [],
  );
  return { get, set, reset, store };
}

/** 배경 값을 .recap 에 거는 CSS 변수로 바꾼다. */
export function backdropVars(b: RecapBackdrop): CSSProperties {
  return {
    '--bd-blur': `${b.blur}px`,
    '--bd-bright': String(b.brightness),
    '--bd-sat': String(b.saturate),
    '--bd-zoom': String(b.zoom),
    '--bd-shade': String(b.shade),
    '--bd-tint': (b.tint && TINT_VALUE[b.tint]) || 'transparent',
    '--bd-tint-amount': String(b.tint ? b.tintAmount : 0),
  } as CSSProperties;
}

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

/**
 * 로컬 전용 배경 편집기. 지금 보고 있는 장의 배경(사진 · 흐림 · 밝기 · 채도 · 확대 · 어둡게)을 슬라이더로 고친다.
 * 열려 있는 동안 스토리는 멈추고, 화면 탭(이전·다음 장)도 편집기 위에서는 먹지 않는다.
 */
export function RecapBackdropEditor({
  index,
  value,
  photos,
  autoPhoto,
  onChange,
  onReset,
  onClose,
}: {
  index: number;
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
    void navigator.clipboard?.writeText(JSON.stringify({ index, ...value }));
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
        <b>{index + 1}장 배경</b>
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
