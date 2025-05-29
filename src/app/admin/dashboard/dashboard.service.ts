import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HttpHeaders, HttpParams } from '@angular/common/http';
import { AuthService } from '../../login/auth.service';


@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  constructor(private http: HttpClient 
              , private authService: AuthService
  ) { }
  private getAuthHeaders(): { headers: HttpHeaders } {
    const token = this.authService.getToken();
    return {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      })
    };
  }

   getDashboardStats(): Observable<any> {
    return this.http.get(
      `${environment.apiUrl}/api/admin/dashboard/stats`,
      this.getAuthHeaders()
    );
  }

   getUserActivities(page: number = 1, perPage: number = 10): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('per_page', perPage.toString());

    return this.http.get(
      `${environment.apiUrl}/api/admin/users/activity`,
      { ...this.getAuthHeaders(), params }
    );
  }

  getGameStatistics(timeRange: string = 'month'): Observable<any> {
    const params = new HttpParams()
      .set('time_range', timeRange);

    return this.http.get(
      `${environment.apiUrl}/api/admin/games/statistics`,
      { ...this.getAuthHeaders(), params }
    );
  }

  getUserProgress(timeRange: string = 'month'): Observable<any> {
    const params = new HttpParams()
      .set('time_range', timeRange);

    return this.http.get(
      `${environment.apiUrl}/api/admin/users/progress`,
      { ...this.getAuthHeaders(), params }
    );
  }

  getUserDetails(userId: string): Observable<any> {
    return this.http.get(
      `${environment.apiUrl}/api/admin/users/${userId}/details`,
      this.getAuthHeaders()
    );
  }
}