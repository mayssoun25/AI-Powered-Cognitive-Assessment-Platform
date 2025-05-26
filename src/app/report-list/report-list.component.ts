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

  constructor(
    private route: ActivatedRoute,
    private reportService: ReportService,
    private snackBar: MatSnackBar,
    private router: Router,
    private authService: AuthService // Assuming authService is injected for user validation
  ) {}

ngOnInit(): void {
    // Verify authentication and professional status
    const currentUser = this.authService.getCurrentUser();
    console.log('Current user:', currentUser);
    
    if (!currentUser) {
      this.snackBar.open('Authentication required', 'Close', { duration: 5000 });
      this.router.navigate(['/login']);
      return;
    }

    // Get health professional ID from current user
    this['healthProfessionalId'] = currentUser._id || currentUser.id || null;
    console.log('Health Professional ID:', this['healthProfessionalId']);

    // Get patient ID from route parameters
    this.route.paramMap.subscribe(params => {
      this.patientId = params.get('id') || '';
      
      if (!this.reportService.isValidObjectId(this.patientId)) {
        this.snackBar.open('Invalid patient ID', 'Close', { duration: 5000 });
        this.router.navigate(['/patients']);
        return;
      }

      console.log('Patient ID:', this.patientId, 
                 'Valid:', this.reportService.isValidObjectId(this.patientId));
      
      this.loadHealthProReports();
    });
  }

private validateReport(report: any): report is HealthProReport {
  return report && 
         typeof report._id === 'string' &&
         (report.report_data ? typeof report.report_data === 'object' : true);
}

loadHealthProReports(): void {
  this.isLoading = true;
  this.reportService.getHealthProReports(this.patientId).subscribe({
    next: (response: ReportListResponse) => {
      if (!response.success || !Array.isArray(response.reports)) {
        throw new Error('Invalid response format');
      }

      this.reports = response.reports
      .filter(report => this.validateReport(report))
      .map(report => ({
        ...report,
        formattedDate: this.formatDate(report.created_at),
        shortSummary: report.report_data?.sections?.header?.title
      }));

      this.isLoading = false;
    },
    error: (err) => {
      console.error('Error loading reports:', err);
      this.snackBar.open(err.message || 'Failed to load reports', 'Close', { duration: 5000 });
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

  formatDate(dateString: string): string {
  if (!dateString) return 'No date available';
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (e) {
    console.warn('Invalid date string:', dateString);
    return 'Invalid date';
  }
}

  // Utility function for text truncation
  truncateText(text: string, limit: number = 100, trail: string = '...'): string {
    if (!text) return '';
    return text.length > limit ? text.substring(0, limit) + trail : text;
  }
}