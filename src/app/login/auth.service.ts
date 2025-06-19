import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, of } from 'rxjs';
import { tap, catchError, switchMap, finalize, map } from 'rxjs/operators';
import { User, AuthResponse, ErrorResponse, UserUpdateResponse, Professional, ProfessionalUpdateResponse, RefreshTokenResponse } from './auth.model';
import {jwtDecode} from 'jwt-decode';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
isTokenExpired(token: string): boolean {
  try {
    const decoded: any = jwtDecode(token);
    return decoded.exp < Date.now() / 1000;
  } catch {
    return true;
  }
}

getCurrentUserId(): string | null {
  const user = this.currentUserSubject.value;
  return user?.id || user?._id || null;
}
  public apiUrl = 'http://127.0.0.1:5000/api';
  private currentUserSubject = new BehaviorSubject<User | Professional | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  private isRefreshing = false;
  private refreshTokenQueue: Observable<RefreshTokenResponse> | null = null;
  
  constructor(private http: HttpClient, private router: Router) {
    this.loadInitialUser();
  }

  private handleUnauthorized(): Observable<boolean> {
  if (this.isRefreshing) {
    return of(false); 
  }
  
  this.isRefreshing = true;
  return this.refreshToken().pipe(
    map(() => true),
    finalize(() => this.isRefreshing = false),
    catchError(() => {
      this.logout(); 
      return of(false);
    })
  );
}


getAuthHeaders(): HttpHeaders {
  const token = this.getToken();
  if (!token) {
    throw new Error('No authentication token available');
  }
  return new HttpHeaders({
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  });
}

  isPatient(): boolean {
    return !this.isProfessional();
  }

    getUserType(): 'patient' | 'professional' {
    return this.isProfessional() ? 'professional' : 'patient';
  }

 isHealthProfessional(): boolean {
    const user = this.getCurrentUser();
    if (!user) return false;

    if ((user as Professional).is_professional === true) {
      return true;
    }

    const allowedRoles = [
      'health professional',
      'psychiatrist',
      'psychologist', 
      'therapist'
    ];

    const specialization = Array.isArray(user.specialization)
      ? user.specialization.join(', ').toLowerCase()
      : (user.specialization || '').toLowerCase();

    return allowedRoles.some(role => specialization.includes(role));
  }

   isProfessional(): boolean {
    const user = this.getCurrentUser();
    return !!(user && (user as Professional).is_professional === true);
  }

getUserRole(): string {
  const user = this.getCurrentUser();
  if (!user) return '';
  return this.normalizeSpecialization(user.specialization);
}


private loadInitialUser(): void {
    const userJson = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    
    if (userJson && token) {
      try {
        const user: User | Professional = JSON.parse(userJson);
        this.currentUserSubject.next(user);
      } catch (e) {
        console.error('Failed to parse user data:', e);
        this.clearAuth();
      }
    }
  }

  public clearAuth(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    localStorage.removeItem('refresh_token');
    this.currentUserSubject.next(null);
  }

 login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { 
      email: email.trim().toLowerCase(),
      password 
    }).pipe(
      tap({
        next: (response) => {
          if (!response.access_token || !response.user) {
            throw new Error('Invalid server response');
          }

          if (this.isProfessionalResponse(response)) {
            this.storeProfessional(response);
          } else {
            this.storeUser(response);
          }
        },
        error: (error) => {
          const message = error.status === 401 
            ? 'Invalid email or password' 
            : 'Login failed. Please try again.';
          throw new Error(message);
        }
      })
    );
  }

   private looksLikeProfessional(user: any): boolean {
    const spec = user.specialization?.toString().toLowerCase();
    const professionalRoles = [
      'health professional',
      'psychiatrist',
      'psychologist',
      'therapist'
    ];
    return professionalRoles.some(role => spec?.includes(role));
  }

  private prepareUserData(user: User | Professional): User | Professional {
    const specialization = this.isProfessionalUser(user)
      ? this.normalizeSpecialization((user as Professional).specialization)
      : user.specialization || 'Patient';

    return {
      ...user,
      id: user.id || user._id || '',
      _id: user._id || user.id || '',
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      specialization,
      accountStatus: user.accountStatus || 'active',
      phone: user.phone || '',
      gender: user.gender || '',
      createdAt: user.createdAt || '',
      birthday: user.birthday || '',
      ...(this.isProfessionalUser(user) && { 
        biography: (user as Professional).biography,
        clinicName: (user as Professional).clinicName,
        clinicAddress: (user as Professional).clinicAddress,
        experiences: (user as Professional).experiences,
        is_professional: true
      })
    };
  }
  
  private normalizeSpecialization(specialization: string | string[]): string {
    if (Array.isArray(specialization)) {
      return specialization.join(', ');
    }
    return specialization;
  }

  private isProfessionalUser(user: User | Professional): user is Professional {
    return (user as Professional).is_professional === true;
  }

  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

getCurrentUser(): User | Professional | null {
    const userJson = localStorage.getItem('user');
    if (userJson && !this.currentUserSubject.value) {
      try {
        const user = JSON.parse(userJson);
        this.currentUserSubject.next(user);
        return user;
      } catch (e) {
        console.error('Failed to parse user data:', e);
        return null;
      }
    }
    return this.currentUserSubject.value;
  }


  logout(): Observable<void> {
    return of(undefined).pipe(
      tap(() => {
        this.clearAuth();
        this.router.navigate(['/login']);
      })
    );
  }

  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.currentUserSubject.value;
  }

  updateUser(userData: any): Observable<UserUpdateResponse> {
    if (!userData || typeof userData !== 'object') {
      return throwError(() => this.createError('Validation Error', 'Invalid user data'));
    }

    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.http.put<UserUpdateResponse>(`${this.apiUrl}/users/update`, userData, { headers }).pipe(
      catchError(error => throwError(() => this.handleAuthError(error)))
    );
  }

  getProfessional(userId?: string): Observable<Professional> {
    const id = userId || this.currentUserSubject.value?._id;
    if (!id) {
      return throwError(() => this.createError('Professional Error', 'Professional ID not available'));
    }

    return this.fetchProfessional(id).pipe(
      catchError(error => {
        if (error.status === 401 && !this.isRefreshing) {
          return this.handleUnauthorizedError(id);
        }
        return throwError(() => error);
      })
    );
  }

  

  private fetchProfessional(id: string): Observable<Professional> {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.getToken()}`
    });

    return this.http.get<Professional>(`${this.apiUrl}/professionals/${id}`, { headers }).pipe(
      tap(professional => {
        professional.specialization = this.processSpecialization(professional.specialization);
      }),
      catchError(error => {
        this.logError('Failed to fetch professional data', error);
        return throwError(() => this.handleAuthError(error));
      })
    );
  }

  private processSpecialization(specialization: string | string[]): string[] {
    if (typeof specialization === 'string') {
      return specialization.split(',').map(s => s.trim());
    }
    return Array.isArray(specialization) ? specialization : [];
  }

  private handleUnauthorizedError(id: string): Observable<Professional> {
    this.isRefreshing = true;
    return this.refreshToken().pipe(
      switchMap(() => this.fetchProfessional(id)),
      finalize(() => this.isRefreshing = false)
    );
  }

refreshToken(): Observable<RefreshTokenResponse> {
  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) {
    this.clearAuth();
    return throwError(() => ({ error: 'No refresh token available' }));
  }

  return this.http.post<RefreshTokenResponse>(
    `${this.apiUrl}/auth/refresh`,
    { refresh_token: refreshToken }
  ).pipe(
    tap(response => {
      if (response.access_token) {
        localStorage.setItem('access_token', response.access_token);
        console.log('Token refreshed successfully');
      }
    }),
    catchError(error => {
      this.clearAuth();
      console.error('Token refresh failed:', error);
      return throwError(() => error);
    })
  );
}

verifyToken(): Observable<boolean> {
  const token = this.getToken();
  if (!token || this.isTokenExpired(token)) {
    return of(false);
  }

  return this.http.get(`${this.apiUrl}/verify-token`).pipe(
    map(() => true),
    catchError(() => of(false))
  );
}
  updateProfessional(professionalData: Partial<Professional>): Observable<ProfessionalUpdateResponse> {
    if (!professionalData || typeof professionalData !== 'object') {
      return throwError(() => this.createError('Validation Error', 'Invalid professional data'));
    }

    const currentUser = this.currentUserSubject.value;
    if (!currentUser?._id) {
      return throwError(() => this.createError('Authentication Error', 'Professional not authenticated'));
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.getToken()}`
    });

    const processedData = this.prepareProfessionalData(professionalData);

    return this.http.put<ProfessionalUpdateResponse>(
      `${this.apiUrl}/professionals/${currentUser._id}`,
      processedData,
      { headers }
    ).pipe(
      tap(response => {
        const newToken = response.access_token || this.getToken();
        if (newToken && response.user) {
          const userWithSpecialization = {
            ...response.user,
            specialization: this.processSpecialization(response.user.specialization)
          };
          this.storeAuthData(newToken, userWithSpecialization);
        }
      }),
      catchError(error => throwError(() => this.handleAuthError(error)))
    );
  }

    private storeUser(response: AuthResponse): void {
    const user: User = {
      ...response.user,
      specialization: 'Patient'
    };
    this.storeAuthData(response.access_token, user, response.refresh_token);
  }

 private isProfessionalResponse(response: AuthResponse): boolean {
    return response.is_professional === true || 
           (response.user as Professional).is_professional === true;
  }

  private storeProfessional(response: AuthResponse): void {
    const professional: Professional = {
      ...response.user,
      is_professional: true,
      specialization: this.normalizeSpecialization(response.user.specialization),
      experiences: (response.user as Professional).experiences || []
    };
    this.storeAuthData(response.access_token, professional, response.refresh_token);
  }

  public storeAuthData(token: string, user: User | Professional, refreshToken?: string): void {
  if (!token || !user) {
    console.error('Attempted to store invalid auth data');
    return;
  }

  localStorage.setItem('access_token', token);
  if (refreshToken) {
    localStorage.setItem('refresh_token', refreshToken);
  }
  const userData = this.prepareUserData(user);
  localStorage.setItem('user', JSON.stringify(userData));
  
  this.currentUserSubject.next(userData);
  
  console.log('User data stored and emitted:', userData);
}

  private prepareProfessionalData(data: Partial<Professional>): Partial<Professional> {
    if (data.experiences) {
      return {
        ...data,
        experiences: data.experiences.map(exp => ({
          ...exp,
          from: this.formatDateForBackend(exp.from),
          to: this.formatDateForBackend(exp.to)
        }))
      };
    }
    return data;
  }

  private createError(title: string, message: string): ErrorResponse {
    return { error: title, details: message, status: 400 };
  }

  private logError(context: string, error: any, extraInfo?: any): void {
    console.error(context, {
      status: error.status,
      error: error.error,
      ...extraInfo
    });
  }

  private handleLoginError(error: any): Observable<never> {
    let userMessage = 'Login failed';
    if (error.status === 401) {
      userMessage = error.error?.error || 'Invalid email or password';
    } else if (error.status === 403) {
      userMessage = 'Account is inactive';
    } else if (error.status === 0) {
      userMessage = 'Network error - please check your connection';
    }
    
    return throwError(() => this.createError(userMessage, error.error?.details || error.message));
  }

  private handleAuthError(error: any): ErrorResponse {
    console.error('Auth error:', error);
    if (error.status === 401) {
      this.clearAuth();
    }
    return {
      error: error.error?.error || 'Authentication failed',
      details: error.error?.details || error.message,
      status: error.status
    };
  }

  private formatDateForBackend(dateString: string): string {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid date string: ${dateString}`);
    }
    
    return date.toISOString().split('T')[0];
  }

  verifyStorage() {
    const token = this.getToken();
    const user = this.getCurrentUser();
    if (!token || !user) {
      this.clearAuth();
    }
  }

  refreshUserData(): Observable<User | Professional> {
    const userId = this.currentUserSubject.value?.id;
    if (!userId || !this.getToken()) {
      return throwError(() => ({ error: 'Not authenticated' }));
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.getToken()}`
    });

    const endpoint = this.isProfessional() 
      ? `${this.apiUrl}/professionals/${userId}`
      : `${this.apiUrl}/users/${userId}`;

    return this.http.get<User | Professional>(endpoint, { headers }).pipe(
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



