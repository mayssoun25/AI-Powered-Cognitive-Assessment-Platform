import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '../header/header.component';
import { Chart } from 'chart.js';
import { ProfessionalSidebarComponent } from "../professional-sidebar/professional-sidebar.component";

interface DashboardStat {
  title: string;
  count: number | string;
  icon: string;
  iconClass: string;
  progress: number;
  progressClass: string;
}

interface RecentAssessment {
  patientId: number;
  type: string;
  date: string;
  score: number;
}

interface Exercise {
  type: string;
  attempts: number;
  avgScore: number;
  improvement: number;
}

interface PatientInsight {
  area: string;
  avgScore: number;
  trendIcon: string;
  trendClass: string;
  trendValue: number;
  recommendation: string;
}

declare var Morris: any;

@Component({
  selector: 'app-healthpro-dashboard',
  templateUrl: './professional-dashboard.component.html',
  styleUrls: ['./professional-dashboard.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, ProfessionalSidebarComponent]
})
export class HealthProDashboardComponent implements OnInit {
  // Dashboard statistics
  stats: DashboardStat[] = [
    {
      title: 'Active Patients',
      count: 48,
      icon: 'fe fe-users',
      iconClass: 'text-primary border-primary',
      progress: 65,
      progressClass: 'bg-primary'
    },
    {
      title: 'Assessments Completed',
      count: '287',
      icon: 'fe fe-activity',
      iconClass: 'text-success',
      progress: 75,
      progressClass: 'bg-success'
    },
    {
      title: 'Average Score',
      count: '78%',
      icon: 'fe fe-bar-chart',
      iconClass: 'text-danger border-danger',
      progress: 78,
      progressClass: 'bg-danger'
    },
    {
      title: 'Improvement Rate',
      count: '12%',
      icon: 'fe fe-trending-up',
      iconClass: 'text-warning border-warning',
      progress: 12,
      progressClass: 'bg-warning'
    }
  ];

  // Recent assessments data
  recentAssessments: RecentAssessment[] = [
    {
      patientId: 1001,
      type: 'Memory Recall',
      date: 'Today, 10:45 AM',
      score: 82
    },
    {
      patientId: 1002,
      type: 'Problem Solving',
      date: 'Today, 09:30 AM',
      score: 65
    },
    {
      patientId: 1003,
      type: 'Attention Test',
      date: 'Yesterday, 3:30 PM',
      score: 74
    },
    {
      patientId: 1004,
      type: 'Cognitive Flexibility',
      date: 'Yesterday, 2:15 PM',
      score: 88
    }
  ];

  // Exercise performance data
  exercises: Exercise[] = [
    {
      type: 'Memory Recall',
      attempts: 245,
      avgScore: 78,
      improvement: 12
    },
    {
      type: 'Problem Solving',
      attempts: 187,
      avgScore: 65,
      improvement: 8
    },
    {
      type: 'Attention Test',
      attempts: 156,
      avgScore: 72,
      improvement: 5
    }
  ];

  // Patient insights data
  patientInsights: PatientInsight[] = [
    {
      area: 'Memory',
      avgScore: 78,
      trendIcon: 'fe fe-trending-up',
      trendClass: 'text-success',
      trendValue: 12,
      recommendation: 'Continue memory exercises, introduce new patterns'
    },
    {
      area: 'Problem Solving',
      avgScore: 65,
      trendIcon: 'fe fe-trending-up',
      trendClass: 'text-success',
      trendValue: 8,
      recommendation: 'Focus on complex problem sets, gradual difficulty increase'
    },
    {
      area: 'Attention',
      avgScore: 72,
      trendIcon: 'fe fe-trending-down',
      trendClass: 'text-danger',
      trendValue: 3,
      recommendation: 'Incorporate more attention-focused exercises'
    }
  ];

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.initCharts();
  }

  private initCharts(): void {
    this.initMorrisCharts();
    this.initChartJS();
  }

  handleSearch(searchTerm: string): void {
    console.log('Search initiated for:', searchTerm);
    // Implement search functionality
  }

  handleLogout(): void {
    console.log('Logging out...');
    this.router.navigate(['/healthpro/login']);
  }

  getScoreBadgeClass(score: number): string {
    if (score >= 80) return 'badge-success';
    if (score >= 60) return 'badge-warning';
    return 'badge-danger';
  }

  private initChartJS(): void {
    // Cognitive Performance Chart
    const cognitiveCtx = document.getElementById('cognitiveChart') as HTMLCanvasElement;
    if (cognitiveCtx) {
      new Chart(cognitiveCtx, {
        type: 'bar',
        data: {
          labels: ['Memory', 'Problem Solving', 'Attention', 'Flexibility'],
          datasets: [{
            label: 'Average Score',
            data: [78, 65, 72, 69],
            backgroundColor: 'rgba(54, 162, 235, 0.5)'
          }]
        },
        options: { responsive: true }
      });
    }

    // Progress Chart
    const progressCtx = document.getElementById('progressChart') as HTMLCanvasElement;
    if (progressCtx) {
      new Chart(progressCtx, {
        type: 'line',
        data: {
          labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
          datasets: [{
            label: 'Average Score',
            data: [62, 68, 71, 75],
            borderColor: 'rgba(75, 192, 192, 1)',
            fill: false
          }]
        },
        options: { responsive: true }
      });
    }
  }

  private initMorrisCharts(): void {
    // Area Chart - Patient Activity
    this.initChart({
      element: 'morrisArea',
      type: 'Area',
      data: [
        { period: 'Mon', value: 12 },
        { period: 'Tue', value: 18 },
        { period: 'Wed', value: 15 },
        { period: 'Thu', value: 22 },
        { period: 'Fri', value: 19 },
        { period: 'Sat', value: 8 },
        { period: 'Sun', value: 5 }
      ],
      xkey: 'period',
      ykeys: ['value'],
      labels: ['Active Patients']
    });

    // Line Chart - Assessment Completion
    this.initChart({
      element: 'morrisLine',
      type: 'Line',
      data: [
        { month: 'Jan', value: 45 },
        { month: 'Feb', value: 52 },
        { month: 'Mar', value: 60 },
        { month: 'Apr', value: 65 },
        { month: 'May', value: 72 },
        { month: 'Jun', value: 68 }
      ],
      xkey: 'month',
      ykeys: ['value'],
      labels: ['Assessments']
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