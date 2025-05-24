import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { AuthService } from '../login/auth.service';

interface UserProfile {
  age: string | number;
  gender: string;
  specialization: string;
  joined: string;
}

interface PerformanceMetrics {
  total_games: number;
  categories: {
    [key: string]: {
      games_played: number;
      total_score: number;
      best_score: number;
      average_score: number;
      average_time: number;
    }
  };
  average_score: number;
  improvement: {
    week: number;
    average_score: number;
    games_played: number;
    categories_played: number;
  }[];
}

interface TestResults {
  average_iq: number;
  recent_tests: {
    date: string;
    type: string;
    score: number;
  }[];
}

interface StrengthsWeaknesses {
  strengths: {
    category?: string;
    type?: string;
    average_score: number;
    games_played?: number;
    count?: number;
  }[];
  weaknesses: {
    category?: string;
    type?: string;
    average_score: number;
    games_played?: number;
    count?: number;
  }[];
}

interface ReportContent {
  sections: {
    header: {
      title: string;
      subtitle: string;
      generated_at: string;
    };
    user_profile: UserProfile;
    performance: PerformanceMetrics;
    test_results: TestResults;
    strengths_weaknesses: StrengthsWeaknesses;
    action_plan: {
      recommendations: string[];
    };
    ai_analysis?: string;
    disclaimer: string;
  };
}

interface ReportResponse {
  success: boolean;
  report: {
    content: {
      sections: {
        header: any;
        user_profile: any;
        cognitive_performance: any;
        game_analysis: any;
        test_analysis: any;
        recommendations: any;
      }
    };
    type: 'ai' | 'fallback';
  };
  metrics: {
    user_profile: any;
    game_performance: any;
    test_performance: any;
    combined_analysis: any;
  };
}

@Injectable({
  providedIn: 'root'
})
export class GenerateReportService {
  private apiUrl = 'http://localhost:5000/api/users';

  constructor(private http: HttpClient, private authService: AuthService) { }

  /**
   * Generate a comprehensive cognitive performance report
   * @returns Observable with report data
   */
  generateReport(): Observable<ReportResponse> {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authService.getToken()}`
    });

    return this.http.get<ReportResponse>(
      `${this.apiUrl}/generate-report`, 
      { headers }
    ).pipe(
      catchError(error => {
        console.error('Error generating report:', error);
        return throwError(() => this.handleReportError(error));
      })
    );
  }

  /**
   * Get user's report history
   * @returns Observable with array of reports
   */
  getReportHistory(): Observable<{
    success: boolean;
    reports: {
      _id: string;
      report_date: string;
      source: string;
      version: string;
      preview: {
        title: string;
        generated_at: string;
      }
    }[]
  }> {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authService.getToken()}`
    });

    return this.http.get<{
      success: boolean;
      reports: any[]
    }>(`${this.apiUrl}/reports/history`, { headers }).pipe(
      catchError(error => {
        console.error('Error fetching report history:', error);
        return throwError(() => new Error('Failed to fetch report history. Please try again later.'));
      })
    );
  }

  /**
   * Get a specific report by ID
   * @param reportId The ID of the report to fetch
   * @returns Observable with full report data
   */
  getReportById(reportId: string): Observable<{
    success: boolean;
    report: {
      _id: string;
      user_id: string;
      report_date: string;
      content: ReportContent;
      source: string;
      version: string;
    }
  }> {
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${this.authService.getToken()}`
    });

    return this.http.get<{
      success: boolean;
      report: any
    }>(`${this.apiUrl}/reports/${reportId}`, { headers }).pipe(
      catchError(error => {
        console.error('Error fetching report:', error);
        return throwError(() => new Error(`Failed to fetch report ${reportId}. It may not exist or you may not have permission.`));
      })
    );
  }

  /**
   * Handle errors from report generation
   * @param error The error response
   * @returns Error message
   */
  private handleReportError(error: any): Error {
    if (error.error?.error) {
      return new Error(error.error.error);
    }
    if (error.status === 401) {
      return new Error('Session expired. Please log in again.');
    }
    if (error.status === 404) {
      return new Error('User data not found.');
    }
    return new Error('Failed to generate report. Please try again later.');
  }
}