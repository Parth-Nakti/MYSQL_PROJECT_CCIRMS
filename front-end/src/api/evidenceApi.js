import axiosClient from './axiosClient';

export const evidenceApi = {
  /**
   * GET /chargesheet/evidence-log
   * Returns chargesheet rows joined with FIR + officer data.
   * Accepts optional query params: fir_id, crime_type
   */
  getAll: async (filters) => {
    const { data } = await axiosClient.get('/chargesheet/evidence-log', { params: filters });
    return data;
  },
};
