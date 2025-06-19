import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms'; 
import { DashboardService } from '../hp-dashboard/dashboard.service';
import { CommonModule } from '@angular/common';
import { MatFormField } from '@angular/material/form-field';
import { MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatSpinner } from '@angular/material/progress-spinner';
import { MatHeaderRowDef } from '@angular/material/table';
import { MatRowDef } from '@angular/material/table';
import { MatHeaderCellDef } from '@angular/material/table';
import { MatCellDef } from '@angular/material/table';
import { M } from '@angular/material/paginator.d-CexYxFq4';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSortModule } from '@angular/material/sort'; 
import { MatTableModule } from '@angular/material/table';


@Component({
  selector: 'app-patient-activity',
  templateUrl: './patient-activity.component.html',
  styleUrls: ['./patient-activity.component.css'] ,
  imports: [ CommonModule , 
    
    MatFormField ,
     MatLabel , 
     MatIcon , 
     MatSpinner  ,
     MatHeaderRowDef ,
      MatRowDef,
      MatHeaderCellDef,
      MatCellDef,
      M,
      MatButtonModule,
      MatProgressSpinnerModule,
      MatSortModule,
      FormsModule,
      ReactiveFormsModule,
      MatTableModule
    ] 
})
export class PatientActivityComponent implements OnInit {
  patients: any[] = [];
  displayedColumns: string[] = ['name', 'email', 'last_active', 'games', 'tests'];
  pagination: any = {
    page: 1,
    per_page: 10,
    total: 0,
    total_pages: 0
  };
  searchTerm = '';
  isLoading = false;

  constructor(private dashboardService: DashboardService) { }

  ngOnInit(): void {
    this.loadPatients();
  }

  loadPatients(): void {
    this.isLoading = true;
    this.dashboardService.getPatientActivity(
      this.pagination.page,
      this.pagination.per_page,
      this.searchTerm
    ).subscribe({
      next: (response) => {
        this.patients = response.data.patients;
        this.pagination = response.data.pagination;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load patient activity', err);
        this.isLoading = false;
      }
    });
  }

  onPageChange(page: number): void {
    this.pagination.page = page;
    this.loadPatients();
  }

  onSearch(): void {
    this.pagination.page = 1;
    this.loadPatients();
  }
}