/** 결산 배너 닫기 — 닫은 연도를 기기에 남겨 그해에는 다시 띄우지 않는다. */
const KEY = 'nook.recapBanner.dismissedYear';

export function isRecapBannerDismissed(year: number): boolean {
  try {
    return localStorage.getItem(KEY) === String(year);
  } catch {
    return false;
  }
}

export function dismissRecapBanner(year: number): void {
  try {
    localStorage.setItem(KEY, String(year));
  } catch {
    // 저장 실패 — 화면 상태로만 숨긴다.
  }
}
