import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-results',
  templateUrl: './results-page.component.html',
  styleUrls: ['./results-page.component.css'],
  imports: [CommonModule, FormsModule],
})
export class ResultsComponent {
  @Input() score: number = 0;
  @Input() testType: string = '';
  @Input() totalQuestions: number = 0; 
  @Output() retryTest = new EventEmitter<void>();
  @Output() newTest = new EventEmitter<void>();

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

  getTestTypeName(type: string): string {
    const typeNames: Record<string, string> = {
      logical: 'Logical Reasoning',
      numerical: 'Numerical Reasoning',
      memory: 'Memory & Attention'
    };
    return typeNames[type] || 'IQ Test';
  }
}