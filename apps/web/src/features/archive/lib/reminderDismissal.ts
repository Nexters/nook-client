/**
 * 장소 미연결 배너의 X 닫기 — 누른 시점부터 정확히 24시간 숨긴다(NOOK-419). 설정(계정 기준)과
 * 달리 기기 기준이라 서버가 아니라 이 기기에 저장한다. 저장소를 못 쓰면 이번 화면에서만 숨는다.
 */
const KEY = 'nook.placeReminder.hiddenUntil';
export const REMINDER_HIDE_MS = 24 * 60 * 60 * 1000;

/** 아직 숨김 중이면 true. */
export function isReminderHidden(now = Date.now()): boolean {
  try {
    return Number(localStorage.getItem(KEY)) > now;
  } catch {
    return false;
  }
}

export function hideReminderFor24h(now = Date.now()): void {
  try {
    localStorage.setItem(KEY, String(now + REMINDER_HIDE_MS));
  } catch {
    // 저장 실패 — 화면 상태로만 숨긴다.
  }
}

/** 설정을 다시 켜면 남은 숨김도 푼다. */
export function clearReminderHidden(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 지울 게 없다.
  }
}
