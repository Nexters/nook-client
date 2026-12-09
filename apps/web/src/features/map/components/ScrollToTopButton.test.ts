import { describe, expect, it } from 'vitest';
import { shouldShowScrollToTop } from './ScrollToTopButton';

const el = (scrollTop: number, clientHeight: number, scrollHeight: number) =>
  ({ scrollTop, clientHeight, scrollHeight }) as HTMLElement;

describe('shouldShowScrollToTop', () => {
  it('내려서 바닥에 닿았을 때만 띄운다', () => {
    expect(shouldShowScrollToTop(el(500, 600, 1100))).toBe(true);
    expect(shouldShowScrollToTop(el(495, 600, 1100))).toBe(true);
    expect(shouldShowScrollToTop(el(300, 600, 1100))).toBe(false);
  });

  it('스크롤이 없는 짧은 상세에선 띄우지 않는다', () => {
    expect(shouldShowScrollToTop(el(0, 600, 600))).toBe(false);
  });
});
