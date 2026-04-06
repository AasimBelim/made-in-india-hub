export interface UserTableData {
  userId: number;
  userName: string;
  email: string;
  firstName?: string;
  lastName?: string;
  createdAt: string;
}

export interface UserFormData {
  user_name: string;
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  phone_number: string;
}
