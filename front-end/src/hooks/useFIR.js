import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { firApi } from '../api/firApi';

export const useFIRList = (filters) => {
  return useQuery({
    queryKey: ['firs', filters],
    queryFn: () => firApi.getAll(filters),
    retry: false,
    placeholderData: [],
  });
};

export const useFIRById = (id) => {
  return useQuery({
    queryKey: ['fir', id],
    queryFn: () => firApi.getById(id),
    enabled: !!id,
    retry: false,
  });
};

export const useCreateFIR = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => firApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['firs'] });
    },
  });
};

export const useCheckDuplicate = () => {
  return useMutation({
    mutationFn: (data) => firApi.checkDuplicate(data),
  });
};

export const useFileChargesheet = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => firApi.fileChargesheet(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['firs'] });
      queryClient.invalidateQueries({ queryKey: ['fir', variables.id] });
    },
  });
};
