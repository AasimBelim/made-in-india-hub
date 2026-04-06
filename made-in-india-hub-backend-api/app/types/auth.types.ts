// Authentication related types

export interface SignInInput {
  email: string;
  password: string;
  role: string; // required for role-based login
}


export interface SignUpInput {
  user_name: string;
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  role: string; // required for role assignment
}

export interface JWTPayload {
  userId: number;
  email: string;
  roles?: string[]; // all roles assigned to the user
  firstName?: string | null;
  lastName?: string | null;
  userName: string;
}

export interface AuthResponse {
  status: boolean;
  message: string;
  token?: string;
  userData?: JWTPayload;
}
