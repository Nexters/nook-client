import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AwaitSession } from '@/features/auth/session/AuthRouteGuards';
import { AuthSessionProvider, useAuthSession } from '@/features/auth/session/AuthSessionProvider';

const holder = vi.hoisted(() => ({
  handler: undefined as ((message: { type: string }) => void) | undefined,
  refresher: undefined as (() => Promise<string | null>) | undefined,
  requestSession: vi.fn(),
  cancelQueries: vi.fn().mockResolvedValue(undefined),
  clearQueryCache: vi.fn(),
}));

vi.mock('@/native-bridge', () => ({
  nativeBridge: {
    isNative: true,
    requestSession: holder.requestSession,
    on: (handler: (message: { type: string }) => void) => {
      holder.handler = handler;
      return vi.fn();
    },
  },
}));

vi.mock('@/app/queryClient', () => ({
  queryClient: {
    cancelQueries: holder.cancelQueries,
    clear: holder.clearQueryCache,
  },
}));

vi.mock('@/shared/api/http', () => ({
  apiClient: {
    setAccessTokenProvider: vi.fn(),
    setSessionRefresher: (refresher?: () => Promise<string | null>) => {
      holder.refresher = refresher;
    },
  },
}));

function SessionProbe() {
  const session = useAuthSession();
  return <span>보호 화면: {session.status}</span>;
}

describe('AuthSessionProvider 네이티브 세션 만료', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    holder.handler = undefined;
    holder.refresher = undefined;
    holder.requestSession.mockResolvedValue({
      status: 'authenticated',
      accessToken: 'stored-access-token',
      revision: 1,
    });
  });

  it('refresh 결과가 anonymous이면 Query Cache를 비우고 익명 세션으로 전환한다', async () => {
    render(
      <AuthSessionProvider>
        <MemoryRouter initialEntries={['/map']}>
          <Routes>
            <Route
              path="/map"
              element={
                <AwaitSession>
                  <SessionProbe />
                </AwaitSession>
              }
            />
            <Route path="/login" element={<p>로그인 화면</p>} />
          </Routes>
        </MemoryRouter>
      </AuthSessionProvider>,
    );
    expect(await screen.findByText('보호 화면: authenticated')).toBeInTheDocument();
    await waitFor(() => expect(holder.refresher).toBeDefined());
    holder.requestSession.mockResolvedValueOnce({ status: 'anonymous' });

    let refreshedToken: string | null | undefined;
    await act(async () => {
      refreshedToken = await holder.refresher?.();
    });

    expect(refreshedToken).toBeNull();
    expect(holder.cancelQueries).toHaveBeenCalledOnce();
    expect(holder.clearQueryCache).toHaveBeenCalledOnce();
    // 만료됐다고 로그인 화면으로 쫓아내지 않는다 — 게스트로 내려앉아 보던 화면에 그대로
    // 남고, 계정이 필요한 동작을 다시 시도할 때 로그인 월이 뜬다.
    expect(screen.getByText('보호 화면: anonymous')).toBeInTheDocument();
    expect(screen.queryByText('로그인 화면')).not.toBeInTheDocument();
  });
});

describe('AuthSessionProvider 네이티브 세션 응답 지연', () => {
  let respond: (result: { status: string; accessToken?: string; revision?: number }) => void;

  beforeEach(() => {
    vi.useFakeTimers();
    holder.requestSession.mockReturnValue(
      new Promise((resolve) => {
        respond = resolve;
      }),
    );
    render(
      <AuthSessionProvider>
        <AwaitSession>
          <SessionProbe />
        </AwaitSession>
      </AuthSessionProvider>,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('응답이 없으면 빈 화면에 머물지 않고 게스트로 연다', () => {
    act(() => vi.advanceTimersByTime(4_999));
    expect(screen.queryByText(/보호 화면/)).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('보호 화면: anonymous')).toBeInTheDocument();
  });

  it('늦게 도착한 로그인 정보도 반영한다', async () => {
    act(() => vi.advanceTimersByTime(5_000));
    await act(async () => respond({ status: 'authenticated', accessToken: 'late', revision: 1 }));
    expect(screen.getByText('보호 화면: authenticated')).toBeInTheDocument();
  });

  it('제때 응답하면 제한 시간이 지나도 로그인 상태를 유지한다', async () => {
    await act(async () => respond({ status: 'authenticated', accessToken: 'token', revision: 1 }));
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByText('보호 화면: authenticated')).toBeInTheDocument();
  });
});
