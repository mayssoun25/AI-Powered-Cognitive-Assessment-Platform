import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReportService } from '../report-list/report.service';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';
import { MatDialogModule } from '@angular/material/dialog';
import { AuthService } from '../login/auth.service';

interface ReportDetailData {
  report: any;
}

@Component({
  selector: 'app-report-detail',
  standalone: true,
  templateUrl: './report-detail.component.html',
  styleUrls: ['./report-detail.component.css'],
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
    FooterComponent,
    HeaderComponent,
    CommonModule,
  ],
})
export class ReportDetailComponent implements OnInit {
  report: any;
  isLoading = true;

  constructor(
    private reportService: ReportService,
    private authService: AuthService
  ) {
  }

  ngOnInit(): void {
  if (!this.report) {
    const reportId = this.report?.id || '';
    this.reportService.getReportDetail(reportId).subscribe(report => {
      this.report = report;
      this.isLoading = false;
    });
  } else {
    this.isLoading = false;
  }

  if (!this.authService.isAuthenticated()) {
  }
}

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }
}