export type UserRole = "ADMIN" | "VENDOR" | "CUSTOMER";

export interface User {
  id: string;
  fname: string;
  lname: string;
  email: string;
  username: string;
  phone: string;
  roles: UserRole[];                  // user can have multiple roles
  stores?: Store[];
}
export interface Store {
  id: number;
  storeName: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  activeRole: UserRole | null;
  isAuthenticated: boolean;
}
