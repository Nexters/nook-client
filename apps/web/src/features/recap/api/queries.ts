import { useQuery } from '@tanstack/react-query';
import { useIsAuthenticated } from '@/features/auth/session/AuthSessionProvider';
import { fetchMyRecap } from '.';

export const recapQueryKeys = {
  mine: ['recap', 'mine'] as const,
};

export function useMyRecap() {
  const isAuthenticated = useIsAuthenticated();

  return useQuery({
    queryKey: recapQueryKeys.mine,
    queryFn: fetchMyRecap,
    enabled: isAuthenticated,
  });
}
