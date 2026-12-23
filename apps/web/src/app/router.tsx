import { createBrowserRouter } from 'react-router-dom';
import { ProtectedAppLayout } from '@/app/layouts/ProtectedAppLayout';
import { NativeBackHost } from '@/app/native-back';
import { NativePushHost } from '@/app/native-push';
import { PushTokenSyncHost } from '@/app/push-token-sync';
import { RouteErrorFallback } from '@/app/route-error';
import { RootScrollReset } from '@/app/scroll-reset';
import { AppUpdateGateHost } from '@/features/app-version/AppUpdateGateHost';
import { ArchiveDetailPage } from '@/features/archive/ArchiveDetailPage';
import { ArchiveFormPage } from '@/features/archive/ArchiveFormPage';
import { ArchivePage } from '@/features/archive/ArchivePage';
import { ArchiveSubscribersPage } from '@/features/archive/ArchiveSubscribersPage';
import { LoginPage } from '@/features/auth/LoginPage';
import {
  AuthEntryRedirect,
  AwaitSession,
  RedirectAuthenticated,
  RequireOnboarding,
} from '@/features/auth/session/AuthRouteGuards';
import { DiscoverArchivePage } from '@/features/discover/DiscoverArchivePage';
import { DiscoverArchiveSubscribersPage } from '@/features/discover/DiscoverArchiveSubscribersPage';
import { DiscoverPage } from '@/features/discover/DiscoverPage';
import { DiscoverPostPage } from '@/features/discover/DiscoverPostPage';
import { DiscoverSaversPage } from '@/features/discover/DiscoverSaversPage';
import { MapPage } from '@/features/map/MapPage';
import { PlacePostsPage } from '@/features/map/PlacePostsPage';
import { ContactPage } from '@/features/my/ContactPage';
import { MyPage } from '@/features/my/MyPage';
import { PrivacyPolicyPage } from '@/features/my/policy/PrivacyPolicyPage';
import { TermsPage } from '@/features/my/policy/TermsPage';
import { SaveGuidePage } from '@/features/my/SaveGuidePage';
import { SettingsPage } from '@/features/my/SettingsPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { OnboardingEventSyncHost } from '@/features/onboarding/onboardingEvents';
import { PostDetailPage } from '@/features/post/PostDetailPage';
import { SharedArchivePage } from '@/features/share/SharedArchivePage';
import { SharedArchiveSubscribersPage } from '@/features/share/SharedArchiveSubscribersPage';
import { SharedPostDetailPage } from '@/features/share/SharedPostDetailPage';
import { SharedPostSharePage } from '@/features/share/SharedPostSharePage';
import { env } from '@/shared/config/env';

// 셸 WebView 에서 딥링크/새로고침 시 BrowserRouter 경로 문제가 확인되면
// createHashRouter 로 폴백한다.

// 로컬 개발 환경 또는 VITE_ENABLE_DEV_ROUTES=true 인 배포에서만 등록한다.
// splat(`/dev/ui/*`)이라 UI 페이지의 탭 이동이 같은 페이지를 유지한다.
const devRoutes = env.enableDevRoutes
  ? [
      {
        path: '/dev/ut',
        lazy: async () => {
          const { DevSessionPage } = await import('@/dev/DevSessionPage');
          return { Component: DevSessionPage };
        },
      },
      // 나의 nook 연말 결산. 결산 API 가 생기기 전까지 예시 데이터로만 그려서 dev 에서만 연다.
      {
        path: '/recap',
        lazy: async () => {
          const { RecapPage } = await import('@/features/recap/RecapPage');
          return { Component: RecapPage };
        },
      },
      {
        path: '/dev/ui/*',
        lazy: async () => {
          const { UiComponentsPage } = await import('@/dev/UiComponentsPage');
          return { Component: UiComponentsPage };
        },
      },
    ]
  : [];

export const router = createBrowserRouter([
  {
    path: '/',
    errorElement: <RouteErrorFallback />,
    element: (
      <>
        <RootScrollReset />
        <NativeBackHost />
        <PushTokenSyncHost />
        <OnboardingEventSyncHost />
        <NativePushHost />
        <AppUpdateGateHost />
      </>
    ),
    children: [
      {
        index: true,
        element: <AuthEntryRedirect />,
      },
      {
        path: 'login',
        element: (
          <RedirectAuthenticated>
            <LoginPage />
          </RedirectAuthenticated>
        ),
      },
      // 가입 직후 1회 온보딩. 하단 탭 없이 전체 화면이라 ProtectedAppLayout 밖에 둔다.
      {
        path: 'onboarding',
        element: (
          <RequireOnboarding>
            <OnboardingPage />
          </RequireOnboarding>
        ),
      },
      {
        errorElement: <RouteErrorFallback />,
        element: (
          <AwaitSession>
            <ProtectedAppLayout />
          </AwaitSession>
        ),
        children: [
          {
            path: 'map',
            element: <MapPage />,
          },
          {
            path: 'archive',
            element: <ArchivePage />,
          },
          {
            path: 'archive/:archiveId',
            element: <ArchiveDetailPage />,
          },
          {
            path: 'archive/:archiveId/subscribers',
            element: <ArchiveSubscribersPage />,
          },
          {
            path: 'archive/:archiveId/edit',
            element: <ArchiveFormPage mode="edit" />,
          },
          {
            path: 'post/:postId',
            element: <PostDetailPage />,
          },
          {
            path: 'place/:placeId/posts',
            element: <PlacePostsPage />,
          },
          // Discover(NOOK-411) — 서버 API 전이라 로컬 프로토타입에서만 연다.
          ...(env.localPrototype
            ? [
                { path: 'discover', element: <DiscoverPage /> },
                { path: 'discover/archive/:archiveId', element: <DiscoverArchivePage /> },
                {
                  path: 'discover/archive/:archiveId/subscribers',
                  element: <DiscoverArchiveSubscribersPage />,
                },
                { path: 'discover/post/:postId', element: <DiscoverPostPage /> },
                { path: 'discover/post/:postId/savers', element: <DiscoverSaversPage /> },
              ]
            : []),
          {
            path: 'my/settings',
            element: <SettingsPage />,
          },
          {
            path: 'my',
            element: <MyPage />,
          },
        ],
      },
      // 공유 아카이브 열람 — 링크만 있으면 비로그인도 본다.
      // AwaitSession 은 리다이렉트하지 않고 부트스트래핑 동안만 렌더를 미룬다 —
      // 게스트는 그대로 보되, 네이티브 콜드 스타트에서 세션 복구 전 인증된 것처럼
      // 취급되는 경합만 막는다.
      {
        path: 'shared/:token',
        element: (
          <AwaitSession>
            <SharedArchivePage />
          </AwaitSession>
        ),
      },
      {
        path: 'shared/:token/subscribers',
        element: (
          <AwaitSession>
            <SharedArchiveSubscribersPage />
          </AwaitSession>
        ),
      },
      {
        path: 'shared/:token/post/:postId',
        element: (
          <AwaitSession>
            <SharedPostDetailPage />
          </AwaitSession>
        ),
      },
      {
        path: 'shared-post/:token',
        element: (
          <AwaitSession>
            <SharedPostSharePage />
          </AwaitSession>
        ),
      },
      // 스토어 심사·앱 스토어 등록에 공개 URL 이 필요해 로그인 밖에 둔다.
      {
        path: 'privacy',
        element: <PrivacyPolicyPage />,
      },
      {
        path: 'terms',
        element: <TermsPage />,
      },
      {
        path: 'support',
        element: <ContactPage />,
      },
      {
        path: 'save-guide',
        element: <SaveGuidePage />,
      },
    ],
  },
  ...devRoutes,
]);
