import api from "./axios";

export type SignupPayload = {
  user_name: string;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role: string;
  phone_number: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export const signupApi = async (payload: SignupPayload) => {
  // console.log("Signup payload:", payload);
  const { data } = await api.post("/auth/sign-up", payload);
  return data;
};

export const loginApi = async (payload: LoginPayload) => {
  const { data } = await api.post("/auth/sign-in", payload);
  // console.log(data, "Login response data");
  return data;
};

