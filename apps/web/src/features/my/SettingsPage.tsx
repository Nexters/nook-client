import type { PushPermissionStatus } from '@nook/bridge-contracts';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useHideBottomMenu } from '@/app/bottom-menu-visibility';
import { SlideScreen, useSlideScreen } from '@/app/slide-screen';
import { usePlaceReminder, useUpdatePlaceReminder } from '@/features/archive/api/queries';
import { clearReminderHidden } from '@/features/archive/lib/reminderDismissal';
import {
  usePushPreference,
  useUpdatePushPreference,
} from '@/features/notifications/api/pushPreferences';
import { registerPushToken } from '@/features/notifications/api/pushTokens';
import { nativeBridge } from '@/native-bridge';
import { cn } from '@/shared/lib/utils';
import { useToast } from '@/shared/toast';
import { BackButton, Header } from '@/shared/ui';

const SAVE_FAILED_TOAST = { variant: 'simple', title: '설정을 변경하지 못했어요.' } as const;

/**
 * 마이페이지 > 설정(NOOK-419). 두 설정 모두 계정 기준(서버)이고 서로 독립이다.
 *
 * - 푸시 알림: 게시물 저장 완료 푸시. 앱에선 기기 알림 권한까지 있어야 켜진 것으로 보인다 —
 *   권한이 없으면 켜지 않고 기기 설정으로 안내한다.
 * - 게시물 리마인드 보기: 아카이브의 장소 미연결 배너. 다시 켜면 X 의 24시간 숨김도 푼다.
 */
export function SettingsPage() {
  useHideBottomMenu();
  const navigate = useNavigate();
  const { slidIn, slideOut } = useSlideScreen({
    close: useCallback(() => navigate(-1), [navigate]),
  });
  const { showToast } = useToast();

  const reminder = usePlaceReminder();
  const updateReminder = useUpdatePlaceReminder();
  const push = usePushPreference();
  const updatePush = useUpdatePushPreference();

  // 앱(네이티브)에서만 의미가 있다 — 웹은 푸시를 받을 수 없어 서버 값만 보여준다.
  const [permission, setPermission] = useState<PushPermissionStatus | null>(null);
  useEffect(() => {
    if (!nativeBridge.isNative) return;
    let cancelled = false;
    void nativeBridge.requestPushStatus().then((result) => {
      if (!cancelled) setPermission(result.status);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const pushOn =
    Boolean(push.data?.postProcessingEnabled) &&
    (!nativeBridge.isNative || permission === 'granted');

  const togglePush = async (next: boolean) => {
    if (next && nativeBridge.isNative) {
      let status = (await nativeBridge.requestPushStatus()).status;
      if (status === 'undetermined') {
        const result = await nativeBridge.requestPushPermission();
        status = result.status;
        if (result.token) void registerPushToken(result.token).catch(() => undefined);
      }
      setPermission(status);
      if (status !== 'granted') {
        // ponytail: 기기 설정 화면으로 바로 보내는 브리지가 없어 안내만 한다 — 생기면 여기서 연다.
        showToast({ variant: 'simple', title: '기기 설정에서 nook 알림을 허용해주세요.' });
        return;
      }
    }
    updatePush.mutate(next, { onError: () => showToast(SAVE_FAILED_TOAST) });
  };

  const toggleReminder = (next: boolean) => {
    if (next) clearReminderHidden();
    updateReminder.mutate(next, { onError: () => showToast(SAVE_FAILED_TOAST) });
  };

  return (
    <SlideScreen slidIn={slidIn} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <Header title="설정" left={<BackButton onClick={slideOut} />} />
      <main className="min-h-0 flex-1 overflow-y-auto bg-gray-0 px-4">
        <SettingRow
          id="push"
          title="푸시 알림"
          description="저장이 완료되면 알림을 보내드려요."
          checked={pushOn}
          disabled={push.isPending || push.isError || updatePush.isPending}
          onChange={(next) => void togglePush(next)}
        />
        <SettingRow
          id="reminder"
          title="게시물 리마인드 보기"
          description="장소가 없는 게시물을 모아 알려드려요."
          checked={reminder.data?.enabled ?? false}
          disabled={reminder.isPending || reminder.isError || updateReminder.isPending}
          onChange={toggleReminder}
        />
      </main>
    </SlideScreen>
  );
}

function SettingRow({
  id,
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-gray-10 px-2 py-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p id={`${id}-label`} className="text-b1 font-semibold text-gray-100">
          {title}
        </p>
        <p id={`${id}-description`} className="text-b2 font-medium text-gray-70">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-description`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-[26px] w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-100 focus-visible:ring-offset-2',
          checked ? 'bg-nook-blue' : 'bg-gray-20',
        )}
      >
        <span
          className={cn(
            'absolute top-[3px] left-[3px] size-5 rounded-full bg-gray-0 transition-transform',
            checked && 'translate-x-[18px]',
          )}
        />
      </button>
    </div>
  );
}
