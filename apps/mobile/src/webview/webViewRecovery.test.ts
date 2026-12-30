import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({
  NativeModules: {},
  Platform: { OS: 'android', Version: 0 },
}));

import { isRecoveryLoop, RECOVERY_LOOP_WINDOW_MS, resolveRecoveryUrl } from './webViewRecovery';

const WEB_URL = 'https://everynook.co.kr';

describe('resolveRecoveryUrl', () => {
  it('종료 직전에 보던 화면으로 돌아간다', () => {
    expect(resolveRecoveryUrl(`${WEB_URL}/archive/3`, WEB_URL, WEB_URL)).toBe(
      `${WEB_URL}/archive/3`,
    );
  });

  it.each([undefined, '', 'about:blank', 'https://evil.example/archive'])(
    '우리 웹 주소가 아니면 첫 화면으로 간다: %s',
    (url) => {
      expect(resolveRecoveryUrl(url, WEB_URL, WEB_URL)).toBe(WEB_URL);
    },
  );
});

describe('isRecoveryLoop', () => {
  it('처음 종료됐거나 충분히 지난 뒤면 다시 복구한다', () => {
    expect(isRecoveryLoop(null, 1_000)).toBe(false);
    expect(isRecoveryLoop(1_000, 1_000 + RECOVERY_LOOP_WINDOW_MS)).toBe(false);
  });

  it('복구 직후 또 종료되면 반복으로 본다', () => {
    expect(isRecoveryLoop(1_000, 1_000 + RECOVERY_LOOP_WINDOW_MS - 1)).toBe(true);
  });
});
