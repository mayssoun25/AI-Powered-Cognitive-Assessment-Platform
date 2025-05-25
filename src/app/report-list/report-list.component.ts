// components/patient-reports/patient-reports.component.ts
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ReportService } from '../report-list/report-list.service';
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

@Component({
  selector: 'app-patient-reports',
  templateUrl: './report-list.component.html',
  styleUrls: ['./report-list.component.css'],
  imports: [
    MatProgressSpinnerModule,
    MatButtonModule,
    MatCardModule,
    CommonModule,
    MatTabsModule,
    MatIconModule,
    MatListModule,
    HeaderComponent,
    FooterComponent
  ]
})
export class ReportListComponent implements OnInit {
  patientId: string = '';
  patientName: string = 'Loading...';
  reports: any[] = [];
  isLoading: boolean = true;
  selectedReport: any = null;
  isGeneratingReport: boolean = false;
objectKeys: any;
  error!: string | null;
  isValidObjectId: any;

  constructor(
    private route: ActivatedRoute,
    private reportService: ReportService,
    private snackBar: MatSnackBar,
    private router: Router // <-- Add this

  ) {}

  ngOnInit(): void {
  this.route.paramMap.subscribe(params => {
    // TEMPORARY: Override with known good ID
    this.patientId = '681e7da2702ac67f4bf7e6cd'; // Test MongoDB ID
    
    // Original code (comment out for now)
    // this.patientId = params.get('id') || '';
    
    console.log('Using patientId:', this.patientId);
    
    this.loadReports();
  });
}
 loadReports(): void {
  this.isLoading = true;
  this.reportService.getPatientReports(this.patientId).subscribe({
    next: (response) => {
      this.reports = (response.reports || []).map((report: { content: any; summary: any; report_date: string; }) => ({
        ...report,
        // Ensure content exists and has proper structure
        content: report.content || {},
        summary: report.summary || 'No summary available',
        formattedDate: this.formatDate(report.report_date)
      }));
      this.isLoading = false;
    },
    error: (err) => {
      console.error('Error loading reports:', err);
      this.snackBar.open(
        err.message || 'Failed to load reports',
        'Close',
        { duration: 5000 }
      );
      this.isLoading = false;
    }
  });
}


private handleError(message: string, details?: any): void {
  console.error('ERROR DETAILS:', { 
    message, 
    patientId: this.patientId,
    details 
  });
  
  this.snackBar.open(
    `${message} (ID: ${this.patientId || 'empty'})`, // Show the bad ID
    'Close', 
    { duration: 10000 } // Longer visibility
  );
  
  // Safely redirect
  if (this.router) {
    this.router.navigate(['/error'], { 
      state: { error: message } 
    });
  }
}

  selectReport(report: any): void {
    this.selectedReport = report;
  }

  generateNewReport(): void {
    this.isLoading = true;
    this.reportService.generateReport(this.patientId).subscribe({
      next: (response) => {
        this.snackBar.open(response.message, 'Close', { duration: 3000 });
        this.loadReports(); // Refresh the list
      },
      error: (err) => {
        this.handleError(err.message || 'Failed to generate report');
      }
    });
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}