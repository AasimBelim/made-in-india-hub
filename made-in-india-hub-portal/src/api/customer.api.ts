import api from "./axios";

// ============================================
// CUSTOMER PROFILE APIs (Authenticated)
// ============================================

export const getCustomerProfile = async () => {
  return api.get(`/profile`);
};

export const updateCustomerProfile = async (data: {
  email?: string;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
}) => {
  return api.put(`/profile`, data);
};

// ============================================
// PUBLIC CUSTOMER APIs (No Auth Required)
// ============================================

export const getPublicCategories = async () => {
  return api.get(`/customer/categories`);
};

export const getAllCategoriesPublicApi = async () => {
  const response = await api.get(`/customer/categories`);
  return response.data;
};

export const getPublicProducts = async (params?: {
  categoryId?: number;
  page?: number;
  limit?: number;
}) => {
  return api.get(`/customer/products`, { params });
};

export const getProductsPublicApi = async (params?: {
  categoryId?: number;
  page?: number;
  limit?: number;
}) => {
  const response = await api.get(`/customer/products`, { params });
  return response.data;
};

export const getProductDetailByIdApi = async (productId: number) => {
  const response = await api.get(`/customer/products/${productId}`);
  return response.data;
};

// ============================================
// PRODUCT INQUIRY APIs
// ============================================

export const createProductInquiryApi = async (data: {
  productId: number;
  storeId: number;
  userId?: number | null;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  message: string;
}) => {
  const response = await api.post(`/product-inquiries`, data);
  return response.data;
};

export const getProductInquiriesApi = async (params: {
  productId: number;
  storeId?: number;
  status?: "pending" | "answered" | "closed";
}) => {
  const response = await api.get(`/product-inquiries`, { params });
  return response.data;
};

// ============================================
// PRODUCT VIEW TRACKING APIs
// ============================================

export const recordProductViewApi = async (data: {
  productId: number;
  storeId: number;
  userId?: number | null;
  ipAddress: string;
}) => {
  const response = await api.post(`/product-views`, data);
  return response.data;
};