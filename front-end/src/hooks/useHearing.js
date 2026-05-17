import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { hearingApi } from '../api/hearingApi';

export const useHearingList = (filters) => {
  return useQuery({
    queryKey: ['hearings', filters],
    queryFn: () => hearingApi.getAll(filters),
  });
};

export const useHearingsByCase = (caseId) => {
  return useQuery({
    queryKey: ['hearings-case', caseId],
    queryFn: () => hearingApi.getByCase(caseId),
    enabled: !!caseId,
  });
};

export const useScheduleHearing = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => hearingApi.schedule(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hearings'] });
    },
  });
};

export const useUpdateHearing = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => hearingApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hearings'] });
    },
  });
};

export const useRecordJudgement = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, data }) => hearingApi.recordJudgement(caseId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['case', variables.caseId] });
    },
  });
};
