import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ReportListResponse, ReportService } from '../report-list/report-list.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { CommonModule } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';
import { HealthProReport, HealthProReportDetailResponse } from '../report-list/report-list.service';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { AuthService } from '../login/auth.service';


@Component({
  selector: 'app-patient-reports',
  standalone: true,
  templateUrl: './report-list.component.html',
  styleUrls: ['./report-list.component.css'],
  imports: [
    MatProgressSpinnerModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatButtonModule,
    FormsModule,
    CommonModule,
    MatTabsModule,
    MatIconModule,
    MatListModule,
    HeaderComponent,
    FooterComponent,
    MatInputModule

  ]
})
export class ReportListComponent implements OnInit {
[x: string]: any;
  patientId: string = '';
  patientName: string = 'Loading...';
  reports: HealthProReport[] = [];
  isLoading: boolean = true;
  selectedReport: HealthProReport | null = null;
  isGeneratingReport: boolean = false;
  error: string | null = null;
  healthProfessionalId: string | null = null; 


  constructor(
    private route: ActivatedRoute,
    private reportService: ReportService,
    private snackBar: MatSnackBar,
    private router: Router,
    private authService: AuthService 
  ) {}

ngOnInit(): void {
  const currentUser = this.authService.getCurrentUser();
  console.log('Current user:', currentUser);
  
  if (!currentUser) {
    this.snackBar.open('Authentication required', 'Close', { duration: 5000 });
    this.router.navigate(['/login']);
    return;
  }

  this.healthProfessionalId = currentUser._id || currentUser.id || null;
  console.log('Health Professional ID:', this.healthProfessionalId);

  this.route.paramMap.subscribe(params => {
  const patientId = params.get('id');
  console.log('Raw patient ID from params:', patientId, typeof patientId);
  
  if (!patientId) {
    console.error('Patient ID is missing');
    this.snackBar.open('Patient ID is required', 'Close', { duration: 5000 });
    this.router.navigate(['/patients']);
    return;
  }

  console.log('Is valid ID?', this.reportService.isValidObjectId(patientId));
  if (!this.reportService.isValidObjectId(patientId)) {
    console.error('Invalid patient ID format:', patientId);
    this.snackBar.open(`Invalid patient ID format: ${patientId}`, 'Close', { duration: 5000 });
    this.router.navigate(['/patients']);
    return;
  }

  this.patientId = patientId;
  this.loadHealthProReports();
});}


 private validateReport(report: any): report is HealthProReport {
    return report && 
           typeof report._id === 'string' &&
           typeof report.patient_id === 'string' &&
           typeof report.hp_id === 'string' &&
           (report.report_data ? typeof report.report_data === 'object' : true);
  }

 loadHealthProReports(): void {
    this.isLoading = true;
    
    if (!this.healthProfessionalId) {
      this.snackBar.open('Professional ID not available', 'Close', { duration: 5000 });
      this.isLoading = false;
      return;
    }

    this.reportService.getHealthProReports(this.patientId).subscribe({
      next: (response) => {
        this.reports = response.reports
          .filter((report: any) => this.validateReport(report))
          .map((report: { created_at: string; report_data: { sections: { header: { title: any; }; }; }; }) => ({
            ...report,
            formattedDate: this.formatDate(report.created_at),
            shortSummary: report.report_data?.sections?.header?.title || 'Untitled Report'
          }));
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading reports:', err);
        this.snackBar.open('Failed to load reports', 'Close', { duration: 5000 });
        this.isLoading = false;
      }
    });
  }




getReportSubtitle(report: HealthProReport): string {
  return report?.report_data?.sections?.header?.subtitle || '';
}

getReportStatus(report: HealthProReport): string {
  return report?.metadata?.status || 'unknown';
}



public getReportTitle(report: HealthProReport): string {
  try {
    return report?.report_data?.sections?.header?.title || 'Untitled Report';
  } catch {
    return 'Untitled Report';
  }
}

  getObjectKeys(obj: any): string[] {
  return obj ? Object.keys(obj) : [];
}

  viewReportDetails(reportId: string): void {
  if (!this.reportService.isValidObjectId(reportId)) {
    console.error('Invalid report ID:', reportId);
    this.snackBar.open('Invalid report format', 'Close', { duration: 3000 });
    return;
  }

  this.reportService.getHealthProReportDetails(reportId).subscribe({
    next: (response: HealthProReportDetailResponse) => {
      this.selectedReport = {
        ...response.report,
        formattedDate: this.formatDate(response.report.created_at)
      };
    },
    error: (err) => {
      console.error('Error loading report details:', err);
      this.handleError(err.message || 'Failed to load report details');
    }
  });
}
  generateNewReport(): void {
    this.isGeneratingReport = true;
    this.reportService.generateHealthProReport(this.patientId).subscribe({
      next: (response) => {
        this.snackBar.open(response.message, 'Close', { duration: 3000 });
        this.loadHealthProReports();
        this.isGeneratingReport = false;
      },
      error: (err) => {
        this.handleError(err.message || 'Failed to generate report');
        this.isGeneratingReport = false;
      }
    });
  }

  addNotesToReport(notes: string): void {
    if (!this.selectedReport) return;
    
    this.reportService.addHealthProNotes(this.selectedReport._id, notes).subscribe({
      next: () => {
        this.snackBar.open('Notes added successfully', 'Close', { duration: 2000 });
        if (this.selectedReport) {
          this.selectedReport.hp_notes = notes;
        }
      },
      error: (err) => {
        this.handleError(err.message || 'Failed to add notes');
      }
    });
  }

  handleError(errorMessage: string): void {
  console.error('Error:', errorMessage);
  
  if (errorMessage.includes('Professional access required') || 
      errorMessage.includes('Access denied')) {
    this.snackBar.open(
      'Professional account required to view reports', 
      'Close', 
      { duration: 5000, panelClass: ['error-snackbar'] }
    );
    this.router.navigate(['/login']);
  } else {
    this.snackBar.open(errorMessage, 'Close', { duration: 3000 });
  }
}

   public formatDate(dateString: string): string {
    if (!dateString) return 'No date available';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (e) {
      return 'Invalid date';
    }
  }


  truncateText(text: string, limit: number = 100, trail: string = '...'): string {
    if (!text) return '';
    return text.length > limit ? text.substring(0, limit) + trail : text;
  }
}