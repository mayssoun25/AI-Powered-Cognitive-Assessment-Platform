// services/report.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { AuthService } from '../login/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

// Define UserProfile interface if not imported from elsewhere
export interface UserProfile {
  name?: string;
  age?: number;
  gender?: string;
  // Add other relevant fields as needed
}

export interface HealthProReport {
shortSummary: any;
  _id: string;
  patient_id: string;
  hp_id: string;
  created_at: string;
  last_updated: string;
   report_data?: {  // Make optional
    sections?: {   // Make optional
      header?: {
        title?: string;
        subtitle?: string;
        generated_at?: string;
      };
      user_profile?: UserProfile;
      performance?: any;
      test_results?: any;
      disclaimer?: string;

    };

  };
  metadata: {
    source: string;
    version: string;
    status: string;
  };
  hp_notes?: string;
  formattedDate?: string;

}
export interface HealthProReportDetailResponse {
  success: boolean;
  report: HealthProReport;
}

export interface ReportListResponse {
  success: boolean;
  count: number;
  reports: HealthProReport[];
}
interface GenerateReportResponse {
  success: boolean;
  message: string;
  report_id: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private apiUrl = 'http://localhost:5000/api';

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {}

private getProfessionalHeaders(): HttpHeaders {
  const token = this.authService.getToken();
  if (!token) {
    throw new Error('No authentication token found');
  }

  if (!this.authService.isHealthProfessional()) {
    throw new Error('Professional privileges required');
  }

  return new HttpHeaders({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  });
}


  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An unknown error occurred';
    if (error.error instanceof ErrorEvent) {
      errorMessage = `Client error: ${error.error.message}`;
    } else {
      errorMessage = `Server error: ${error.status} - ${error.message}`;
      if (error.error?.error) {
        errorMessage += ` | Details: ${error.error.error}`;
      }
    }
    console.error('API Error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }

  private handleHealthProError(error: HttpErrorResponse) {
    let userMessage = 'Health professional report operation failed';
    
    if (error.error?.error) {
      userMessage = error.error.error;
    } else if (error.status === 403) {
      userMessage = 'Unauthorized - Health professional access required';
    } else if (error.status === 404) {
      userMessage = 'Report not found';
    }
    
    console.error('Health Pro Report Error:', {
      message: userMessage,
      status: error.status,
      details: error.error?.details
    });
    
    return throwError(() => new Error(userMessage));
  }

  getHealthProReports(patientId: string): Observable<ReportListResponse> {
  if (!this.isValidObjectId(patientId)) {
    return throwError(() => new Error('Invalid patient ID format'));
  }

  return this.http.get<ReportListResponse>(
    `${this.apiUrl}/health/reports/list/${patientId}`,
 { 
      headers: this.getProfessionalHeaders(),
      withCredentials: true  // Important for cookies/sessions
    }  ).pipe(
    map(response => {
      // Validate response structure
      if (!response || 
          typeof response.success !== 'boolean' || 
          !Array.isArray(response.reports)) {
        throw new Error('Invalid response format from server');
      }
      return response;
    }),
    catchError(this.handleError)
  );
}

  getHealthProReportDetails(reportId: string): Observable<HealthProReportDetailResponse> {
    if (!this.isValidObjectId(reportId)) {
      return throwError(() => new Error('Invalid report ID format'));
    }

    return this.http.get<HealthProReportDetailResponse>(
      `${this.apiUrl}/health/reports/detail/${reportId}`,
      { 
        headers: this.getProfessionalHeaders(),
        withCredentials: true
      }
    ).pipe(
      catchError(this.handleHealthProError)
    );
  }

  generateHealthProReport(patientId: string): Observable<GenerateReportResponse> {
    if (!this.isValidObjectId(patientId)) {
      return throwError(() => new Error('Invalid patient ID format'));
    }

    return this.http.post<GenerateReportResponse>(
      `${this.apiUrl}/health/reports/generate/${patientId}`,
      {},
      { 
        headers: this.getProfessionalHeaders(),
        withCredentials: true
      }
    ).pipe(
      catchError(this.handleHealthProError)
    );
  }

  addHealthProNotes(reportId: string, notes: string): Observable<{success: boolean}> {
    if (!this.isValidObjectId(reportId)) {
      return throwError(() => new Error('Invalid report ID format'));
    }

    return this.http.patch<{success: boolean}>(
      `${this.apiUrl}/health/reports/notes/${reportId}`,
      { notes },
      { 
        headers: this.getProfessionalHeaders(),
        withCredentials: true
      }
    ).pipe(
      catchError(this.handleHealthProError)
    );
  }

  normalizeId(id: string): string {
    return id.replace(/^patient-/, '').trim();
  }

 isValidObjectId(id: string): boolean {
  if (!id) return false;
  return /^[0-9a-fA-F]{24}$/.test(id);
}

  // Maintain backward compatibility with existing patient reports
  getPatientReports(patientId: string): Observable<any> {
    if (!this.isValidObjectId(patientId)) {
      return throwError(() => new Error('Invalid patient ID format'));
    }

    return this.http.get<any>(
      `${this.apiUrl}/patients/reports/${patientId}`,
      { 
        headers: this.getProfessionalHeaders(),
        withCredentials: true
      }
    ).pipe(
      catchError(this.handleError)
    );
  }
}