import axios from "./axios";
import api from "./axios";

export const fetchUsersApi = (
  params: {
    page?: number;
    limit?: number;
    email?: string;
    role?: string;
    status?: string;
  },
  signal?: AbortSignal
) => {
  return api.get("/users", {
    params,
    signal, // ✅ Axios supports AbortController natively
  });
};

export const getUserByIdApi = (id: number) => {
  return axios.get(`/users/${id}`);
};

export const addUserApi = (payload: any) =>
  api.post("/users", payload);

export const updateUserApi = (id: number, payload: any) =>
  api.put(`/users/${id}`, payload);

export const deleteUserApi = (id: number) =>
  api.delete(`/users/${id}`);
