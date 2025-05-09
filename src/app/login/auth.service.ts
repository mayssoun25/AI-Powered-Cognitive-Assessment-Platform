import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, of } from 'rxjs';
import { tap, catchError, switchMap } from 'rxjs/operators';
import { User, AuthResponse, ErrorResponse, UserUpdateResponse } from './auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  resendActivation(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/resend-activation`, { email }).pipe(
      catchError(error => {
        console.error('Resend activation error:', error);
        let errorMsg = 'Failed to send activation email. Please try again later.';
        
        if (error.status === 404) {
          errorMsg = 'Email not found. Please check your email address.';
        } else if (error.status === 400) {
          errorMsg = 'Account is already active. Please login.';
        }
        
        return throwError(() => ({ error: errorMsg }));
      })
    );
  }
  verifyStorage() {
    throw new Error('Method not implemented.');
  }

  public apiUrl = 'http://127.0.0.1:5000/api';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {
    this.loadInitialUser();
  }

  // Initialize user from localStorage
  private loadInitialUser(): void {
    const userJson = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    
    if (userJson && token) {
      try {
        const user: User = JSON.parse(userJson);
        this.currentUserSubject.next(user);
      } catch (e) {
        this.clearAuth();
      }
    }
  }

  // Clear all auth data
  private clearAuth(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    this.currentUserSubject.next(null);
  }

  // Login with email and password
  login(email: string, password: string): Observable<AuthResponse> {
    // Input validation
    if (!email || !password) {
      return throwError(() => ({ 
        error: 'Validation Error',
        details: 'Email and password are required' 
      }));
    }
  
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { 
      email: email.trim().toLowerCase(),
      password 
    }).pipe(
      tap({
        next: (response) => {
          if (!response.access_token || !response.user) {
            throw new Error('Invalid response from server');
          }
          this.storeAuthData(response.access_token, response.user);
        },
        error: (error) => {
          console.error('Login error:', {
            status: error.status,
            error: error.error,
            emailAttempted: email
          });
        }
      }),
      catchError(error => {
        let userMessage = 'Login failed';
        if (error.status === 401) {
          userMessage = error.error?.error || 'Invalid email or password';
        } else if (error.status === 403) {
          userMessage = 'Account is inactive';
        } else if (error.status === 0) {
          userMessage = 'Network error - please check your connection';
        }
        
        return throwError(() => ({
          error: userMessage,
          details: error.error?.details,
          status: error.status
        }));
      })
    );
  }
  
  private storeAuthData(token: string, user: User): void {
    if (!token || !user) {
      console.error('Attempted to store invalid auth data');
      return;
    }
  
    // Store token with expiration
    localStorage.setItem('access_token', token);
    
    // Store user data with type safety
    const userData: User = {
      id: user.id,
      _id: user._id || user.id || '',
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      specialization: user.specialization || 'patient',
      accountStatus: user.accountStatus || 'active',
      phone: '',
      gender: '',
      createdAt: '',
      birthday: ''
    };
    
    localStorage.setItem('user', JSON.stringify(userData));
    this.currentUserSubject.next(userData);
  }



  updateUser(userData: Partial<User>): Observable<UserUpdateResponse> {
    const currentUser = this.currentUserSubject.value;
    if (!currentUser?.id) {
      return throwError(() => ({ error: 'User not authenticated' }));
    }
  
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.getToken()}`
    });
  
    return this.http.put<UserUpdateResponse>(
      `${this.apiUrl}/users/${currentUser.id}`,
      userData,
      { headers }
    ).pipe(
      tap(response => {
        // Update stored user data
        const newToken = 'access_token' in response ? response.access_token : this.getToken();
        if (newToken && response.user) {
          this.storeAuthData(newToken, response.user);
        }
      }),
      catchError(error => {
        return throwError(() => this.handleAuthError(error));
      })
    );
  }
  


  // Get current token
  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

  // Get current user
  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  // Logout
  logout(): Observable<void> {
    return of(undefined).pipe(
      tap(() => {
        this.clearAuth();
        this.router.navigate(['/login']);
      })
    );
  }

  // Check authentication status
  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.currentUserSubject.value;
  }

  // Handle auth errors
  private handleAuthError(error: any): ErrorResponse {
    console.error('Auth error:', error);
    if (error.status === 401) {
      this.clearAuth();
    }
    return {
      error: error.error?.error || 'Authentication failed',
      details: error.error?.details || error.message
    };
  }

  // Force refresh user data
  refreshUserData(): Observable<User> {
    const userId = this.currentUserSubject.value?.id;
    if (!userId || !this.getToken()) {
      return throwError(() => ({ error: 'Not authenticated' }));
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.getToken()}`
    });

    return this.http.get<User>(`${this.apiUrl}/users/${userId}`, { headers }).pipe(
      tap(user => {
        this.storeAuthData(this.getToken() || '', user);
      }),
      catchError(error => {
        this.clearAuth();
        return throwError(() => this.handleAuthError(error));
      })
    );
  }
}