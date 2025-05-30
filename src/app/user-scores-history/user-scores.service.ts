import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError, filter } from 'rxjs/operators';
import { AuthService } from '../login/auth.service';

interface Score {
  category: string;
  score: number;
  level?: string;
  icon?: string;
  color?: string;
  type: 'game' | 'iq';
}

interface HistoryItem {
  date: string;
  category: string;
  testName: string;
  score: string;
  type: 'game' | 'iq';
}

interface GameRecord {
  _id: string;
  game_type: string;
  level: string;
  score: number;
  timestamp: string;
  details?: any;
}

interface IQTestResult {
  _id: string;
  test_type: string;
  score: number;
  timestamp: string;
  details?: any;
}

interface UserStats {
  total_score: number;
  games_played: number;
  best_scores: { [key: string]: number };
  stats: {
    [category: string]: {
      games_played: number;
      total_score: number;
      average_score: number;
    }
  };
}

@Injectable({
  providedIn: 'root'
})
export class UserScoresService {
  private apiUrl = 'http://localhost:5000/api';

  constructor(private http: HttpClient,
              private authService: AuthService
  ) { }
 private getAuthHeaders(): { headers: HttpHeaders } {
    const token = this.authService.getToken();
    if (!token) {
      throw new Error('No authentication token available');
    }
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      })
    };
  }

getUserScores(): Observable<Score[]> {
  return forkJoin({
    gameStats: this.http.get<any>(`${this.apiUrl}/games/user-stats`, this.getAuthHeaders()),
    iqResults: this.http.get<any>(`${this.apiUrl}/iqtest/test_results`, this.getAuthHeaders())
  }).pipe(
    map(({gameStats, iqResults}) => {
            console.log('IQ Test Results:', iqResults); // Add this line for debugging

      const stats = gameStats.stats || {};
      
      // Process game scores (raw values)
      const gameScores = Object.entries(stats).map(([category, catStats]: [string, any]) => ({
        category: this.formatCategoryName(category),
        score: Math.round(catStats.average_score || 0), // Raw score
        level: this.getLevelName(catStats.average_score || 0),
        icon: this.getCategoryIcon(category),
        color: this.getLevelColor(catStats.average_score || 0),
        type: 'game' as const
      }));

      // Process IQ scores (raw values)
       const iqScores = (iqResults.results || []).map((result: { test_type: string; average_score: any; score: any; }) => ({
        category: this.formatIQTestName(result.test_type),
        score: result.average_score || result.score || 0, // Handle both formats
        level: this.getLevelName(result.average_score || result.score || 0),
        icon: this.getIQTestIcon(result.test_type),
        color: this.getLevelColor(result.average_score || result.score || 0),
        type: 'iq' as const
      }));
        return [...gameScores, ...iqScores];
      }),
      catchError(error => {
        console.error('Error loading scores:', error);
        return of([]); // Return empty array instead of throwing error
      })
    );
  }

   private getValidNumber(value: any, defaultValue: number = 0): number {
    // Convert to number and handle NaN/undefined/null cases
    const num = Number(value);
    return isNaN(num) ? defaultValue : num;
  }

  getUserHistory(): Observable<HistoryItem[]> {
  return forkJoin({
    gameHistory: this.http.get<any>(`${this.apiUrl}/games/history`, this.getAuthHeaders()),
    iqHistory: this.http.get<any>(`${this.apiUrl}/iqtest/history`, this.getAuthHeaders())
  }).pipe(
    map(({gameHistory, iqHistory}) => {
      // Process game history (raw scores)
      const gameItems = (Array.isArray(gameHistory?.games) )? gameHistory.games.map((game: { timestamp: string | number | Date; game_type: string; level: any; score: any; }) => ({
        date: game?.timestamp ? new Date(game.timestamp).toLocaleDateString() : 'N/A',
        category: this.formatCategoryName(game?.game_type),
        testName: game?.level || 'Unknown',
        score: String(game?.score || 0), // Raw score as string
        type: 'game' as const
      })) : [];

      // Process IQ history (raw scores)
      const iqResults = Array.isArray(iqHistory) ? iqHistory : 
                       (iqHistory?.results && Array.isArray(iqHistory.results)) ? iqHistory.results : [];

      const iqItems = iqResults.map((result: any) => ({
        date: result?.timestamp ? new Date(result.timestamp).toLocaleDateString() : 'N/A',
        category: this.formatIQTestName(result?.test_type),
        testName: this.formatIQTestName(result?.test_type),
        score: String(result?.score || 0), // Raw score as string
        type: 'iq' as const
      }));

      return [...gameItems, ...iqItems].sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );
    })
  );
}

  private formatCategoryName(category: string): string {
    const nameMap: {[key: string]: string} = {
      'memory': 'Memory',
      'attention': 'Attention',
      'problem_solving': 'Problem-Solving',
      'speed': 'Speed'
    };
    return nameMap[category] || category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  private formatIQTestName(testType: string): string {
    const nameMap: {[key: string]: string} = {
      'logical': 'Logical Reasoning',
      'numerical': 'Numerical Ability',
      'memory': 'Memory Test',
      'verbal': 'Verbal Comprehension'
    };
    return nameMap[testType] || testType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  private getLevelName(score: number): string {
    if (score >= 85) return 'Advanced';
    if (score >= 70) return 'Intermediate';
    if (score >= 50) return 'Medium';
    return 'Beginner';
  }

  private getCategoryIcon(category: string): string {
    const icons: {[key: string]: string} = {
      'memory': 'brain',
      'attention': 'eye',
      'problem_solving': 'puzzle-piece',
      'speed': 'tachometer-alt'
    };
    return icons[category] || 'question-circle';
  }

  private getIQTestIcon(testType: string): string {
    const icons: {[key: string]: string} = {
      'logical': 'chess',
      'numerical': 'calculator',
      'memory': 'brain',
      'verbal': 'language'
    };
    return icons[testType] || 'question-circle';
  }

  private getLevelColor(score: number): string {
    if (score >= 85) return 'danger';
    if (score >= 70) return 'primary';
    if (score >= 50) return 'warning';
    return 'success';
  }
}