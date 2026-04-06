import axios from "./axios";
import api from "./axios";

/**
 * Upload image to backend media API
 * Backend will return media object with `id`
 */
export const uploadMediaApi = (formData: FormData) => {
  return api.post("/media", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

export const getMediaById = (id: number) => {
  return axios.get(`/media/${id}`);
};
