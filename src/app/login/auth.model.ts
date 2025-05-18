export interface User {
  _id: string;
  id?: string; // Make optional
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialization: string | string[];
  gender: string;
  accountStatus?: string; // Make optional
  createdAt: string;
  birthday: string;
}

export interface RefreshTokenResponse {
  access_token: string;
  expires_in?: number;
  token_type?: string;
}

export interface Professional extends User {
  specialization: string | string[];
  biography?: string;
  clinicName?: string;
  clinicAddress?: string;
  experiences?: Experience[];
  is_professional?: boolean;
}

export interface Experience {
  hospitalName: string;
  from: string;
  to: string;
  designation: string;
}

export interface AuthResponse {
refresh_token: string;
  message: string;
  access_token: string;
  user: User | Professional;
  redirect_to?: string;
  is_professional?: boolean;
  admin?: Admin;
}

export interface ErrorResponse {
  status: number;
  error: string;
  details?: string;
  missing?: string[];
}

export interface UserUpdateResponse {
  access_token: string | null;
  message: string;
  user: User;
}

export interface ProfessionalUpdateResponse extends UserUpdateResponse {
  user: Professional;
}

export interface ProfessionalAuthResponse extends AuthResponse {
  user: Professional;
}

export interface Admin {
  _id: string;
  email: string;
  name: string;
}