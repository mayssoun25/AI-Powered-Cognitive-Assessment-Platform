import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../../login/auth.service'; 

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private apiUrl = 'http://localhost:5000/api'; 

  constructor(
    private http: HttpClient,
    private authService: AuthService 
  ) { }

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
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
    const params = new HttpParams()
      .set('page', page.toString())
      .set('per_page', perPage.toString())
      .set('search', search);

    return this.http.get(`${this.apiUrl}/api/admin/users`, {
      headers: this.getHeaders(),
      params
    });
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