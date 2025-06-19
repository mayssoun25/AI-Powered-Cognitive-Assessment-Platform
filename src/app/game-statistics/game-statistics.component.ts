import { Component, OnInit } from '@angular/core';
import { DashboardService } from '../hp-dashboard/dashboard.service';
import { FormsModule, ReactiveFormsModule } from '@angular/forms'; 
import { CommonModule } from '@angular/common';
import { MatFormField } from '@angular/material/form-field';
import { MatLabel } from '@angular/material/form-field';
import { MatSpinner } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSortModule } from '@angular/material/sort'; 
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/select';


@Component({
  selector: 'app-game-statistics',
  templateUrl: './game-statistics.component.html',
  styleUrls: ['./game-statistics.component.css'] ,
  imports: [ FormsModule,ReactiveFormsModule,CommonModule,MatFormField,MatLabel,
    MatSpinner,
     MatButtonModule,MatProgressSpinnerModule,MatSortModule,
     MatSelect,MatOption
  ]
})
export class GameStatisticsComponent implements OnInit {
  timeRanges = [
    { value: 'day', label: 'Last 24 Hours' },
    { value: 'week', label: 'Last Week' },
    { value: 'month', label: 'Last Month' },
    { value: 'year', label: 'Last Year' },
    { value: 'all', label: 'All Time' }
  ];
  selectedTimeRange = 'month';
  
  stats: any = {};
  isLoading = false;

  constructor(private dashboardService: DashboardService) { }

  ngOnInit(): void {
    this.loadStatistics();
  }

  loadStatistics(): void {
    this.isLoading = true;
    this.dashboardService.getGameStatistics(this.selectedTimeRange).subscribe({
      next: (response) => {
        this.stats = response;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load game statistics', err);
        this.isLoading = false;
      }
    });
  }

  onTimeRangeChange(): void {
    this.loadStatistics();
  }
}