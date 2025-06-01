import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserScoresService } from './user-scores.service';
import { HttpClientModule } from '@angular/common/http';
import { AuthService } from '../login/auth.service';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../patient-sidebar/patient-sidebar.component';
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

@Component({
  selector: 'app-user-scores-history',
  standalone: true,
  templateUrl: './user-scores-history.component.html',
  styleUrls: ['./user-scores-history.component.css'],
  imports: [CommonModule, HttpClientModule, FormsModule,  HeaderComponent, SidebarComponent],
})
export class UserScoresHistoryComponent implements OnInit {
  scores: Score[] = [];
  history: HistoryItem[] = [];
  currentPage = 1;
  itemsPerPage = 5;
  isLoading = true;
  error: string | null = null;
  averageScore: number | null = null;
  retryCount = 0;
  maxRetries = 2;

  constructor(
    private scoresService: UserScoresService,
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadUserData();
  }

  loadUserData(): void {
    this.isLoading = true;
    this.error = null;
    
    const currentUser = this.authService.getCurrentUser();
    
    if (!currentUser) {
      this.handleError('User not authenticated - please login');
      this.router.navigate(['/login']);
      return;
    }

    this.loadScores();
    this.loadHistory();
  }

  loadScores(): void {
    this.scoresService.getUserScores().subscribe({
      next: (scores) => {
        console.log('Scores loaded:', scores); // Debug log
        this.scores = scores;
        this.calculateAverageScore();
        this.retryCount = 0; // Reset retry count on success
      },
      error: (err) => {
        console.error('Failed to load scores:', err); // Error log
        this.handleError('Failed to load scores', err);
        if (this.retryCount < this.maxRetries) {
          this.retryCount++;
          setTimeout(() => this.loadScores(), 1000 * this.retryCount);
        }
      }
    });
  }


  loadHistory(): void {
  this.scoresService.getUserHistory().subscribe({
    next: (history) => {
      this.history = history;
      this.isLoading = false;
      this.retryCount = 0;
    },
    error: (err) => {
      if (err.status === 401) {
        this.authService.logout();
        this.router.navigate(['/login']);
        return;
      }
      
      console.error('Failed to load history', err);
      this.error = 'Failed to load history. Please try again later.';
      
      if (this.retryCount < this.maxRetries) {
        this.retryCount++;
        setTimeout(() => this.loadHistory(), 1000 * this.retryCount);
      } else {
        this.isLoading = false;
      }
    }
  });
}
  handleError(message: string, error?: any): void {
    console.error(message, error);
    this.error = message;
    this.isLoading = false;
    
    // If it's an authentication error, redirect to login
    if (error?.status === 401) {
      this.authService.logout();
      this.router.navigate(['/login']);
    }
  }

  retry(): void {
    this.retryCount = 0;
    this.loadUserData();
  }

  getGameScores(): Score[] {
    return this.scores.filter(s => s.type === 'game');
  }

  getIqScores(): Score[] {
    return this.scores.filter(s => s.type === 'iq');
  }

  hasGameScores(): boolean {
    return this.getGameScores().length > 0;
  }

  hasIqScores(): boolean {
    return this.getIqScores().length > 0;
  }

  calculateAverageScore(): void {
  try {
    if (!this.scores || this.scores.length === 0) {
      this.averageScore = null;
      return;
    }
    
    const validScores = this.scores.filter(score => 
      typeof score.score === 'number' && !isNaN(score.score)
    );
    
    if (validScores.length === 0) {
      this.averageScore = null;
      return;
    }
    
    const total = validScores.reduce((acc, score) => acc + score.score, 0);
    this.averageScore = Math.round(total / validScores.length);
    console.log('Calculated average:', this.averageScore); // Debug log
  } catch (error) {
    console.error('Error calculating average score:', error);
    this.averageScore = null;
  }
}

  get paginatedHistory() {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.history.slice(startIndex, startIndex + this.itemsPerPage);
  }

  changePage(page: number) {
    if (page >= 1 && page <= this.getTotalPages()) {
      this.currentPage = page;
    }
  }

  getTotalPages(): number {
    return Math.ceil(this.history.length / this.itemsPerPage);
  }

  getPageNumbers(): number[] {
    const totalPages = this.getTotalPages();
    if (totalPages <= 1) return [];
    
    const pages: number[] = [];
    const range = 2;
    
    pages.push(1);
    
    const startPage = Math.max(2, this.currentPage - range);
    const endPage = Math.min(totalPages - 1, this.currentPage + range);
    
    if (startPage > 2) pages.push(-1);
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    if (endPage < totalPages - 1) pages.push(-1);
    
    if (totalPages > 1) pages.push(totalPages);
    
    return pages;
  }

  get gamificationLevels() {
    return [
      { 
        name: 'Beginner', 
        minScore: 0, 
        maxScore: 49, 
        icon: 'fas fa-user', 
        color: 'success' 
      },
      { 
        name: 'Medium', 
        minScore: 50, 
        maxScore: 69, 
        icon: 'fas fa-trophy', 
        color: 'warning' 
      },
      { 
        name: 'Intermediate', 
        minScore: 70, 
        maxScore: 84, 
        icon: 'fas fa-medal', 
        color: 'primary' 
      },
      { 
        name: 'Advanced', 
        minScore: 85, 
        maxScore: 100, 
        icon: 'fas fa-star', 
        color: 'danger' 
      }
    ];
  }
}