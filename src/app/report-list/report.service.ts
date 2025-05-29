import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { AuthService } from '../login/auth.service';

interface ReportSummary {
  id: string;
  report_date: string;
  summary: string;
  type: string;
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
  private selectedReportSubject = new BehaviorSubject<ReportDetail | null>(null);
  selectedReport$ = this.selectedReportSubject.asObservable();

  constructor(private http: HttpClient
, private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token'); 
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

   getPatientReports(patientId: string): Observable<any> {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authService.getToken()}`
    });
    return this.http.get(`${this.apiUrl}/health/reports/${patientId}`, { headers });
  }

   getReportDetail(reportId: string): Observable<any> {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authService.getToken()}`
    });
    return this.http.get(`${this.apiUrl}/health/reports/detail/${reportId}`, { headers });
  }

  getAllReports(): Observable<ReportSummary[]> {
    return this.http.get<{success: boolean, reports: ReportSummary[]}>(
      `${this.apiUrl}/health/reports/list`
    ).pipe(
      map(response => response.reports)
    );
  }
}