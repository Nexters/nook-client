import { isTrustedUrl } from './navigationPolicy';

/** 복구하고 이 시간 안에 또 종료되면 그 화면이 원인일 수 있어 자동 복구를 멈춘다. */
export const RECOVERY_LOOP_WINDOW_MS = 10_000;

export function isRecoveryLoop(lastRecoveredAt: number | null, now: number): boolean {
  return lastRecoveredAt !== null && now - lastRecoveredAt < RECOVERY_LOOP_WINDOW_MS;
}

/** 종료 직전에 보던 화면으로 돌아간다. 우리 웹이 아니거나 주소를 모르면 첫 화면으로 간다. */
export function resolveRecoveryUrl(
  lastUrl: string | undefined,
  webUrl: string,
  webOrigin: string,
): string {
  return lastUrl && isTrustedUrl(lastUrl, webOrigin) ? lastUrl : webUrl;
}
