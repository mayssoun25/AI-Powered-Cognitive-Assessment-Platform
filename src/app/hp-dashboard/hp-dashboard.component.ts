import { Component, OnInit } from '@angular/core';
import { DashboardService } from './dashboard.service';
import { CommonModule } from '@angular/common';
import { MatSpinner } from '@angular/material/progress-spinner';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';
import { ProfessionalSidebarComponent } from "../professional-sidebar/professional-sidebar.component";


@Component({
  selector: 'app-hp-dashboard',
  templateUrl: './hp-dashboard.component.html',
  styleUrls: ['./hp-dashboard.component.css'] , 
  imports: [CommonModule , MatSpinner , HeaderComponent , FooterComponent , ProfessionalSidebarComponent]
})
export class HpDashboardComponent implements OnInit {
  stats: any;
  recentActivities: any[] = [];
  categoryStats: any[] = [];
  isLoading = true;

  constructor(private dashboardService: DashboardService) { }

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.dashboardService.getDashboardStats().subscribe({
      next: (response) => {
        this.stats = response.stats;
        this.recentActivities = response.stats.recent_activities;
        this.categoryStats = response.stats.categories;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to load dashboard data', err);
        this.isLoading = false;
      }
    });
  }
}