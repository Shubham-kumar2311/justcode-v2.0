import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/axios';
import { useAuth } from '../context/AuthContext';

export interface UseMyContestRegistrationResult {
  registered: boolean;
  loading: boolean;
}

/**
 * useMyContestRegistration — checks whether the current user is registered
 * for a given contest using the lightweight /my-registration endpoint.
 *
 * Only fetches when a user is logged in.
 */
export function useMyContestRegistration(contestId: string | undefined): UseMyContestRegistrationResult {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['contest-my-registration', contestId],
    queryFn: async () => {
      const res = await api.get(`/contests/${contestId}/my-registration`);
      return res.data as { success: boolean; registered: boolean };
    },
    enabled: !!user && !!contestId,
    staleTime: 30_000, // 30 seconds — registration status is stable
  });

  return {
    registered: data?.registered ?? false,
    loading: isLoading,
  };
}
