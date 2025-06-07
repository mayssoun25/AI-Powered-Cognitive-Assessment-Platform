// professional-dashboard.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '../header/header.component';
import { ProfessionalSidebarComponent } from '../professional-sidebar/professional-sidebar.component';
import { Chart, registerables } from 'chart.js';
import { ProfessionalDashboardService } from './professional-dashboard.service';
import { AuthService } from '../login/auth.service';

Chart.register(...registerables);

interface DashboardStat {
  title: string;
  count: number | string;
  icon: string;
  iconClass: string;
  progress: number;
  progressClass: string;
}

interface Patient {
  id: string;
  name: string;
  profile_image: string;
  status: string;
  last_active: string;
  since: string;
  is_active: boolean;
}

interface RecentActivity {
  user: {
    name: string;
    profile_image: string;
  };
  game: string;
  category: string;
  score: number;
  timestamp: string;
  date: string;
  time: string;
}

interface CategoryStat {
  category: string;
  average_score: number;
  total_played: number;
  unique_users: number;
}

interface Tip {
  title: string;
  message: string;
  action: string;
  icon: string;
}

@Component({
  selector: 'app-professional-dashboard',
  templateUrl: './professional-dashboard.component.html',
  styleUrls: ['./professional-dashboard.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, ProfessionalSidebarComponent]
})
export class ProfessionalDashboardComponent implements OnInit, OnDestroy {
  stats: DashboardStat[] = [];
  patients: Patient[] = [];
  recentActivities: RecentActivity[] = [];
  categories: CategoryStat[] = [];
  tips: Tip[] = [];
  professionalInfo: any = {};
  isLoading = true;
  errorMessage: string | null = null;
  cognitiveChart: Chart | null = null;
  activityChart: Chart | null = null;
  timeRange = 'month';
  selectedPatient: any = null;

  constructor(
    private router: Router,
    private dashService: ProfessionalDashboardService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.dashService.getDashboardStats().subscribe({
      next: (response: any) => {
        if (!response.success) {
          this.handleError(response.error, response.error || 'Failed to load dashboard data');
          return;
        }

        // Professional info
        this.professionalInfo = response.professional;

        // Stats cards
        this.stats = [
          {
            title: 'Total Patients',
            count: response.stats.patients.total || 0,
            icon: 'fe fe-users',
            iconClass: 'text-primary border-primary',
            progress: response.stats.engagement.active_patients_percentage || 0,
            progressClass: 'bg-primary'
          },
          {
            title: 'Active Patients',
            count: response.stats.patients.active || 0,
            icon: 'fe fe-user-check',
            iconClass: 'text-success border-success',
            progress: response.stats.engagement.active_patients_percentage || 0,
            progressClass: 'bg-success'
          },
          {
            title: 'Games Played',
            count: response.stats.games.total || 0,
            icon: 'fe fe-activity',
            iconClass: 'text-info border-info',
            progress: 0,
            progressClass: 'bg-info'
          },
          {
            title: 'Avg Game Score',
            count: response.stats.games.average_score || 0,
            icon: 'fe fe-bar-chart',
            iconClass: 'text-warning border-warning',
            progress: 0,
            progressClass: 'bg-warning'
          }
        ];

        // Patients data
        this.patients = response.patients || [];

        // Recent activities
        this.recentActivities = response.recent_activities || [];

        // Categories for cognitive chart
        this.categories = response.categories || [];

        // Tips
        this.tips = response.tips || [];

        // Initialize charts
        this.initCognitiveChart();
        this.initActivityChart();

        this.isLoading = false;
      },
      error: (err: any) => {
        this.handleError(err, 'Failed to load dashboard statistics');
        this.isLoading = false;
      }
    });
  }

  private initCognitiveChart(): void {
    this.destroyChart(this.cognitiveChart);
    
    const ctx = document.getElementById('cognitiveChart') as HTMLCanvasElement;
    if (!ctx || !this.categories.length) return;

    const labels = this.categories.map(c => c.category);
    const data = this.categories.map(c => c.average_score);

    this.cognitiveChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Average Score',
          data: data,
          backgroundColor: 'rgba(54, 162, 235, 0.7)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            title: {
              display: true,
              text: 'Score (%)'
            }
          },
          x: {
            title: {
              display: true,
              text: 'Game Category'
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: 'Average Scores by Game Category',
            font: { size: 16 }
          }
        }
      }
    });
  }

  private initActivityChart(): void {
    this.destroyChart(this.activityChart);
    
    const ctx = document.getElementById('activityChart') as HTMLCanvasElement;
    if (!ctx || !this.recentActivities.length) return;

    // Group activities by date for the chart
    const activityByDate: {[key: string]: number} = {};
    this.recentActivities.forEach(activity => {
      const date = activity.date;
      activityByDate[date] = (activityByDate[date] || 0) + 1;
    });

    const labels = Object.keys(activityByDate).sort();
    const data = labels.map(date => activityByDate[date]);

    this.activityChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Activities',
          data: data,
          fill: true,
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 2,
          tension: 0.1
        }]
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Number of Activities'
            }
          },
          x: {
            title: {
              display: true,
              text: 'Date'
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: 'Recent Patient Activities',
            font: { size: 16 }
          }
        }
      }
    });
  }

  private destroyChart(chart: Chart | null): void {
    if (chart) {
      chart.destroy();
    }
  }

  private handleError(error: any, defaultMessage: string): void {
    console.error('Dashboard error:', error);
    
    if (error.status === 401 || error.status === 403) {
      this.authService.logout();
      this.router.navigate(['/professional/login']);
      return;
    }

    this.errorMessage = error.error?.message || defaultMessage;
  }

  viewPatientDetails(patientId: string): void {
    this.dashService.getPatientDetails(patientId).subscribe({
      next: (response) => {
        this.selectedPatient = response;
        // You can implement a modal or navigation to patient details
      },
      error: (err) => this.handleError(err, 'Failed to load patient details')
    });
  }

  changeTimeRange(range: string): void {
    this.timeRange = range;
    this.loadDashboardData();
  }

  ngOnDestroy(): void {
    this.destroyChart(this.cognitiveChart);
    this.destroyChart(this.activityChart);
  }
}