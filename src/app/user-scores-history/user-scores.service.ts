import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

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

  constructor(private http: HttpClient) { }

  getUserScores(userId: string): Observable<Score[]> {
    return forkJoin({
      gameStats: this.http.get<UserStats>(`${this.apiUrl}/games/user-stats/${userId}`),
      iqResults: this.http.get<IQTestResult[]>(`${this.apiUrl}/iq-test/results/${userId}`)
    }).pipe(
      map(({gameStats, iqResults}) => {
        const gameScores = Object.entries(gameStats.stats).map(([category, catStats]) => ({
          category: this.formatCategoryName(category),
          score: Math.round(catStats.average_score),
          level: this.getLevelName(catStats.average_score),
          icon: this.getCategoryIcon(category),
          color: this.getLevelColor(catStats.average_score),
          type: 'game' as const
        }));

        const iqScores = iqResults.map(result => ({
          category: this.formatIQTestName(result.test_type),
          score: result.score,
          level: this.getLevelName(result.score),
          icon: this.getIQTestIcon(result.test_type),
          color: this.getLevelColor(result.score),
          type: 'iq' as const
        }));

        return [...gameScores, ...iqScores];
      }),
      catchError(error => {
        console.error('Error loading scores:', error);
        throw error;
      })
    );
  }

  getUserHistory(userId: string): Observable<HistoryItem[]> {
    return forkJoin({
      gameHistory: this.http.get<{games: GameRecord[]}>(`${this.apiUrl}/games/history/${userId}`),
      iqHistory: this.http.get<IQTestResult[]>(`${this.apiUrl}/iq-test/history/${userId}`)
    }).pipe(
      map(({gameHistory, iqHistory}) => {
        const gameItems = gameHistory.games.map(game => ({
          date: new Date(game.timestamp).toLocaleDateString(),
          category: this.formatCategoryName(game.game_type),
          testName: game.level,
          score: `${game.score}%`,
          type: 'game' as const
        }));

        const iqItems = iqHistory.map(result => ({
          date: new Date(result.timestamp).toLocaleDateString(),
          category: this.formatIQTestName(result.test_type),
          testName: this.formatIQTestName(result.test_type),
          score: `${result.score}%`,
          type: 'iq' as const
        }));

        return [...gameItems, ...iqItems].sort((a, b) => 
          new Date(b.date).getTime() - new Date(a.date).getTime()
        );
      }),
      catchError(error => {
        console.error('Error loading history:', error);
        throw error;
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