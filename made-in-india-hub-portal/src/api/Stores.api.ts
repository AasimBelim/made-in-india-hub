
import api from "./axios";
import axios from "./axios";

// Get store users by store ID
export const getStoreUserById = async (storeId: number) =>
  axios.get(`/stores/${storeId}/users`);

// Updated getAllStoresApi to accept pagination params
export const getAllStoresApi = async (params?: { page?: number; limit?: number }) => {
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.append('page', params.page.toString());
  if (params?.limit) queryParams.append('limit', params.limit.toString());

  return axios.get(`/stores?${queryParams.toString()}`);
};


// // Get all stores
// export const getAllStoresApi = async () => axios.get("/stores");

// Get single store
export const getStoreByIdApi = async (id: number) => {
  const role = localStorage.getItem("activeRole")?.toLowerCase() || "vendor";
  return axios.get(`/stores/${id}?currentrole=${role}`);
};

export const createStoreApi = async (payload: FormData) =>
  axios.post("/stores", payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const updateStoreApi = async (
  id: number,
  payload: FormData
) =>
  axios.put(`/stores/${id}`, payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

// Delete store
export const deleteStoreApi = async (id: number) =>
  axios.delete(`/stores/${id}`);

// Store metadata
export const getStoreMetaApi = async (storeId: number) =>
  axios.get(`/stores/${storeId}/meta`);

export const updateStoreMetaApi = async (
  storeId: number,
  payload: { metaKey: string; metaValue: string }
) =>
  axios.post(`/stores/${storeId}/meta`, payload);

// Store users
export const getStoreUsersApi = async (storeId: number) =>
  axios.get(`/stores/${storeId}/users`);

export const addStoreUserApi = async (
  storeId: number,
  payload: { userId: number; role: string }
) =>
  axios.post(`/stores/${storeId}/users`, payload);

export const removeStoreUserApi = async (
  storeId: number,
  userId: number
) =>
  axios.delete(`/stores/${storeId}/users/${userId}`);

// // Owner dropdown
// export const getStoreOwnerDropdownApi = () =>
//   api.get("/stores/owners-dropdown");


export const getStores = () => {
  return api.get("/stores");
};

export const getStoreById = (id: number) => {
  return api.get(`/stores/${id}`);
};