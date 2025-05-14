import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserScoresService } from './user-scores.service';
import { HttpClientModule } from '@angular/common/http';
import { AuthService } from '../login/auth.service';
import { FormsModule } from '@angular/forms';
import { NgModel } from '@angular/forms';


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
  imports: [CommonModule, HttpClientModule, FormsModule]
})
export class UserScoresHistoryComponent implements OnInit {
  scores: Score[] = [];
  history: HistoryItem[] = [];
  currentPage = 1;
  itemsPerPage = 5;
  isLoading = true;
  error: string | null = null;
  averageScore: number | null = null;

  constructor(
    private scoresService: UserScoresService,
    private authService: AuthService
  ) { }

  ngOnInit(): void {
    this.loadUserData();
  }

 loadUserData(): void {
  // Get the current user object
  const currentUser = this.authService.getCurrentUser();
  
  if (!currentUser || !currentUser.id) {
    this.error = 'User not authenticated';
    this.isLoading = false;
    return;
  }

  const userId = currentUser.id;

  // Load scores data
  this.scoresService.getUserScores(userId).subscribe({
    next: (scores) => {
      this.scores = scores;
      this.calculateAverageScore();
    },
    error: (err) => {
      console.error('Error loading scores:', err);
      this.error = 'Failed to load scores';
      this.isLoading = false;
    }
  });

  // Load history data
  this.scoresService.getUserHistory(userId).subscribe({
    next: (history) => {
      this.history = history;
      this.isLoading = false;
    },
    error: (err) => {
      console.error('Error loading history:', err);
      this.error = 'Failed to load history';
      this.isLoading = false;
    }
  });
}

// Add these methods to your component class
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
      if (this.scores.length > 0) {
        const total = this.scores.reduce((acc, score) => acc + score.score, 0);
        this.averageScore = Math.round(total / this.scores.length);
      } else {
        this.averageScore = null;
      }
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