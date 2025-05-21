import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  isAuthenticated() {
    throw new Error('Method not implemented.');
  }
  getCurrentUser() {
    throw new Error('Method not implemented.');
  }

  currentUser$(arg0: string, currentUser$: any) {
    throw new Error('Method not implemented.');
  }
  getToken(): string | null {
    return localStorage.getItem('admin_token');
  }
  private apiUrl = `${environment.apiUrl}/api/admin`;

  constructor(private http: HttpClient) { }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('admin_token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  login(credentials: { email: string, password: string }): Observable<any> {
  return this.http.post(`${environment.apiUrl}/api/admin/login`, credentials).pipe(
    tap((response: any) => {
      // Store the admin token upon successful login
      if (response.token) {
        localStorage.setItem('admin_token', response.token);
      }
    }),
    catchError(error => {
      console.error('Login failed:', error);
      return throwError(() => new Error(
        error.error?.message || 'Login failed. Please check your credentials.'
      ));
    })
  );
}


  getProfile(): Observable<any> {
    console.log('Token:', localStorage.getItem('admin_token')); // Add this
  console.log('Headers:', this.getAuthHeaders()); // Add this
    return this.http.get(`${this.apiUrl}/profile`, { 
      headers: this.getAuthHeaders() 
    }).pipe(
    catchError(error => {
      console.error('Full error:', error);
      console.error('Status:', error.status);
      console.error('Error message:', error.message);
      console.error('Error response:', error.error);
      return throwError(() => error);
    })
    );
  }

  updateProfile(profileData: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile`, profileData, { 
      headers: this.getAuthHeaders() 
    }).pipe(
      catchError(error => {
        console.error('Failed to update admin profile:', error);
        throw error;
      })
    );
  }

changePassword(passwordData: { current_password: string, new_password: string }): Observable<any> {
  // Validate on client side first
  if (!passwordData.current_password || !passwordData.new_password) {
    return throwError(() => new Error('Current and new password are required'));
  }

  if (passwordData.new_password.length < 8) {
    return throwError(() => new Error('Password must be at least 8 characters'));
  }

  return this.http.post(`${this.apiUrl}/change-password`, {
    current_password: passwordData.current_password,
    new_password: passwordData.new_password
  }, { 
    headers: this.getAuthHeaders() 
  }).pipe(
    catchError(error => {
      console.error('Failed to change password:', error);
      let errorMsg = 'Failed to change password';
      if (error.status === 400) {
        errorMsg = error.error?.error || 'Invalid request';
      } else if (error.status === 401) {
        errorMsg = 'Current password is incorrect';
      }
      return throwError(() => new Error(errorMsg));
    })
  );
}

  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, {}, { 
      headers: this.getAuthHeaders() 
    }).pipe(
      catchError(error => {
        console.error('Failed to logout:', error);
        throw error;
      })
    );
  }

deleteUser(userId: string): Observable<any> {
  const headers = new HttpHeaders({
    'Authorization': `Bearer ${this.getToken()}`
  });

  return this.http.delete(`${this.apiUrl}/users/${userId}`, { 
    headers: headers,
    withCredentials: true  
  }).pipe(
    catchError(error => {
      console.error('API Error:', error);
      return throwError(() => error);
    })
  );
}
}
