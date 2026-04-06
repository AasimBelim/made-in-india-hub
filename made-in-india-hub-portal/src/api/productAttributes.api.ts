import api from "./axios";
import axios from "./axios";

export const getAllAttributesApi = () => {
  return axios.get("/attributes", 
  //   {
  //   params: { storeId },
  // }
);
};

export const createAttributeApi = (data: any) => {
  return axios.post("/attributes", data);
};

export const updateAttributeApi = (id: number, data: any) => {
  return axios.put(`/attributes/${id}`, data);
};

// export const deleteAttributeApi = (id: number) => {
//   return axios.delete(`/attributes/${id}`);
// };
export const deleteAttributeApi = (
  id: number,
  data?: any
) => {
  return api.delete(`/attributes/${id}`, {
    data,
  });
};

export const createAttributeOptionApi = (
  attributeId: number,
  data: any
) => {
  return api.post(`/attributes/${attributeId}/options`, data);
};

export const deleteAttributeOptionApi = (
  optionId: number,
  data?: any
) => {
  return api.delete(`/attribute-options/${optionId}`, {
    data,
  });
};