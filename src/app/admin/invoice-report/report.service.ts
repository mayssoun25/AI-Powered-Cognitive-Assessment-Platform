import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { catchError,  throwError } from 'rxjs';
import { AuthService } from '../../login/auth.service'; 
import { from, Observable } from 'rxjs';
import { switchMap } from 'rxjs/operators';
@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private apiUrl = 'http://localhost:5000'; 
  router: any;

  constructor(
    private http: HttpClient,
    private authService: AuthService 
  ) { }

private getHeaders(): HttpHeaders {
  const token = this.authService.getToken();

  console.log('Current token:', token); // Debug token
  if (!token) {
    console.error('No token available - redirecting to login');
    this.authService.logout(); // Force logout if no token
    this.router.navigate(['/login']); // You'll need to inject Router if you want this here
    throw new Error('No authentication token available');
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

  if (search && search.trim().length > 0) {
    params = params.set('search', search.trim());
  }
    console.log('>>> GET /api/admin/users?', params.toString());

  return this.http.get(`${this.apiUrl}/api/admin/users`, {
    headers: this.getHeaders(),
    params: params
  }).pipe(
    catchError(error => {
      if (error.status === 403) {
        this.authService.logout();
        return throwError(() => new Error('Unauthorized - Admin access required'));
      } else if (error.status === 422) {
        return throwError(() => new Error('Validation error - check parameters'));
      } else {
        return throwError(() => new Error('Failed to fetch users'));
      }
    })
  );
}

  deleteUser(userId: string): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/api/admin/users/${userId}`,
      { headers: this.getHeaders() }
    );
  }


  getAdminStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/admin/stats`, {
      headers: this.getHeaders()
    });
  }
}