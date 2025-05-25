// services/report.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../login/auth.service';

interface PatientReport {
  id: string;
  report_date: string;
  content: any;
  source: string;
  version: string;
}

interface PatientInfo {
  id: string;
  name: string;
}

interface ReportListResponse {
  success: boolean;
  patient: PatientInfo;
  reports: PatientReport[];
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
  [x: string]: any;
  private apiUrl = 'http://localhost:5000/api';

  constructor(private http: HttpClient, private authService: AuthService) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    if (!token) {
      console.error('No authentication token found');
      throw new Error('Authentication required');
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

  getPatientReports(patientId: string): Observable<any> {
  const normalizedId = this.normalizeId(patientId);
  if (!this.isValidObjectId(normalizedId)) {
    return throwError(() => new Error(`Invalid patient ID format: ${patientId}`));
  }
  
  return this.http.get<any>(
    `${this.apiUrl}/health/reports/${normalizedId}`,
    { 
      headers: this.getHeaders(),
      withCredentials: true  // Important for CORS with credentials
    }
  ).pipe(
    catchError(this.handleError)
  );
}


  generateReport(patientId: string): Observable<GenerateReportResponse> {
  if (!patientId || !this.isValidObjectId(patientId)) {
    return throwError(() => new Error('Invalid patient ID format'));
  }

  return this.http.post<GenerateReportResponse>(
    `${this.apiUrl}/health/reports/generate/${patientId}`,
    {},
    { 
      headers: this.getHeaders(),
      withCredentials: true
    }
  ).pipe(
    catchError((error) => {
      let userMessage = 'Failed to generate report';
      
      if (error.error?.error) {
        userMessage = error.error.error;
      } else if (error.status === 500) {
        userMessage = 'Server error during report generation';
      }
      
      this['snackBar'].open(userMessage, 'Close', { duration: 5000 });
      return throwError(() => new Error(userMessage));
    })
  );
}

isValidObjectId(id: string): boolean {
  if (!id) return false;
  
  // TEMPORARY: Accept any non-empty string for debugging
  console.log('Validating ID:', id, 'Length:', id.length);
  return true; // <- Remove this after debugging
  
  // Permanent solution (use after debugging)
  // return /^[0-9a-fA-F]{24}$/.test(id);
}

normalizeId(id: string): string {
  // Handle cases where ID might come with prefixes
  return id.replace(/^patient-/, '').trim();
}
}