import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { caseApi } from '../api/caseApi';

export const useCaseList = (filters) => {
  return useQuery({
    queryKey: ['cases', filters],
    queryFn: () => caseApi.getAll(filters),
    retry: false,
    placeholderData: [],
  });
};

export const useCaseById = (id) => {
  return useQuery({
    queryKey: ['case', id],
    queryFn: () => caseApi.getById(id),
    enabled: !!id,
    retry: false,
  });
};

export const useCreateCase = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => caseApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
  });
};

export const useUpdateCaseStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => caseApi.updateStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      queryClient.invalidateQueries({ queryKey: ['case', variables.id] });
    },
  });
};

export const useHeatmapData = (filters) => {
  return useQuery({
    queryKey: ['heatmap', filters],
    queryFn: () => caseApi.getHeatmapData(filters),
    retry: false,
    placeholderData: [],
  });
};
