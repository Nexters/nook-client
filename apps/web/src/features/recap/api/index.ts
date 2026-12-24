import { env } from '@/shared/config/env';
import type { MyRecap } from '../recapData';

/**
 * 내 연말 결산. 서버 API(NOOK-477 · NOOK-495)가 없어 개발 환경에서만 예시 값을 준다.
 * null 이면 볼 결산이 없다는 뜻이라 배너와 화면이 모두 열리지 않는다 — 운영은 지금 이 상태다.
 */
export async function fetchMyRecap(): Promise<MyRecap | null> {
  if (!env.enableDevRoutes) return null;
  const { MOCK_RECAP } = await import('../recapFixture');
  return MOCK_RECAP;
}
