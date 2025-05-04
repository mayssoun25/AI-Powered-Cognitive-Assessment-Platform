import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap, of, BehaviorSubject } from 'rxjs';
import { User, AuthResponse, ErrorResponse, UserUpdateResponse } from './auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  getUser() {
    throw new Error('Method not implemented.');
  }
  public apiUrl = 'http://127.0.0.1:5000/api'; // Base URL
  private redirectUrl: string = '/';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {
    this.loadCurrentUser();
  }

  private loadCurrentUser(): void {
    const user = localStorage.getItem('user');
    if (user) {
      this.currentUserSubject.next(JSON.parse(user));
    }
  }

  login(email: string, password: string): Observable<AuthResponse | ErrorResponse> {
    return this.http.post<AuthResponse | ErrorResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap(response => {
        if ('access_token' in response) {
          localStorage.setItem('access_token', response.access_token);
          localStorage.setItem('user', JSON.stringify(response.user));
          this.currentUserSubject.next(response.user);
          console.log('Login successful - stored data:', { 
            token: response.access_token,
            user: response.user 
          });
        }
      })
    );
  }

  updateUser(userId: string, userData: Partial<User>): Observable<UserUpdateResponse | ErrorResponse> {
    const headers = new HttpHeaders(this.getAuthHeaders());
    
    return this.http.put<UserUpdateResponse | ErrorResponse>(
      `${this.apiUrl}/users/${userId}`, 
      userData,
      { headers }
    ).pipe(
      tap(response => {
        if ('user' in response) {
          this.setCurrentUser(response.user); // Use the new method
        }
      })
    );
  }

  private updateCurrentUser(user: User): void {
    localStorage.setItem('user', JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  private getAuthHeaders() {
    const token = this.getToken();
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  getApiUrl(): string {
    return this.apiUrl;
  }

  redirectBasedOnUserType(): void {
    const user = this.currentUserSubject.value;
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }

    const isPatient = user.specialization?.toLowerCase() === 'patient';
    const redirectPath = isPatient ? '/profile-settings2' : '/professional-profile';
    this.router.navigate([redirectPath]);
  }

  isPatientUser(): boolean {
    const user = this.currentUserSubject.value;
    return user?.specialization?.toLowerCase() === 'patient';
  }

  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

  getCurrentUser(): User | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  setCurrentUser(user: User): void {
    localStorage.setItem('user', JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  logout(): Observable<any> {
    console.log('Logging out - clearing storage');
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    this.currentUserSubject.next(null);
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
      user: this.getCurrentUser()
    });
  }

  
}