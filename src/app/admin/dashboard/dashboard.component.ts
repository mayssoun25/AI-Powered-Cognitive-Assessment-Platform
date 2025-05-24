import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { Chart, registerables } from 'chart.js';
import { DashboardService } from './../dashboard/dashboard.service';
import { AuthService } from '../../login/auth.service';

Chart.register(...registerables);

interface DashboardStat {
  title: string;
  count: number | string;
  icon: string;
  iconClass: string;
  progress: number;
  progressClass: string;
}

interface UserActivity {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  lastActive: string;
  status: string;
  type: string;
  gamesPlayed: number;
  gameAvgScore: number;
  lastGame: string;
  testsTaken: number;
  testAvgScore: number;
  lastTest: string;
}

interface GameStat {
  category: string;
  totalPlayed: number;
  uniqueUsers: number;
  averageScore: number;
  bestScore: number;
}

interface RecentActivity {
  user: string;
  game: string;
  score: number;
  timestamp: string;
}

interface UserProgress {
  date: string;
  averageScore: number;
  gamesPlayed: number;
  categoriesPlayed: number;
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
  userActivities: UserActivity[] = [];
  gameStats: GameStat[] = [];
  recentActivities: RecentActivity[] = [];
  userProgressData: UserProgress[] = [];
  isLoading = true;
  errorMessage: string | null = null;
  cognitiveChart: Chart | null = null;
  activityChart: Chart | null = null;
  userGrowthChart: Chart | null = null;
  timeRange = 'month'; // Default time range

  constructor(
    private router: Router,
    private dashService: DashboardService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;
    this.errorMessage = null;

    // Load dashboard stats
    this.dashService.getDashboardStats().subscribe({
      
      next: (response: any) => {
        console.log('Raw API response:', response); 
        const stats = response.stats;
        this.stats = [
          {
            title: 'Total Users',
            count: stats.users.total || 0,
            icon: 'fe fe-users',
            iconClass: 'text-primary border-primary',
            progress: this.calculateProgress(stats.users.new_month, stats.users.total),
            progressClass: 'bg-primary'
          },
          {
            title: 'Games Played',
            count: stats.games.total || 0,
            icon: 'fe fe-activity',
            iconClass: 'text-success border-success',
            progress: this.calculateProgress(stats.games.month, stats.games.total),
            progressClass: 'bg-success'
          },
          {
            title: 'Tests Taken',
            count: stats.tests.total || 0,
            icon: 'fe fe-clipboard',
            iconClass: 'text-danger border-danger',
            progress: this.calculateProgress(stats.tests.month, stats.tests.total),
            progressClass: 'bg-danger'
          },
          {
            title: 'Active Users',
            count: stats.users.active || 0,
            icon: 'fe fe-user-check',
            iconClass: 'text-warning border-warning',
            progress: this.calculateProgress(stats.users.active, stats.users.total),
            progressClass: 'bg-warning'
          }
        ];

        // Prepare data for cognitive performance chart
        const cognitiveData = {
          labels: stats.categories.map((cat: any) => this.formatCategoryName(cat.category)),
          data: stats.categories.map((cat: any) => cat.average_score)
        };
        this.initCognitiveChart(cognitiveData);

        // Format recent activities
        this.recentActivities = stats.recent_activities;
      },
      error: (err: any) => this.handleError(err, 'Failed to load dashboard statistics')
    });

    // Load user activity data
    this.dashService.getUserActivities().subscribe({
      next: (response: any) => {
        this.userActivities = response.users.map((user: any) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          createdAt: user.created_at,
          lastActive: user.last_active,
          status: user.status,
          type: user.type,
          gamesPlayed: user.games_played,
          gameAvgScore: user.game_avg_score,
          lastGame: user.last_game,
          testsTaken: user.tests_taken,
          testAvgScore: user.test_avg_score,
          lastTest: user.last_test
        }));
      },
      error: (err: any) => this.handleError(err, 'Failed to load user activities')
    });

    // Load game statistics
    this.dashService.getGameStatistics(this.timeRange).subscribe({
      next: (response: any) => {
        this.gameStats = response.by_category.map((stat: any) => ({
          category: this.formatCategoryName(stat.category),
          totalPlayed: stat.total_played,
          uniqueUsers: stat.unique_users,
          averageScore: stat.average_score,
          bestScore: stat.best_score
        }));

        // Prepare data for activity chart
        const activityData = {
          labels: response.top_games.map((game: any) => game.game_type),
          series: [{
            name: 'Games Played',
            data: response.top_games.map((game: any) => game.total_played)
          }]
        };
        this.initActivityChart(activityData);
      },
      error: (err: any) => this.handleError(err, 'Failed to load game statistics')
    });

    // Load user progress data
    this.dashService.getUserProgress(this.timeRange).subscribe({
      next: (response: any) => {
        this.userProgressData = response.data;
        
        // Prepare data for user growth chart
        const growthData = {
          labels: response.data.map((item: any) => item.date),
          data: response.data.map((item: any) => item.games_played)
        };
        this.initUserGrowthChart(growthData);
        
        this.isLoading = false;
      },
      error: (err: any) => {
        this.handleError(err, 'Failed to load user progress data');
        this.isLoading = false;
      }
    });
  }

  private calculateProgress(current: number, total: number): number {
    return total > 0 ? Math.round((current / total) * 100) : 0;
  }

  private formatCategoryName(category: string): string {
    return category.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  }

  private handleError(error: any, defaultMessage: string): void {
    console.error('Dashboard error:', error);
    
    if (error.status === 401 || error.status === 403) {
      this.authService.logout();
      this.router.navigate(['/admin/login2']);
      return;
    }

    this.errorMessage = error.error?.message || defaultMessage;
  }

  private initCognitiveChart(data: { labels: string[], data: number[] }): void {
    this.destroyChart(this.cognitiveChart);
    
    const ctx = document.getElementById('cognitiveChart') as HTMLCanvasElement;
    if (!ctx) return;

    this.cognitiveChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.labels,
        datasets: [{
          label: 'Average Score',
          data: data.data,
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
              text: 'Cognitive Category'
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: 'Cognitive Performance by Category',
            font: { size: 16 }
          },
          tooltip: {
            callbacks: {
              label: (context) => `${context.dataset.label}: ${context.raw}%`
            }
          }
        }
      }
    });
  }

  private initActivityChart(data: { labels: string[], series: { name: string, data: number[] }[] }): void {
    this.destroyChart(this.activityChart);
    
    const ctx = document.getElementById('activityChart') as HTMLCanvasElement;
    if (!ctx) return;

    this.activityChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.labels,
        datasets: data.series.map(series => ({
          label: series.name,
          data: series.data,
          backgroundColor: this.generateChartColors(series.data.length),
          borderWidth: 1
        }))
      },
      options: {
        responsive: true,
        plugins: {
          title: {
            display: true,
            text: 'Top Games by Activity',
            font: { size: 16 }
          },
          legend: {
            position: 'right'
          }
        }
      }
    });
  }

  private initUserGrowthChart(data: { labels: string[], data: number[] }): void {
    this.destroyChart(this.userGrowthChart);
    
    const ctx = document.getElementById('userGrowthChart') as HTMLCanvasElement;
    if (!ctx) return;

    this.userGrowthChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [{
          label: 'Games Played',
          data: data.data,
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
              text: 'Number of Games'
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
            text: 'User Activity Over Time',
            font: { size: 16 }
          }
        }
      }
    });
  }

  private generateChartColors(count: number): string[] {
    const colors = [];
    for (let i = 0; i < count; i++) {
      const hue = (i * 360 / count) % 360;
      colors.push(`hsla(${hue}, 70%, 60%, 0.7)`);
    }
    return colors;
  }

  private destroyChart(chart: Chart | null): void {
    if (chart) {
      chart.destroy();
    }
  }

  handleSearch(searchTerm: string): void {
    // Implement search functionality
    console.log('Search initiated for:', searchTerm);
  }

  handleLogout(): void {
    this.authService.logout();
    this.router.navigate(['/admin/login2']);
  }

  refreshData(): void {
    this.loadDashboardData();
  }

  changeTimeRange(range: string): void {
    this.timeRange = range;
    this.loadDashboardData();
  }

  viewUserDetails(userId: string): void {
    this.router.navigate(['/admin/users', userId]);
  }

  ngOnDestroy(): void {
    this.destroyChart(this.cognitiveChart);
    this.destroyChart(this.activityChart);
    this.destroyChart(this.userGrowthChart);
  }
}