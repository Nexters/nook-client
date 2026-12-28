/** 결산 배너 닫기 — 이번 앱 실행 동안만 숨기고, 앱을 다시 켜면 다시 보인다(NOOK-480). */
const KEY = 'nook.recap-banner.dismissed';

export function isRecapBannerDismissed(year: number): boolean {
  try {
    return sessionStorage.getItem(KEY) === String(year);
  } catch {
    return false;
  }
}

export function dismissRecapBanner(year: number): void {
  try {
    sessionStorage.setItem(KEY, String(year));
  } catch {
    // 저장 실패 — 화면 상태로만 숨긴다.
  }
}
