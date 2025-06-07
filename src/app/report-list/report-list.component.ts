import { Component, OnInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { ReportService } from './report.service';
import { AuthService } from '../login/auth.service';
import { ReportDetailComponent } from '../report-detail/report-detail.component';
import { MatCardModule } from '@angular/material/card';
import { CommonModule } from '@angular/common';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';


@Component({
  selector: 'app-report-list',
  templateUrl: './report-list.component.html',
  styleUrls: ['./report-list.component.css'] ,
  imports: [
    CommonModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatInputModule,
    MatIconModule,
    MatTableModule
  ]
})
export class ReportListComponent implements OnInit {
  displayedColumns: string[] = ['date', 'type', 'summary', 'actions'];
  dataSource = new MatTableDataSource<any>();
  isLoading = true;
  isHealthProfessional = false;
  patients: any[] = [];
  selectedPatientId: string | null = null;

  constructor(
    private reportService: ReportService,
    private authService: AuthService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.isHealthProfessional = this.authService.isHealthProfessional();
    
    if (this.isHealthProfessional) {
      this.loadAssignedPatients();
    } else {
      this.loadReports();
    }
  }

  loadAssignedPatients(): void {
    this.isLoading = true;
    this.reportService.getAssignedPatients().subscribe({
      next: (response) => {
        this.patients = response.patients || [];
        if (this.patients.length > 0) {
          this.selectedPatientId = this.patients[0]._id;
          this.loadReports();
        } else {
          this.isLoading = false;
        }
      },
      error: (err) => {
        console.error('Failed to load patients', err);
        this.isLoading = false;
      }
    });
  }

  loadReports(): void {
  console.log('Current user:', this.authService.getCurrentUser());
  console.log('Token exists:', !!this.authService.getToken());
  console.log('Is authenticated:', this.authService.isAuthenticated());
  
  this.isLoading = true;
  
  const targetPatientId = this.isHealthProfessional 
    ? this.selectedPatientId 
    : this.authService.getCurrentUserId();

  if (!targetPatientId) {
    console.error('No target patient ID available');
    this.isLoading = false;
    return;
  }

  console.log('Target patient ID:', targetPatientId);

  this.reportService.getPatientReports(targetPatientId).subscribe({
    next: (response) => {
      this.dataSource.data = response.reports || [];
      this.isLoading = false;
    },
    error: (err) => {
      console.error('Full error object:', err);
      console.error('Error status:', err.status);
      console.error('Error message:', err.message);
      console.error('Error response:', err.error);
      this.isLoading = false;
    }
  });
}

  onPatientSelected(patientId: string): void {
    this.selectedPatientId = patientId;
    this.loadReports();
  }

  viewReportDetails(reportId: string): void {
    this.reportService.getReportDetail(reportId).subscribe({
      next: (response) => {
        this.dialog.open(ReportDetailComponent, {
          width: '800px',
          data: { report: response.report }
        });
      },
      error: (err) => console.error('Failed to load report details', err)
    });
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }
}