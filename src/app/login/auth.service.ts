import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, of } from 'rxjs';
import { User, AuthResponse, ErrorResponse } from './auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://127.0.0.1:5000/api/login';
  private redirectUrl: string = '/';
  router: any;

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<AuthResponse | ErrorResponse> {
    return this.http.post<AuthResponse | ErrorResponse>(this.apiUrl, { email, password }).pipe(
      tap(response => {
        if ('access_token' in response) {
          localStorage.setItem('access_token', response.access_token);
          localStorage.setItem('user', JSON.stringify(response.user));
          console.log('Login successful - stored data:', { 
            token: response.access_token,
            user: response.user 
          });
        }
      })
    );
  }
  
    // Add this method to check user type
    redirectBasedOnUserType(): void {
      const user = localStorage.getItem('currentUser') ? JSON.parse(localStorage.getItem('currentUser')!) : null;
      if (!user) {
        this.router.navigate(['/login']);
        return;
      }
  
      const isPatient = user.specialization?.toLowerCase() === 'patient';
      const redirectPath = isPatient ? '/profile-settings2' : '/professional-profile';
      this.router.navigate([redirectPath]);
    }
  
    // Add this method to check current user type
    isPatientUser(): boolean {
      const user = localStorage.getItem('currentUser') ? JSON.parse(localStorage.getItem('currentUser')!) : null;
      return user?.specialization?.toLowerCase() === 'patient';
    }


  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

  getUser(): User | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  logout(): Observable<any> {
    console.log('Logging out - clearing storage');
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    return of({});
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  setRedirectUrl(url: string): void {
    this.redirectUrl = url;
  }

  getRedirectUrl(): string {
    return this.redirectUrl;
  }

  verifyStorage(): void {
    console.log('Storage Verification:', {
      token: this.getToken(),
      user: this.getUser()
    });
  }
}