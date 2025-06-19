import { Component, OnInit } from '@angular/core';
import { DashboardService } from '../hp-dashboard/dashboard.service';
import { FormControl } from '@angular/forms';
import { FormsModule, ReactiveFormsModule } from '@angular/forms'; 
import { CommonModule } from '@angular/common';
import { MatFormField } from '@angular/material/form-field';
import { MatLabel } from '@angular/material/form-field';
import { MatSpinner } from '@angular/material/progress-spinner';
import { MatHeaderRowDef } from '@angular/material/table';
import { MatRowDef } from '@angular/material/table';
import { MatHeaderCellDef } from '@angular/material/table';
import { MatCellDef } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSortModule } from '@angular/material/sort'; 
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';


@Component({
  selector: 'app-patient-progress',
  templateUrl: './patient-progress.component.html',
  styleUrls: ['./patient-progress.component.css'],
  imports: [FormsModule,ReactiveFormsModule,
    CommonModule,MatFormField,MatLabel,
    MatSpinner,MatButtonModule,MatProgressSpinnerModule,
    MatSortModule,MatSelect,MatOption,
    MatHeaderRowDef,MatRowDef,MatHeaderCellDef,
    MatCellDef, MatDatepickerModule,MatInputModule,
    MatTableModule
  ]
})
export class PatientProgressComponent implements OnInit {
  
  timeRanges = [
    { value: 'day', label: 'Last 24 Hours' },
    { value: 'week', label: 'Last Week' },
    { value: 'month', label: 'Last Month' },
    { value: 'year', label: 'Last Year' },
    { value: 'all', label: 'All Time' }
  ];
  categories = [
    { value: '', label: 'All Categories' },
    { value: 'memory', label: 'Memory' },
    { value: 'attention', label: 'Attention' },
    { value: 'problem_solving', label: 'Problem Solving' },
    { value: 'speed', label: 'Speed' }
  ];
  
  selectedTimeRange = 'month';
  selectedCategory = '';
  selectedPatient = '';
  
  patients: any[] = [];
  progressData: any[] = [];
  isLoading = false;

  patientControl = new FormControl();

  constructor(private dashboardService: DashboardService) { }

  ngOnInit(): void {
    this.loadPatients();
    this.loadProgressData();
  }

  loadPatients(): void {
    this.dashboardService.getPatientActivity(1, 1000).subscribe({
      next: (response) => {
        this.patients = response.data.patients;
      },
      error: (err) => {
        console.error('Failed to load patients', err);
      }
    });
  }

  loadProgressData(): void {
    this.isLoading = true;
    this.dashboardService.getPatientProgress(
      this.selectedTimeRange,
      this.selectedCategory,
      this.selectedPatient
    ).subscribe({
      next: (response) => {
        this.progressData = response.data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load progress data', err);
        this.isLoading = false;
      }
    });
  }

  onFilterChange(): void {
    this.loadProgressData();
  }
}