import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../login/auth.service';
import { catchError, tap } from 'rxjs/operators';

interface DashboardStatsResponse {
  success: boolean;
  professional: {
    id: string;
    name: string;
    specialization: string;
    profile_image: string;
    member_since: string;
    last_active: string;
  };
  stats: {
    patients: {
      total: number;
      active: number;
      new_this_week: number;
      new_this_month: number;
    };
    games: {
      total: number;
      today: number;
      week: number;
      month: number;
      average_score: number;
    };
    tests: {
      total: number;
      today: number;
      week: number;
      month: number;
      average_score: number;
    };
    engagement: {
      active_patients_percentage: number;
      games_per_patient: number;
      tests_per_patient: number;
    };
  };
  categories: Array<{
    category: string;
    average_score: number;
    total_played: number;
    unique_users: number;
  }>;
  recent_activities: Array<{
    user: {
      name: string;
      profile_image: string;
    };
    game: string;
    category: string;
    score: number;
    timestamp: string;
    date: string;
    time: string;
  }>;
  patients: Array<{
    id: string;
    name: string;
    profile_image: string;
    status: string;
    last_active: string;
    since: string;
    is_active: boolean;
  }>;
  tips: Array<{
    title: string;
    message: string;
    action: string;
    icon: string;
  }>;
  error?: string;
  error_code?: string;
}

interface PatientProgressResponse {
  success: boolean;
  progress_data: any[];
  time_range: string;
  error?: string;
}

interface PatientDetailsResponse {
  success: boolean;
  patient: any;
  error?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProfessionalDashboardService {

  constructor(
    private http: HttpClient,
    private authService: AuthService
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

  getDashboardStats(): Observable<DashboardStatsResponse> {
    return this.http.get<DashboardStatsResponse>(
      `${environment.apiUrl}/api/professional/dashboard/stats`,
      this.getAuthHeaders()
    ).pipe(
      tap(response => {
        if (!response.success) {
          throw new Error(response.error || 'Failed to fetch dashboard stats');
        }
        console.log('Dashboard stats loaded successfully', response);
      }),
      catchError(error => {
        console.error('Dashboard API Error:', error);
        return throwError(() => new Error(this.getErrorMessage(error)));
      })
    );
  }

  getPatientProgress(patientId: string, timeRange: string = 'month'): Observable<PatientProgressResponse> {
    const params = new HttpParams()
      .set('time_range', timeRange);

    return this.http.get<PatientProgressResponse>(
      `${environment.apiUrl}/api/professional/patients/${patientId}/progress`,
      { ...this.getAuthHeaders(), params }
    ).pipe(
      tap(response => {
        if (!response.success) {
          throw new Error(response.error || 'Failed to fetch patient progress');
        }
        console.log('Patient progress loaded successfully', response);
      }),
      catchError(error => {
        console.error('Patient progress API Error:', error);
        return throwError(() => new Error(this.getErrorMessage(error)));
      })
    );
  }

  getPatientDetails(patientId: string): Observable<PatientDetailsResponse> {
    return this.http.get<PatientDetailsResponse>(
      `${environment.apiUrl}/api/professional/patients/${patientId}`,
      this.getAuthHeaders()
    ).pipe(
      tap(response => {
        if (!response.success) {
          throw new Error(response.error || 'Failed to fetch patient details');
        }
        console.log('Patient details loaded successfully', response);
      }),
      catchError(error => {
        console.error('Patient details API Error:', error);
        return throwError(() => new Error(this.getErrorMessage(error)));
      })
    );
  }

  private getErrorMessage(error: any): string {
    if (error.error?.error_code) {
      switch (error.error.error_code) {
        case 'INVALID_PROFESSIONAL':
          return 'You do not have professional access';
        case 'INVALID_PATIENT_ID':
          return 'Invalid patient identifier';
        case 'SERVER_ERROR':
          return 'Server error occurred';
        default:
          return error.error.message || 'An unknown error occurred';
      }
    }
    return error.message || 'An unknown error occurred';
  }
}