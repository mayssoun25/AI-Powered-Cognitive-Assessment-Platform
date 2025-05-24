import { Component } from '@angular/core';
import { GenerateReportService } from '../generate-report/generate-report.service';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';
import { MatListModule } from '@angular/material/list';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-report',
  templateUrl: './generate-report.component.html',
  styleUrls: ['./generate-report.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatListModule,
    MatTabsModule,
    MatButtonModule,
    MatCardModule,
    MatTableModule,
    MatTooltipModule,
    HeaderComponent,
    FooterComponent
  ],
  providers: [DatePipe]
})
export class ReportComponent {
  isLoading = false;
  error: string | null = null;
  activeTabIndex = 0;
  
  reportData: {
    rawData?: any;
    sections?: any;
    metrics?: any;
    strengthsWeaknesses?: any;
    actionPlan?: string[];
  } = {};

  constructor(
    private reportService: GenerateReportService,
    private datePipe: DatePipe
  ) {}

  generateReport() {
    this.isLoading = true;
    this.error = null;
    
    this.reportService.generateReport().subscribe({
      next: (response) => {
        this.processReportResponse(response);
        this.isLoading = false;
      },
      error: (err) => {
        this.error = err.message || 'Failed to generate report';
        this.isLoading = false;
      }
    });
  }

  private processReportResponse(response: any) {
    this.reportData = {
      rawData: response,
      sections: this.formatReportSections(response.report?.content?.sections),
      metrics: this.formatMetrics(response.metrics),
      strengthsWeaknesses: this.formatStrengthsWeaknesses(response.metrics?.strengths_weaknesses),
      actionPlan: response.report?.content?.sections?.action_plan?.recommendations || []
    };
  }

  private formatReportSections(sections: any) {
    if (!sections) return null;
    
    return {
      header: {
        ...sections.header,
        generated_at: this.formatDate(sections.header?.generated_at)
      },
      userProfile: this.formatUserProfile(sections.user_profile),
      performance: this.formatPerformance(sections.performance),
      testResults: this.formatTestResults(sections.test_results),
      aiAnalysis: sections.ai_analysis,
      disclaimer: sections.disclaimer
    };
  }

  private formatMetrics(metrics: any) {
    if (!metrics) return null;
    
    return {
      userProfile: this.formatUserProfile(metrics.user_profile),
      performance: this.formatPerformance(metrics.performance),
      tests: this.formatTestResults(metrics.tests)
    };
  }

  private formatStrengthsWeaknesses(data: any) {
    if (!data) return { strengths: [], weaknesses: [] };
    
    return {
      strengths: (data.strengths || []).map((item: any) => ({
        ...item,
        name: item.category || item.type || 'Unknown',
        icon: this.getStrengthWeaknessIcon(item)
      })),
      weaknesses: (data.weaknesses || []).map((item: any) => ({
        ...item,
        name: item.category || item.type || 'Unknown',
        icon: this.getStrengthWeaknessIcon(item),
        tip: this.getImprovementTip(item)
      }))
    };
  }

  private formatUserProfile(profile: any) {
  if (!profile) return [];
  return [
    { label: 'Age', value: profile.age || 'N/A', icon: 'calendar_today' },
    { label: 'Gender', value: profile.gender || 'N/A', icon: 'person' },
    { label: 'Specialization', value: profile.specialization || 'N/A', icon: 'school' },
    { 
      label: 'Member Since', 
      value: this.formatDate(profile.joined), 
      icon: 'event' 
    }
  ];
}

  private formatPerformance(performance: any) {
    if (!performance) return { totalGames: 0, categories: [], trends: [] };
    
    return {
      totalGames: performance.total_games || 0,
      averageScore: performance.average_score || 0,
      categories: Object.entries(performance.categories || {}).map(([category, data]: any) => ({
        name: this.formatCategoryName(category),
        gamesPlayed: data.games_played || 0,
        averageScore: Math.round(data.average_score) || 0,
        bestScore: data.best_score || 0,
        averageTime: data.average_time ? `${Math.round(data.average_time)}s` : 'N/A',
        icon: this.getCategoryIcon(category)
      })),
      trends: (performance.improvement || []).map((trend: any) => ({
        ...trend,
        weekLabel: `Week ${trend.week}`,
        scorePercentage: `${Math.round(trend.average_score)}%`
      }))
    };
  }

  private formatTestResults(results: any) {
  if (!results) return { averageScore: 0, recentTests: [] };
  
  return {
    averageScore: Math.round(results.average_iq) || 0,
    recentTests: (results.recent_tests || []).map((test: any) => ({
      date: test.date ? this.formatDate(test.date) : 'Not available',
      type: this.formatTestType(test.type),
      score: test.score || 0,
      icon: this.getTestIcon(test.type)
    }))
  };
}

private formatDate(dateString: string | Date): string {
  // Handle null/undefined/'N/A' cases first
  if (!dateString || dateString === 'N/A') {
    return 'Not available';
  }
  
  // Handle Date objects
  if (dateString instanceof Date) {
    return this.datePipe.transform(dateString, 'mediumDate') ?? 'Not available';
  }
  
  // Handle string dates
  try {
    // Try parsing ISO strings first
    if (typeof dateString === 'string' && dateString.match(/^\d{4}-\d{2}-\d{2}/)) {
      const parsedDate = new Date(dateString);
      if (!isNaN(parsedDate.getTime())) {
        return this.datePipe.transform(parsedDate, 'mediumDate') ?? 'Not available';
      }
    }
    const parsedDate = new Date(dateString);
    if (!isNaN(parsedDate.getTime())) {
      return this.datePipe.transform(parsedDate, 'mediumDate') ?? 'Not available';
    }
  } catch (e) {
    console.warn('Could not parse date:', dateString, e);
  }
  
  return 'Not available';
}

  private formatCategoryName(category: string): string {
    return category.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  }

  private formatTestType(type: string): string {
    const typeMap: Record<string, string> = {
      numerical: 'Numerical Reasoning',
      memory: 'Memory',
      verbal: 'Verbal',
      logical: 'Logical',
      spatial: 'Spatial'
    };
    return typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1);
  }

  private getCategoryIcon(category: string): string {
    const icons: Record<string, string> = {
      memory: '🧠',
      attention: '👀',
      problem_solving: '💡',
      speed: '⚡',
      verbal: '🗣️',
      numerical: '🔢'
    };
    return icons[category] || '📊';
  }

  private getTestIcon(type: string): string {
    const icons: Record<string, string> = {
      numerical: 'calculate',
      memory: 'memory',
      verbal: 'record_voice_over',
      logical: 'psychology',
      spatial: '360'
    };
    return icons[type] || 'quiz';
  }

  private getStrengthWeaknessIcon(item: any): string {
    if (item.category?.includes('memory')) return '🧠';
    if (item.category?.includes('attention')) return '👀';
    if (item.type?.includes('cognitive')) return '🧪';
    return item.category ? '🎯' : '📝';
  }

  private getImprovementTip(item: any): string {
    if (item.category?.includes('memory')) return 'Try memory card games daily';
    if (item.category?.includes('attention')) return 'Practice focus exercises for 10 minutes daily';
    if (item.type?.includes('cognitive')) return 'Review wrong answers weekly';
    return 'Practice more in this area';
  }
}