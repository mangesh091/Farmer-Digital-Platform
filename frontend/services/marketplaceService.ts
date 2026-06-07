import api from './api';

export const marketplaceService = {
  getProducts: async () => {
    const response = await api.get('/marketplace');
    return response.data;
  },

  getProduct: async (id: string) => {
    const response = await api.get(`/marketplace/${id}`);
    return response.data;
  },

  createProduct: async (productData: any) => {
    const response = await api.post('/marketplace', productData);
    return response.data;
  },

  updateProduct: async (id: string, productData: any) => {
    const response = await api.put(`/marketplace/${id}`, productData);
    return response.data;
  },

  deleteProduct: async (id: string) => {
    const response = await api.delete(`/marketplace/${id}`);
    return response.data;
  }
};