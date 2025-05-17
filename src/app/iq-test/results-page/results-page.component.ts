import { Component, EventEmitter, Inject, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IqTestService } from '../iq-test.service'; 
import { AuthService } from '../../login/auth.service'; 

@Component({
  selector: 'app-results',
  templateUrl: './results-page.component.html',
  styleUrls: ['./results-page.component.css'],
  imports: [CommonModule, FormsModule],
  standalone: true 
})
export class ResultsComponent {
  @Input() score: number = 0;
  @Input() testType: string = '';
  @Input() totalQuestions: number = 0; 
  @Output() retryTest = new EventEmitter<void>();
  @Output() newTest = new EventEmitter<void>();

  testHistory: any[] = []; 
  testStats: any[] = [];
  isLoading = false;
  error: string | null = null;
  isLoadingHistory = false;
  historyError: string | null = null;

  constructor(
    private iqTestService: IqTestService,
    @Inject(AuthService) private authService: AuthService
  ) {}

  ngOnInit(): void {
    if (this.testType) {
      this.saveCurrentTestResult(); 
      this.loadTestData();
    }
  }

   private saveCurrentTestResult(): void {
      if (!this.authService.isAuthenticated()) {
    console.warn('Not authenticated - skipping save');
    return;
  }
    console.log('Attempting to save test result:', {
      test_type: this.testType,
      score: this.score
    });

    this.iqTestService.saveTestResult({
      test_type: this.testType,
      score: this.score,
      details: {
        totalQuestions: this.totalQuestions,
        timestamp: new Date().toISOString()
      }
    }).subscribe({
      next: (response) => {
        if (response.success) {
          console.log('Test result saved successfully:', response.record_id);
        } else {
          console.warn('Failed to save test result:', response.error);
        }
      },
      error: (err) => {
        console.error('Error saving test result:', err);
      }
    });
  }

  loadTestData(): void {
    console.log('Loading data for test type:', this.testType);
    this.isLoading = true;
    this.isLoadingHistory = true;
    this.error = null;
    this.historyError = null;

    // Optional: Add authentication check if needed
    if (this.authService && typeof this.authService.isAuthenticated === 'function') {
      if (!this.authService.isAuthenticated()) {
        console.warn('User not authenticated - loading basic results');
        this.loadUnauthenticatedData();
        return;
      }
    }

    this.iqTestService.getTestHistory().subscribe({
      next: (history) => {
        console.log('Full history:', history);
        this.testHistory = (history || [])
          .filter((item: any) => {
            const matches = item.test_type?.toLowerCase() === this.testType?.toLowerCase();
            console.log(`Item ${item.test_type} matches ${this.testType}?`, matches);
            return matches;
          })
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        
        console.log('Filtered history:', this.testHistory);

        this.loadTestStats();
        this.isLoadingHistory = false;
      },
      error: (err) => {
        console.error('History error:', err);
        this.historyError = 'Failed to load test history';
        this.isLoadingHistory = false;
        this.loadTestStats(); // Try to load stats even if history fails
      }
    });
  }

  loadUnauthenticatedData(): void {
    this.testHistory = [];
    this.loadTestStats();
    this.isLoading = false;
    this.isLoadingHistory = false;
  }

  loadTestStats(): void {
    this.iqTestService.getTestResults().subscribe({
      next: (results) => {
        console.log('Full results:', results);
        this.testStats = (results || []).filter((stat: any) => 
          stat.test_type?.toLowerCase() === this.testType?.toLowerCase()
        );
        console.log('Filtered stats:', this.testStats);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Results error:', err);
        this.error = 'Failed to load test statistics';
        this.isLoading = false;
      }
    });
  }

  getScoreMessage(): string {
    if (this.score >= 90) return 'Excellent! You have exceptional skills.';
    if (this.score >= 75) return 'Great job! Above average performance.';
    if (this.score >= 50) return 'Good effort! Average performance.';
    return 'Keep practicing! You can improve.';
  }

  getScoreClass(): string {
    if (this.score >= 90) return 'excellent';
    if (this.score >= 75) return 'good';
    if (this.score >= 50) return 'average';
    return 'poor';
  }

  getScoreClassForHistory(score: number): string {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 50) return 'average';
    return 'poor';
  }

  getTestTypeName(type: string): string {
    const typeNames: Record<string, string> = {
      logical: 'Logical Reasoning',
      numerical: 'Numerical Reasoning',
      memory: 'Memory & Attention'
    };
    return typeNames[type] || type;
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  testAuthFlow(): void {
    if (!this.authService) {
      console.warn('AuthService not available');
      return;
    }
    
    console.log('Current token:', this.authService.getToken());
    this.authService.verifyToken().subscribe({
      next: (isValid: any) => {
        console.log('Token is valid:', isValid);
        if (!isValid) {
          this.authService.refreshToken().subscribe({
            next: () => console.log('Token refreshed successfully'),
            error: (err: any) => console.error('Refresh failed:', err)
          });
        }
      },
      error: (err: any) => console.error('Verification failed:', err)
    });
  }
}