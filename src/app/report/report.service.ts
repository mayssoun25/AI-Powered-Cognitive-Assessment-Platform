import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PatientReport } from './report.model';

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private apiUrl = 'http://localhost:5000/api/ai/patient-reports';

  constructor(private http: HttpClient) { }

  getPatientReports(): Observable<{success: boolean, reports: PatientReport[]}> {
    return this.http.get<{success: boolean, reports: PatientReport[]}>(this.apiUrl);
  }
}