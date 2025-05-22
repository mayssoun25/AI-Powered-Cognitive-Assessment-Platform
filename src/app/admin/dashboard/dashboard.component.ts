import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { Chart } from 'chart.js';
import { DashboardService } from '../dashboard/dashboard.service';

interface DashboardStat {
  title: string;
  count: number | string;
  icon: string;
  iconClass: string;
  progress: number;
  progressClass: string;
}

interface RecentUser {
  name: string;
  email: string;
  avatar: string;
  lastActive: string;
  badges: { name: string; color: string }[];
}

interface Exercise {
  type: string;
  attempts: number;
  avgScore: number;
  improvement: number;
}

interface Badge {
  name: string;
  description: string;
  usersEarned: number;
  criteria: string;
  color: string;
}

interface CognitiveChartData {
  labels: string[];
  data: number[];
}

interface ActivityChartData {
  labels: string[];
  series: { name: string; data: number[] }[];
}

interface UserGrowthData {
  labels: string[];
  data: number[];
}

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, SidebarComponent]
})
export class DashboardComponent implements OnInit, OnDestroy {
  stats: DashboardStat[] = [];
  recentUsers: RecentUser[] = [];
  exercises: Exercise[] = [];
  badges: Badge[] = [];
  isLoading = true;
  errorMessage: string | null = null;
  cognitiveChart: Chart | null = null;
  activityChart: Chart | null = null;
  userGrowthChart: Chart | null = null;

  constructor(
    private router: Router,
    private dashboardService: DashboardService
  ) { }

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.errorMessage = null;

    // Load stats
    this.dashboardService.getDashboardStats().subscribe({
      next: (response: any) => {
        const data = response.body?.stats || response.stats;
        if (!data) {
          throw new Error('Invalid stats data structure');
        }

        this.stats = [
          {
            title: 'Total Users',
            count: data.total_users || 0,
            icon: 'fe fe-users',
            iconClass: 'text-primary border-primary',
            progress: 65,
            progressClass: 'bg-primary'
          },
          {
            title: 'Tests Completed',
            count: data.tests_completed || 0,
            icon: 'fe fe-activity',
            iconClass: 'text-success',
            progress: 75,
            progressClass: 'bg-success'
          },
          {
            title: 'Badges Awarded',
            count: data.badges_awarded || 0,
            icon: 'fe fe-award',
            iconClass: 'text-danger border-danger',
            progress: 45,
            progressClass: 'bg-danger'
          },
          {
            title: 'Average Improvement',
            count: data.average_improvement || '0%',
            icon: 'fe fe-trending-up',
            iconClass: 'text-warning border-warning',
            progress: parseFloat(data.average_improvement) || 0,
            progressClass: 'bg-warning'
          }
        ];
      },
      error: (err) => this.handleError(err, 'Failed to load dashboard statistics')
    });

    // Load recent users
    this.dashboardService.getRecentUsers().subscribe({
      next: (data: any) => {
        this.recentUsers = (data.users || []).map((user: any) => ({
          name: user.name || 'Unknown',
          email: user.email || '',
          avatar: user.avatar || 'assets/dash/images/male-silhouette.jpg',
          lastActive: user.lastActive ? new Date(user.lastActive).toLocaleString() : 'Never',
          badges: user.badges || []
        }));
        this.initCharts();
      },
      error: (err) => this.handleError(err, 'Failed to load recent users')
    });

    // Load exercises
    this.dashboardService.getExercisePerformance().subscribe({
      next: (data: any) => {
        this.exercises = (data.exercises || []).map((ex: any) => ({
          type: ex.type ? ex.type.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) : 'Unknown',
          attempts: ex.attempts || 0,
          avgScore: ex.avgScore || 0,
          improvement: ex.improvement || 0
        }));
      },
      error: (err) => this.handleError(err, 'Failed to load exercise performance')
    });

    // Load badges
    this.dashboardService.getBadgesData().subscribe({
      next: (data: any) => {
        this.badges = (data.badges || []).map((badge: any) => ({
          name: badge.name || 'Unknown',
          description: badge.description || '',
          usersEarned: badge.usersEarned || 0,
          criteria: badge.criteria || '',
          color: this.getRandomBadgeColor()
        }));
        this.isLoading = false;
      },
      error: (err) => {
        this.handleError(err, 'Failed to load badges data');
        this.isLoading = false;
      }
    });
  }

  private handleError(error: any, defaultMessage: string): void {
    console.error('Dashboard error:', error);
    this.errorMessage = error.message || defaultMessage;
    this.isLoading = false;
    
    if (error.status === 401 || error.status === 403) {
      this.router.navigate(['/admin/login']);
    }
  }

  private getRandomBadgeColor(): string {
    const colors = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  private initCharts(): void {
    // Cognitive chart
    this.dashboardService.getCognitiveChartData().subscribe({
      next: (data: any) => {
        this.initCognitiveChart({
          labels: data.labels || [],
          data: data.data || []
        });
      },
      error: (err) => this.handleError(err, 'Failed to load cognitive performance data')
    });

    // Activity chart
    this.dashboardService.getActivityDistribution().subscribe({
      next: (data: any) => {
        this.initActivityChart({
          labels: data.labels || [],
          series: data.series || []
        });
      },
      error: (err) => this.handleError(err, 'Failed to load activity distribution data')
    });

    // User growth chart
    this.dashboardService.getUserGrowthData().subscribe({
      next: (data: any) => {
        this.initUserGrowthChart({
          labels: data.labels || [],
          data: data.data || []
        });
      },
      error: (err) => this.handleError(err, 'Failed to load user growth data')
    });
  }

  private initCognitiveChart(data: CognitiveChartData): void {
    this.destroyChart(this.cognitiveChart);
    
    const ctx = document.getElementById('cognitiveChart') as HTMLCanvasElement;
    if (!ctx) {
      console.warn('Cognitive chart canvas not found');
      return;
    }

    this.cognitiveChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.labels,
        datasets: [{
          label: 'Average Score',
          data: data.data,
          backgroundColor: 'rgba(54, 162, 235, 0.5)',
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
              text: 'Cognitive Category'
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: 'Cognitive Performance by Category',
            font: {
              size: 16
            }
          }
        }
      }
    });
  }

  private initActivityChart(data: ActivityChartData): void {
    this.destroyChart(this.activityChart);
    
    const ctx = document.getElementById('activityChart') as HTMLCanvasElement;
    if (!ctx) {
      console.warn('Activity chart canvas not found');
      return;
    }

    this.activityChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: data.series.map((series) => ({
          label: series.name,
          data: series.data,
          fill: true,
          backgroundColor: this.getRandomColor(0.2),
          borderColor: this.getRandomColor(1),
          tension: 0.1
        }))
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Activity Count'
            }
          },
          x: {
            title: {
              display: true,
              text: 'Time Period'
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: 'Activity Distribution Over Time',
            font: {
              size: 16
            }
          }
        }
      }
    });
  }

  private initUserGrowthChart(data: UserGrowthData): void {
    this.destroyChart(this.userGrowthChart);
    
    const ctx = document.getElementById('userGrowthChart') as HTMLCanvasElement;
    if (!ctx) {
      console.warn('User growth chart canvas not found');
      return;
    }

    this.userGrowthChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [{
          label: 'New Users',
          data: data.data,
          fill: false,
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
              text: 'Number of Users'
            }
          },
          x: {
            title: {
              display: true,
              text: 'Time Period'
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: 'User Growth Over Time',
            font: {
              size: 16
            }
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

  private getRandomColor(alpha: number): string {
    const r = Math.floor(Math.random() * 255);
    const g = Math.floor(Math.random() * 255);
    const b = Math.floor(Math.random() * 255);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  handleSearch(searchTerm: string): void {
    console.log('Search initiated for:', searchTerm);
    // Implement search functionality
  }

  handleLogout(): void {
    localStorage.removeItem('admin_token');
    this.router.navigate(['/admin/login2']);
  }

  refreshData(): void {
    this.loadDashboardData();
  }

  ngOnDestroy(): void {
    this.destroyChart(this.cognitiveChart);
    this.destroyChart(this.activityChart);
    this.destroyChart(this.userGrowthChart);
  }
}