import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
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
  return this.http.post(
    `${this.apiUrl}/api/users/${userId}/report`,  
    { reason },  
    { headers: this.getHeaders() }
  );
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