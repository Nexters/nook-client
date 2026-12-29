import { expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/http';
import { fetchMyRecap } from '.';

it('결산 요청에는 모두 로그인 토큰을 싣는다', async () => {
  const request = vi.spyOn(apiClient, 'request').mockRejectedValue(new Error('stop'));
  await expect(fetchMyRecap()).rejects.toThrow('stop');
  const sent = request.mock.calls.map(([path, init]) => [path.split('/').at(-1), init?.auth]);
  expect(sent).toEqual([
    ['me', 'required'],
    ['global', 'required'],
  ]);
});
