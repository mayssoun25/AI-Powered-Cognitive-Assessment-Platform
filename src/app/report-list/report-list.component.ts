import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReportService } from '../report-list/report.service';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { ReportDetailComponent } from '../report-detail/report-detail.component';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';

@Component({
  selector: 'app-report-list',
  templateUrl: './report-list.component.html',
  styleUrls: ['./report-list.component.css'],
  imports: [
    MatTableModule,
    MatCardModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatDividerModule,
    MatListModule,
    MatProgressSpinnerModule,
    CommonModule,
    FooterComponent,
    HeaderComponent,
  ],
})
export class ReportListComponent implements OnInit {
  displayedColumns: string[] = ['report_date', 'type', 'summary', 'actions'];
  dataSource = new MatTableDataSource<any>();
  isLoading = true;

  constructor(
    private reportService: ReportService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadReports();
  }

  loadReports(): void {
  this.isLoading = true;
  const patientId = '68322bd23cdf10b12508f321';
  
  this.reportService.getPatientReports(patientId).subscribe({
    next: (reports) => {
      this.dataSource.data = reports;
      this.isLoading = false;
    },
    error: (err) => {
      console.error('Failed to load reports', err);
      if (err.status === 403) {
        console.error('Authentication failed. Please login again.');
      }
      this.isLoading = false;
    }
  });
}

  viewReportDetails(reportId: string): void {
    this.reportService.getReportDetail(reportId).subscribe({
      next: (report) => {
        this.dialog.open(ReportDetailComponent, {
          width: '800px',
          data: { report }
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