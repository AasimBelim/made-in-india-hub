import api from "./axios";

// Dashboard Stats
export const getVendorDashboardStats = async () => {
  return api.get("/vendor/dashboard");
};

// Products
export const getVendorProducts = async (params?: any) => {
  return api.get("/vendor/products", { params });
};

export const createVendorProduct = async (data: any) => {
  return api.post("/vendor/products", data);
};

export const updateVendorProduct = async (id: number, data: any) => {
  return api.put(`/vendor/products/${id}`, data);
};

export const deleteVendorProduct = async (id: number) => {
  return api.delete(`/vendor/products/${id}`);
};

// Store
export const getVendorStore = async () => {
  return api.get("/vendor/store");
};

export const updateVendorStore = async (data: any) => {
  return api.put("/vendor/store", data);
};

// Orders
export const getVendorOrders = async (params?: any) => {
  return api.get("/vendor/orders", { params });
};

export const updateVendorOrderStatus = async (orderId: number, status: string) => {
  return api.put(`/vendor/orders/${orderId}/status`, { status });
};

// Categories (vendor's store categories)
export const getVendorCategories = async () => {
  return api.get("/vendor/categories");
};

// Settings
export const updateVendorProfile = async (data: any) => {
  return api.put("/vendor/profile", data);
};

export const updateVendorPassword = async (data: any) => {
  return api.put("/vendor/password", data);
};

export const getMyStoresApi = async () => {
  return api.get("/vendor/store");
};