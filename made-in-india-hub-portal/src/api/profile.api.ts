import api from "./axios";

export const fetchProfileApi = async () => {
  const { data } = await api.get("/profile", {
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
    },
    params: { _t: Date.now() }, // bust 304 cache
  });
  return data.userData || data;
};

export const updateProfileApi = async (payload: any) => {
  const { data } = await api.put("/profile", payload);
  return data;
};