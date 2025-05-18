import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { Chart } from 'chart.js';

interface DashboardStat {
  title: string;
  count: number | string;
  icon: string;
  iconClass: string;
  progress: number;
  progressClass: string;

}

declare var Morris: any;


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

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, SidebarComponent]
})
export class DashboardComponent implements OnInit {
  // Dashboard statistics
  stats: DashboardStat[] = [
    {
      title: 'Total Users',
      count: 245,
      icon: 'fe fe-users',
      iconClass: 'text-primary border-primary',
      progress: 65,
      progressClass: 'bg-primary'
    },
    {
      title: 'Tests Completed',
      count: '1,287',
      icon: 'fe fe-activity',
      iconClass: 'text-success',
      progress: 75,
      progressClass: 'bg-success'
    },
    {
      title: 'Badges Awarded',
      count: 563,
      icon: 'fe fe-award',
      iconClass: 'text-danger border-danger',
      progress: 45,
      progressClass: 'bg-danger'
    },
    {
      title: 'Average Improvement',
      count: '78%',
      icon: 'fe fe-trending-up',
      iconClass: 'text-warning border-warning',
      progress: 78,
      progressClass: 'bg-warning'
    }
  ];



  // Recent users data
  recentUsers: RecentUser[] = [
    {
      name: 'Jean Dupont',
      email: 'jean.dupont@example.com',
      avatar: 'assets/dash/images/male-silhouette.jpg',
      lastActive: 'Today, 10:45 AM',
      badges: [
        { name: 'Memory Master', color: 'primary' },
        { name: 'Quick Thinker', color: 'success' }
      ]
    },
    {
      name: 'Marie Lambert',
      email: 'marie.lambert@example.com',
      avatar: 'assets/dash/images/male-silhouette.jpg',
      lastActive: 'Yesterday, 3:30 PM',
      badges: [
        { name: 'Problem Solver', color: 'warning' }
      ]
    },
    // Add more users as needed
  ];

  // Exercise performance data
  exercises: Exercise[] = [
    {
      type: 'Memory Recall',
      attempts: 1245,
      avgScore: 78,
      improvement: 12
    },
    {
      type: 'Problem Solving',
      attempts: 987,
      avgScore: 65,
      improvement: 8
    },
    // Add more exercises as needed
  ];

  // Badges data
  badges: Badge[] = [
    {
      name: 'Memory Master',
      description: 'Exceptional memory performance',
      usersEarned: 143,
      criteria: 'Score ≥90% on memory tests',
      color: 'primary'
    },
    {
      name: 'Visual-Spatial Intelligence Master',
      description: 'Fast problem solving skills',
      usersEarned: 98,
      criteria: 'Complete puzzles in top 10% speed',
      color: 'success'
    },
    // Add more badges as needed
  ];

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.initCharts();
  }

   private initCharts(): void {
    console.log('Initializing charts...');
    // Chart initialization logic
  }

  handleSearch(searchTerm: string): void {
    console.log('Search initiated for:', searchTerm);
    // Implement search functionality
  }

private initChartJS(): void {
  const ctx = document.getElementById('cognitiveChart') as HTMLCanvasElement;
  if (ctx) {
    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Memory', 'Problem Solving', 'Attention', 'Flexibility'],
        datasets: [{
          label: 'Average Score',
          data: [85, 72, 68, 79],
          backgroundColor: 'rgba(54, 162, 235, 0.5)'
        }]
      },
      options: { responsive: true }
    });
  }
}


    handleLogout(): void {
    console.log('Logging out...');
    this.router.navigate(['/admin/login']);
  }

  private initCognitiveChart(): void {
  }

  private initProgressChart(): void {
    // Initialize user progress chart
 }


 private initMorrisCharts(): void {
  // Area Chart
  this.initChart({
    element: 'morrisArea',
    type: 'Area',
    data: [
      { period: '2023 Q1', value1: 10, value2: 20 },
      { period: '2023 Q2', value1: 15, value2: 25 }
    ],
    xkey: 'period',
    ykeys: ['value1', 'value2'],
    labels: ['Series A', 'Series B']
  });

  // Line Chart
  this.initChart({
    element: 'morrisLine',
    type: 'Line',
    data: [
      { year: '2020', value: 20 },
      { year: '2021', value: 35 },
      { year: '2022', value: 45 }
    ],
    xkey: 'year',
    ykeys: ['value'],
    labels: ['Users']
  });
}

private initChart(config: {
  element: string;
  type: 'Area' | 'Line' | 'Bar' | 'Donut';
  data: any[];
  xkey: string;
  ykeys: string[];
  labels: string[];
}): void {
  setTimeout(() => {
    const element = document.getElementById(config.element);
    if (!element) {
      console.error(`Element #${config.element} not found`);
      return;
    }

    try {
      new Morris[config.type]({
        element: config.element,
        data: config.data,
        xkey: config.xkey,
        ykeys: config.ykeys,
        labels: config.labels,
        resize: true
      });
    } catch (error) {
      console.error(`Error initializing Morris ${config.type} Chart:`, error);
    }
  });
}


}