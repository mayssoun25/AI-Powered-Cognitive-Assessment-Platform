import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';


@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  constructor(private http: HttpClient) { }

  getDashboardStats(): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/admin/dashboard/stats`);
  }

  getUserActivities(page: number = 1, perPage: number = 10): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/admin/users/activity`, {
      params: { page: page.toString(), per_page: perPage.toString() }
    });
  }

  getGameStatistics(timeRange: string = 'month'): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/admin/games/statistics`, {
      params: { time_range: timeRange }
    });
  }

  getUserProgress(timeRange: string = 'month'): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/admin/users/progress`, {
      params: { time_range: timeRange }
    });
  }

  getUserDetails(userId: string): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/admin/users/${userId}/details`);
  }
}