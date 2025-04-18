// auth.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';  // Both operators
import { throwError } from 'rxjs';  // <-- Add this import


@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:5000/api'; // Adjust to your Flask server URL

  constructor(private http: HttpClient) { }

  getSignupOptions(): Observable<any> {
    return this.http.get(`${this.apiUrl}/signup/options`, {
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      })
    });
  }
  private isAuthenticated = false;

  login(email: string, password: string) {
    return this.http.post<any>('http://localhost:5000/api/login', { email, password })
      .pipe(
        tap(response => {
          this.isAuthenticated = true; // You forgot to set this!
          if (response.token) {
            localStorage.setItem('auth_token', response.token);
          }
        }),
        catchError(error => {
          console.error('Full error response:', {
            status: error.status,
            message: error.message,
            error: error.error  // This often contains server error details
          });
          return throwError(() => new Error(
            error.error?.message || 
            error.error?.error || 
            'Login failed. Please try again.'
          ));
        })
      );
  }
  
  isLoggedIn(): boolean {
    return this.isAuthenticated || !!localStorage.getItem('auth_token');
  }
  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, {});
  }
  
  signup(userData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/signup`, userData);
  }


}