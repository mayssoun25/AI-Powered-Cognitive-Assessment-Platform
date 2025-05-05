import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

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

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule]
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
    // Initialize charts here
    this.initCharts();
  }

  private initCharts(): void {
    // Morris Area Chart
    // You'll need to implement this based on your chart library
    console.log('Initializing charts...');
    
    // Chart.js initialization would go here
    // Example:
    // this.initCognitiveChart();
    // this.initProgressChart();
  }

  handleSearch(event: Event): void {
    event.preventDefault();
    // Implement search functionality
    console.log('Search initiated');
  }

  logout(): void {
    // Implement logout logic
    console.log('Logging out...');
    this.router.navigate(['/admin/login']);
  }

  // Additional methods for chart initialization
  private initCognitiveChart(): void {
    // Initialize cognitive performance chart
  }

  private initProgressChart(): void {
    // Initialize user progress chart
 }


 ngAfterViewInit() {
   (window as any).Morris.Area({
     element: 'morris-area-chart',
     data: [
       { period: '2023 Q1', value1: 10, value2: 20 },
       { period: '2023 Q2', value1: 15, value2: 25 },
       { period: '2023 Q3', value1: 20, value2: 30 }
     ],
     xkey: '...',
     ykeys: ['...'],
     labels: ['...']
   });
 }

}