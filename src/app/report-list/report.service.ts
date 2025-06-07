import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { AuthService } from '../login/auth.service';

interface Report {
  id: string;
  date: string;
  type: string;
  summary: string;
  patient_id?: string;
  patient_name?: string;
}

interface ReportDetail {
  id: string;
  patient_id: string;
  hp_id: string;
  created_at: string;
  last_updated: string;
  report_data: any;
  metadata: {
    source: string;
    version: string;
    status: string;
  };
  hp_notes: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private apiUrl = 'http://localhost:5000/api';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

getPatientReports(patientId: string): Observable<{success: boolean, reports: Report[]}> {
  const headers = this.authService.getAuthHeaders();
  
  // Fix the endpoint paths to match backend
  let url;
  if (this.authService.isHealthProfessional()) {
    url = `${this.apiUrl}/health/reports/${patientId}`; // Changed from /list to match backend
  } else {
    url = `${this.apiUrl}/patients/reports`;
  }

  return this.http.get<{success: boolean, reports: Report[]}>(url, { headers }).pipe(
    catchError(error => {
      if (error.status === 403) {
        // Attempt token refresh
        return this.authService.refreshToken().pipe(
          switchMap(() => {
            // Get new headers after refresh
            const newHeaders = this.authService.getAuthHeaders();
            return this.http.get<{success: boolean, reports: Report[]}>(url, { headers: newHeaders });
          })
        );
      }
      return throwError(() => error);
    })
  );
}

  getAssignedPatients(): Observable<{success: boolean, patients: any[]}> {
    if (!this.authService.isHealthProfessional()) {
      return throwError(() => new Error('Unauthorized access'));
    }

    const headers = this.authService.getAuthHeaders();
    return this.http.get<{success: boolean, patients: any[]}>(
      `${this.apiUrl}/health/patients`,
      { headers }
    ).pipe(
      catchError(this.handleError)
    );
  }

  getReportDetail(reportId: string): Observable<{success: boolean, report: ReportDetail}> {
    const headers = this.authService.getAuthHeaders();
    return this.http.get<{success: boolean, report: ReportDetail}>(
      `${this.apiUrl}/health/reports/detail/${reportId}`, 
      { headers }
    ).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: any): Observable<never> {
    console.error('An error occurred:', error);
    return throwError(() => new Error(
      error.error?.message || error.message || 'Server error'
    ));
  }
}