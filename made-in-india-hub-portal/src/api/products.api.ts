import api from "./axios";
import axios from "./axios"; // your configured axios instance

export const getAllProductsApi = (params?: {
  page?: number;
  storeId?: number | string;
  currentrole?: string;
  limit?: number;
}) => {
  return axios.get("/products", { params });
};

export const createProductApi = (data: FormData) => {
  return axios.post("/products", data);
};

export const updateProductApi = (id: number, data: FormData) => {
  return axios.put(`/products/${id}`, data);
};

export const deleteProductApi = (
  id: number,
  params?: { currentrole?: string }
) => {
  return axios.delete(`/products/${id}`, { params });
};

// Add this function
export const getProductByIdApi = async (productId: number) => {
  const response = await api.get(`/products/${productId}`);
  return response.data;
};