import api from "./axios";

/* ---------------- GET ---------------- */
export const getAllCategoriesApi = (params?: {
  page?: number;
  limit?: number;
}) =>
  api.get("/categories", {
    params,
  });


/* ---------------- CREATE ---------------- */
export const createCategoryApi = (payload: {
  name: string;
  description?: string | null;
  parentCategoryId?: number;
}) => {
  return api.post("/categories", payload);
};

/* ---------------- UPDATE ---------------- */
export const updateCategoryApi = (
  id: number,
  payload: {
    name?: string;
    description?: string | null;
    parentCategoryId?: number | null;
  }
) => {
  return api.put(`/categories/${id}`, payload);
};

/* ---------------- DELETE ---------------- */
export const deleteCategoryApi = (id: number) => {
  return api.delete(`/categories/${id}`);
};
