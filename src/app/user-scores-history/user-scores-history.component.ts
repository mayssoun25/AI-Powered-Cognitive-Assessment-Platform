import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-user-scores-history',
  templateUrl: './user-scores-history.component.html',
  styleUrls: ['./user-scores-history.component.css'],
  imports: [CommonModule]
})
export class UserScoresHistoryComponent implements OnInit {
  scores = [
    { category: 'Memory', score: 70, level: 'Intermediate', icon: 'brain', color: 'primary' },
    { category: 'Speed', score: 40, level: 'Medium', icon: 'tachometer-alt', color: 'warning' },
    { category: 'Problem-Solving', score: 30, level: 'Weak', icon: 'puzzle-piece', color: 'danger' },
    { category: 'Attention', score: 90, level: 'Advanced', icon: 'eye', color: 'success' }
  ];

  history = [
    { date: '26/04/2025', category: 'Memory', game: 'Flip Cards', score: '50%' },
    { date: '25/04/2025', category: 'Speed', game: 'Reaction Test', score: '65%' },
    { date: '24/04/2025', category: 'Problem-Solving', game: 'Puzzle Challenge', score: '30%' },
    { date: '23/04/2025', category: 'Attention', game: 'Spot the Difference', score: '85%' }
  ];

  currentPage = 1;
  itemsPerPage = 5;

  constructor() { }

  ngOnInit(): void {
    console.log('History:', this.history); // Check if history has data
    console.log('Average Score:', this.averageScore); // Check average score
    console.log('Gamification Levels:', this.gamificationLevels); // Check gamification levels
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
    const pages: number[] = [];

    // Always show first page
    if (totalPages > 1) pages.push(1);

    // Show pages around current page
    const startPage = Math.max(2, this.currentPage - 1);
    const endPage = Math.min(totalPages - 1, this.currentPage + 1);

    for (let i = startPage; i <= endPage; i++) {
      if (i > 1 && i < totalPages) {
        pages.push(i);
      }
    }

    // Always show last page
    if (totalPages > 1) {
      pages.push(totalPages);
    }

    console.log('Page Numbers:', pages); // Log pages for debugging
    return pages;
  }

  // Updates the gamification level based on score
  getGamificationLevel(score: number) {
    if (score >= 85) {
      return { name: 'Advanced', minScore: 85, maxScore: 100, icon: 'fas fa-star', color: 'danger' };
    } else if (score >= 70) {
      return { name: 'Intermediate', minScore: 70, maxScore: 84, icon: 'fas fa-medal', color: 'primary' };
    } else if (score >= 50) {
      return { name: 'Medium', minScore: 50, maxScore: 69, icon: 'fas fa-trophy', color: 'warning' };
    } else {
      return { name: 'Beginner', minScore: 0, maxScore: 49, icon: 'fas fa-user', color: 'success' };
    }
  }

  // Color logic based on level
  getLevelColor(score: number): string {
    const level = this.getGamificationLevel(score);
    return level.color;
  }

  get averageScore(): number {
    const totalScore = this.scores.reduce((acc, score) => acc + score.score, 0);
    return totalScore / this.scores.length;
  }

  get gamificationLevels() {
    if (this.averageScore) {
      return this.scores.map(score => this.getGamificationLevel(score.score));
    }
    return [];
  }
}
