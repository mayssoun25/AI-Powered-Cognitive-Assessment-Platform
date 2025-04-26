export interface User {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    specialization: string;
  }
  
  export interface AuthResponse {
    message: string;
    access_token: string;
    user: User;
  }
  
  export interface ErrorResponse {
    error: string;
  }