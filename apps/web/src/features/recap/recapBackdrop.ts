import type { CSSProperties } from 'react';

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
