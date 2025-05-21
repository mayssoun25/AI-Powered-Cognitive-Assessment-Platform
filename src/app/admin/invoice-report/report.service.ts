import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams,HttpErrorResponse } from '@angular/common/http';
import { catchError,  throwError } from 'rxjs';
import { AuthService } from '../../login/auth.service'; 
import { from, Observable } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import { AdminService } from '../admin.service'; // Import AdminService
@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private apiUrl = 'http://localhost:5000'; 
  router: any;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private adminService: AdminService  
  ) { }

private getHeaders(): HttpHeaders {
  // Try admin token first, fall back to regular user token
  const token = localStorage.getItem('admin_token') || this.adminService.getToken();
  
  if (!token) {
    console.error('No token available');
    this.authService.logout();
    throw new Error('Authentication required');
  }

  return new HttpHeaders({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  });
}

  reportUser(userId: string, reason: string): Observable<any> {
    const url = `${this.apiUrl}/api/users/${userId}/report`;
    const headers = this.getHeaders();
    const body = { reason };

    console.debug('Sending report request:', { url, userId, reason });

    return this.http.post(url, body, { 
      headers,
      observe: 'response'
    }).pipe(
      tap(response => {
        console.debug('Report successful:', response);
        this.logNotificationStatus(response.body);
      }),
      map(response => ({
        ...response.body,
        notificationStatus: this.getNotificationStatus(response.body)
      })),
      catchError(this.handleReportError.bind(this))
    );
  }
  private logNotificationStatus(response: any): void {
    if (response?.notifications) {
      console.log('Notification status:', {
        email: response.notifications.email ? '✅' : '❌',
        inApp: response.notifications.in_app ? '✅' : '❌'
      });
      if (response.notifications.email_error) {
        console.error('Email error:', response.notifications.email_error);
      }
    }
  }

  private getNotificationStatus(response: any): string {
    if (!response?.notifications) return 'unknown';
    
    const status = [];
    if (response.notifications.email) status.push('email');
    if (response.notifications.in_app) status.push('in_app');
    
    return status.length ? status.join(' + ') : 'none';
  }

  private handleReportError(error: HttpErrorResponse): Observable<never> {
    console.error('Report error:', {
      status: error.status,
      message: error.message,
      url: error.url,
      error: error.error
    });

    let userMessage = 'Failed to submit report';
    if (error.status === 0) {
      userMessage = 'Network error: Could not connect to server';
    } else if (error.status === 400) {
      userMessage = error.error?.error || 'Invalid request';
    } else if (error.status === 403) {
      userMessage = 'You are not authorized to report users';
    } else if (error.status === 500) {
      userMessage = 'Server error: Please try again later';
    }

    return throwError(() => ({
      userMessage,
      serverError: error.error,
      status: error.status
    }));
  }


  getUserReports(page: number = 1, perPage: number = 5): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('per_page', perPage.toString());

    return this.http.get(`${this.apiUrl}/api/reports`, {
      headers: this.getHeaders(),
      params
    });
  }


  getAllReports(page: number = 1, perPage: number = 10): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/admin/reports`, {  
      headers: this.getHeaders(),
      params: new HttpParams()
        .set('page', page.toString())
        .set('per_page', perPage.toString())
    });
  }

  updateReportStatus(reportId: string, status: string): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/api/admin/reports/${reportId}`,
      { status },
      { headers: this.getHeaders() }
    );
  }

getUsers(page: number = 1, perPage: number = 10, search: string = ''): Observable<any> {
  let params = new HttpParams()
    .set('page', page.toString())
    .set('per_page', perPage.toString());

  if (search.trim()) {
    params = params.set('search', search.trim());
  }

  console.log('Making request to /api/admin/users with:');
  console.log('Headers:', this.getHeaders());
  console.log('Params:', params.toString());

  return this.http.get(`${this.apiUrl}/api/admin/users`, {
    headers: this.getHeaders(),
    params: params,
    observe: 'response'  
  }).pipe(
    tap(response => {
      console.log('Response received:', response);
    }),
    map(response => response.body),
    catchError(error => {
      console.error('Error in getUsers:', error);
      if (error.status === 403) {
        console.error('Admin access denied - current user:', this.adminService.currentUser$);
        this.authService.logout();
        return throwError(() => new Error('Admin privileges required'));
      }
      return throwError(() => error);
    })
  );
}

deleteUser(userId: string) {
  const headers = new HttpHeaders({
    'Authorization': `Bearer ${this.adminService.getToken()}`
  });

  return this.http.delete(`${this.apiUrl}/users/${userId}`, { headers })
    .pipe(
      catchError(error => {
        console.error('API Error:', error);
        return throwError(() => error);
      })
    );
}


  getAdminStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/admin/stats`, {
      headers: this.getHeaders()
    });
  }
}