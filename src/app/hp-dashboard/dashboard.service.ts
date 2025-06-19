import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';


@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  constructor(private http: HttpClient) { }

  getDashboardStats(): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/health/dashboard/stats`);
  }

  getPatientActivity(page: number = 1, perPage: number = 10, search: string = ''): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/health/patients/activity`, {
      params: {
        page: page.toString(),
        per_page: perPage.toString(),
        search: search
      }
    });
  }

  getGameStatistics(timeRange: string = 'month'): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/health/games/statistics`, {
      params: { time_range: timeRange }
    });
  }

  getPatientProgress(timeRange: string = 'month', category: string = '', patientId: string = ''): Observable<any> {
    let params: any = { time_range: timeRange };
    if (category) params.category = category;
    if (patientId) params.patient_id = patientId;
    
    return this.http.get(`${environment.apiUrl}/api/health/patients/progress`, { params });
  }
}