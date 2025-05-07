
export interface User {
  _id: string;
  id?: string; // Make optional
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialization: string;
  gender: string;
  accountStatus?: string; // Make optional
  createdAt: string;
  birthday: string;
}

export interface AuthResponse {
  message: string;
  access_token: string;
  user: User;
  redirect_to?: string;
  is_professional?: boolean;
}

export interface ErrorResponse {
  error: string;
  details?: string;
  missing?: string[];
}

export interface UserUpdateResponse {
  access_token: string | null;
  message: string;
  user: User;
}