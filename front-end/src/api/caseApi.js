import axiosClient from './axiosClient';

export const caseApi = {
  getAll: async (filters) => {
    const { data } = await axiosClient.get('/case', { params: filters });
    return data;
  },
  
  getById: async (id) => {
    const { data } = await axiosClient.get(`/case/${id}`);
    return data;
  },
  
  create: async (caseData) => {
    const { data } = await axiosClient.post('/case', caseData);
    return data;
  },
  
  updateStatus: async (id, status) => {
    const { data } = await axiosClient.patch(`/case/${id}/status`, { status });
    return data;
  },
  
  getHeatmapData: async (filters) => {
    const { data } = await axiosClient.get('/case/heatmap', { params: filters });
    return data;
  }
};
