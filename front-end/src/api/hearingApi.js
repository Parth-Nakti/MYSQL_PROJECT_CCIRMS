import axiosClient from './axiosClient';

export const hearingApi = {
  getAll: async (filters) => {
    const { data } = await axiosClient.get('/hearing', { params: filters });
    return data;
  },
  
  getByCase: async (caseId) => {
    const { data } = await axiosClient.get(`/hearing/case/${caseId}`);
    return data;
  },
  
  schedule: async (hearingData) => {
    const { data } = await axiosClient.post('/hearing', hearingData);
    return data;
  },
  
  update: async (id, hearingData) => {
    const { data } = await axiosClient.put(`/hearing/${id}`, hearingData);
    return data;
  },
  
  recordJudgement: async (caseId, judgementData) => {
    const { data } = await axiosClient.post(`/judgement/case/${caseId}`, judgementData);
    return data;
  }
};
