import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BottomMenuVisibilityProvider } from '@/app/bottom-menu-visibility';
import { ToastProvider } from '@/shared/toast';
import { SettingsPage } from './SettingsPage';

const mocks = vi.hoisted(() => ({
  fetchPlaceReminder: vi.fn(),
  updatePlaceReminder: vi.fn(),
  get1: vi.fn(),
  update: vi.fn(),
  requestPushStatus: vi.fn(),
  requestPushPermission: vi.fn(),
}));

vi.mock('@/features/archive/api', () => ({
  fetchPlaceReminder: mocks.fetchPlaceReminder,
  updatePlaceReminder: mocks.updatePlaceReminder,
}));
vi.mock('@/shared/api/generated/endpoints.generated', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/api/generated/endpoints.generated')>()),
  get1: mocks.get1,
  update: mocks.update,
}));
vi.mock('@/features/auth/session/AuthSessionProvider', () => ({
  useIsAuthenticated: () => true,
}));
vi.mock('@/features/notifications/api/pushTokens', () => ({
  registerPushToken: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('@/native-bridge', () => ({
  nativeBridge: {
    isNative: true,
    platform: 'ios',
    requestPushStatus: mocks.requestPushStatus,
    requestPushPermission: mocks.requestPushPermission,
  },
}));

const ok = <T,>(success: T) => ({ resultType: 'SUCCESS', success });

function renderSettings() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter>
          <BottomMenuVisibilityProvider value={{ hidden: true, setHidden: vi.fn() }}>
            <SettingsPage />
          </BottomMenuVisibilityProvider>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

const pushSwitch = () => screen.getByRole('switch', { name: '푸시 알림' });
const reminderSwitch = () => screen.getByRole('switch', { name: '게시물 리마인드 보기' });

describe('설정(NOOK-419)', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.fetchPlaceReminder
      .mockReset()
      .mockResolvedValue({ enabled: false, showBanner: false, unlinkedPostCount: 3 });
    mocks.updatePlaceReminder.mockReset().mockImplementation(async (enabled: boolean) => ({
      enabled,
      showBanner: enabled,
      unlinkedPostCount: 3,
    }));
    mocks.get1.mockReset().mockResolvedValue(ok({ postProcessingEnabled: false }));
    mocks.update
      .mockReset()
      .mockImplementation(async (body: { postProcessingEnabled: boolean }) => ok(body));
    mocks.requestPushStatus.mockReset().mockResolvedValue({ status: 'granted' });
    mocks.requestPushPermission.mockReset();
  });

  it('리마인드를 다시 켜면 서버 설정을 켜고 X 의 24시간 숨김도 푼다', async () => {
    localStorage.setItem('nook.placeReminder.hiddenUntil', String(Date.now() + 60_000));
    renderSettings();
    await vi.waitFor(() => expect(reminderSwitch()).toBeEnabled());

    fireEvent.click(reminderSwitch());

    await vi.waitFor(() => expect(reminderSwitch()).toHaveAttribute('aria-checked', 'true'));
    await vi.waitFor(() => expect(mocks.updatePlaceReminder.mock.calls[0]?.[0]).toBe(true));
    expect(localStorage.getItem('nook.placeReminder.hiddenUntil')).toBeNull();
  });

  it('리마인드 저장에 실패하면 원래 값으로 되돌리고 알린다', async () => {
    mocks.updatePlaceReminder.mockRejectedValue(new Error('fail'));
    renderSettings();
    await vi.waitFor(() => expect(reminderSwitch()).toBeEnabled());

    fireEvent.click(reminderSwitch());

    expect(await screen.findByText('설정을 변경하지 못했어요.')).toBeInTheDocument();
    expect(reminderSwitch()).toHaveAttribute('aria-checked', 'false');
  });

  it('기기 알림 권한이 거부돼 있으면 푸시를 켜지 않고 기기 설정으로 안내한다', async () => {
    mocks.requestPushStatus.mockResolvedValue({ status: 'denied' });
    renderSettings();
    await vi.waitFor(() => expect(pushSwitch()).toBeEnabled());

    fireEvent.click(pushSwitch());

    expect(await screen.findByText('기기 설정에서 nook 알림을 허용해주세요.')).toBeInTheDocument();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(pushSwitch()).toHaveAttribute('aria-checked', 'false');
  });

  it('권한을 아직 묻지 않았으면 물어보고, 허용하면 푸시를 켠다', async () => {
    mocks.requestPushStatus.mockResolvedValue({ status: 'undetermined' });
    mocks.requestPushPermission.mockResolvedValue({ status: 'granted' });
    renderSettings();
    await vi.waitFor(() => expect(pushSwitch()).toBeEnabled());

    fireEvent.click(pushSwitch());

    await vi.waitFor(() =>
      expect(mocks.update.mock.calls[0]?.[0]).toEqual({ postProcessingEnabled: true }),
    );
    await vi.waitFor(() => expect(pushSwitch()).toHaveAttribute('aria-checked', 'true'));
  });
});
