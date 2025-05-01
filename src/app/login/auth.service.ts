import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap ,of } from 'rxjs';
import { User,AuthResponse, ErrorResponse  } from './auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://127.0.0.1:5000/api/login';

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<AuthResponse | ErrorResponse> {
    return this.http.post<AuthResponse | ErrorResponse>(this.apiUrl, { email, password }).pipe(
      tap(response => {
        if ('access_token' in response) {
          localStorage.setItem('access_token', response.access_token);
          localStorage.setItem('user', JSON.stringify(response.user));
        }
      })
    );
  }

  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

  getUser(): User | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  logout(): Observable<any> {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    return of({}); // Return an empty Observable

  }
  isAuthenticated(): boolean {
    // Implement your actual authentication check logic
    return !!localStorage.getItem('auth_token');
  }

  // Add this to your auth service
private redirectUrl: string = '/';

setRedirectUrl(url: string): void {
  this.redirectUrl = url;
}

getRedirectUrl(): string {
  return this.redirectUrl;
}
  
 
}