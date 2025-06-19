import { Component, OnInit } from '@angular/core';
import { ReportService } from '../report/report.service';
import { PatientReport } from '../report/report.model';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from "../header/header.component";
import { ProfessionalSidebarComponent } from "../professional-sidebar/professional-sidebar.component";

@Component({
  selector: 'app-report',
  templateUrl: './report.component.html',
  styleUrls: ['./report.component.css'],
  imports: [CommonModule, HeaderComponent, ProfessionalSidebarComponent]
})
export class AiReportComponent implements OnInit {
   reports: PatientReport[] = [];
  loading = true;
  error: string | null = null;

  constructor(private reportService: ReportService) {}

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
    this.loading = true;
    this.error = null;
    
    this.reportService.getPatientReports().subscribe({
      next: (response) => {
        this.reports = response.reports.map(report => this.ensureReportData(report));
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading reports:', err);
        this.error = 'Loading reports...';
        this.reports = this.createFallbackReports();
        this.loading = false;
      }
    });
  }

  ensureReportData(report: PatientReport): PatientReport {

    return {
      patient_id: report.patient_id || 'unknown',
      patient_name: report.patient_name || 'Patient',
      patient_email: report.patient_email || '',
      report_date: report.report_date || new Date().toISOString(),
      source: report.source || 'system',
      analysis: report.analysis || 'Cognitive performance report',
      performance: report.performance || 'Active user',
      strengths: report.strengths?.length ? report.strengths : ['Regular participant'],
      weaknesses: report.weaknesses?.length ? report.weaknesses : ['More data will show areas to improve'],
      recommendations: report.recommendations?.length ? report.recommendations : [
        'Continue brain training',
        'Try different exercises'
      ]
    };
  }

  createFallbackReports(): PatientReport[] {
    return [{
      patient_id: 'fallback',
      patient_name: 'Patient',
      patient_email: '',
      report_date: new Date().toISOString(),
      source: 'system',
      analysis: 'Reports will appear here soon',
      performance: 'Data is being processed',
      strengths: ['Youre using the system'],
      weaknesses: ['Check back later for full analysis'],
      recommendations: ['Continue using the application']
    }];
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }
}
