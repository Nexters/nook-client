import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsAuthenticated } from '@/features/auth/session/AuthSessionProvider';
import {
  get1 as getPushPreferenceEndpoint,
  type PushPreferenceResponse,
  unwrapApiResponse,
  update as updatePushPreferenceEndpoint,
} from '@/shared/api';

/** 게시물 저장 완료 푸시 수신 설정(계정 기준). 장소 연결 리마인드와 독립이다(NOOK-419). */
const pushPreferenceKey = ['me', 'push-preference'] as const;

export function usePushPreference() {
  const isAuthenticated = useIsAuthenticated();

  return useQuery({
    queryKey: pushPreferenceKey,
    queryFn: async () => unwrapApiResponse(await getPushPreferenceEndpoint({ auth: 'required' })),
    enabled: isAuthenticated,
  });
}

/** 토글이 바로 반응하게 낙관적으로 바꾸고, 실패하면 원래 값으로 되돌린다(안내는 호출부). */
export function useUpdatePushPreference() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (postProcessingEnabled: boolean) =>
      unwrapApiResponse(
        await updatePushPreferenceEndpoint({ postProcessingEnabled }, { auth: 'required' }),
      ),
    onMutate: async (postProcessingEnabled) => {
      await queryClient.cancelQueries({ queryKey: pushPreferenceKey });
      const previous = queryClient.getQueryData<PushPreferenceResponse>(pushPreferenceKey);
      queryClient.setQueryData<PushPreferenceResponse>(pushPreferenceKey, {
        postProcessingEnabled,
      });
      return { previous };
    },
    onError: (_error, _enabled, context) => {
      queryClient.setQueryData(pushPreferenceKey, context?.previous);
    },
    onSuccess: (data) => {
      if (data) queryClient.setQueryData(pushPreferenceKey, data);
    },
  });
}
