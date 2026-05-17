import axiosClient from './axiosClient';

export const firApi = {
  getAll: async (filters) => {
    const { data } = await axiosClient.get('/fir', { params: filters });
    return data;
  },
  
  getById: async (id) => {
    const { data } = await axiosClient.get(`/fir/${id}`);
    return data;
  },
  
  create: async (firData) => {
    const { data } = await axiosClient.post('/fir', firData);
    return data;
  },
  
  update: async (id, firData) => {
    const { data } = await axiosClient.put(`/fir/${id}`, firData);
    return data;
  },
  
  checkDuplicate: async (data) => {
    const { data: result } = await axiosClient.post('/fir/check-duplicate', data);
    return result;
  },
  
  fileChargesheet: async (id, data) => {
    const { data: result } = await axiosClient.post(`/fir/${id}/chargesheet`, data);
    return result;
  }
};
