import { Component, EventEmitter, Input, Output, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { IqTestService } from '../iq-test.service';
import { TestCategory, Difficulty, IQQuestion } from '../iq-test.interfaces';
import { map, catchError, tap } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Component({
  selector: 'app-test-page',
  templateUrl: './test-page.component.html',
  styleUrls: ['./test-page.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule]
})
export class TestPageComponent implements OnInit, OnDestroy {
  @Input() testType: TestCategory = 'logical';
  @Output() testCompleted = new EventEmitter<number>();
  @Output() cancelTest = new EventEmitter<void>();

  // Component state
  memorizationPhase = false;
  memorizationTimer: any;
  memorizationTime = 5000; // 5 seconds for memorization
  showMemorizationContent = false; // Fixed variable name (was showMemorization_content)
  currentTestIndex = 0;
  currentTest: IQQuestion | null = null;
  selectedOption = '';
  isCorrect: boolean | null = null;
  testStarted = true;
  isTestCompleted = false;
  score = 0;
  totalQuestions = 0;
  showNextButton = false;
  allQuestions: IQQuestion[] = [];
  loading = true;
  error = '';

  constructor(private iqTestService: IqTestService) {}
  ngOnDestroy(): void {
    // Clear any active timers to prevent memory leaks
    if (this.memorizationTimer) {
      clearTimeout(this.memorizationTimer);
      this.memorizationTimer = null;
    }
    
    // Clean up any other resources if needed
  }

  ngOnInit() {
    this.loadQuestions();
  }

  loadQuestions() {
    this.loading = true;
    this.error = '';
    
    console.log(`Fetching questions for type: ${this.testType}`);
    
    this.iqTestService.getQuestions(this.testType).subscribe({
      next: (response: any) => {
        console.log('API Response:', response);
        
        if (!response?.questions?.length || response.questions.length < 16) {
          this.error = 'Not enough questions available for this test type';
          this.allQuestions = [];
        } else {
          this.allQuestions = response.questions;
          this.initializeTest();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading questions:', err);
        this.error = err.message || 'Failed to load questions. Please check your connection.';
        this.loading = false;
        this.allQuestions = [];
      }
    });
  }

  initializeTest() {
    this.totalQuestions = this.allQuestions.length;
    this.currentTestIndex = 0;
    this.score = 0;
    this.loadCurrentQuestion();
  }

  loadCurrentQuestion(): void {
    if (this.currentTestIndex >= this.allQuestions.length) {
      this.completeTest();
      return;
    }

    this.currentTest = this.allQuestions[this.currentTestIndex];
    this.selectedOption = '';
    this.isCorrect = null;
    this.showNextButton = false;

    const memorizationContent = this.currentTest?.memorization_content;
    this.memorizationPhase = !!memorizationContent;
    this.showMemorizationContent = !!memorizationContent;

    if (memorizationContent) {
      this.startMemorizationPhase();
    }
  }

  startMemorizationPhase(): void {
    this.memorizationPhase = true;
    this.showMemorizationContent = true;
    this.memorizationTimer = setTimeout(() => {
      this.showMemorizationContent = false;
    }, this.memorizationTime);
  }

  skipMemorization(): void {
    clearTimeout(this.memorizationTimer);
    this.showMemorizationContent = false;
    this.memorizationPhase = false;
  }

  nextTest(): void {
    clearTimeout(this.memorizationTimer);
    this.showNextButton = false;
    this.isCorrect = null;
    this.selectedOption = '';
    this.memorizationPhase = false;

    if (this.currentTestIndex < this.totalQuestions - 1) {
      this.currentTestIndex++;
      this.loadCurrentQuestion();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      this.completeTest();
    }
  }

  previousTest(): void {
    if (this.currentTestIndex <= 0) return;

    clearTimeout(this.memorizationTimer);
    this.currentTestIndex--;
    this.loadCurrentQuestion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  selectAnswer(option: string): void {
    this.selectedOption = option;
  }

  submitAnswer(): void {
    if (!this.selectedOption || !this.currentTest) return;
    
    this.isCorrect = this.selectedOption === this.currentTest.correct_answer;
    if (this.isCorrect) this.score++;
    this.showNextButton = true;
    
    setTimeout(() => {
      const feedbackSection = document.querySelector('.feedback-section');
      if (feedbackSection) feedbackSection.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }

  completeTest(): void {
    const finalScore = Math.floor((this.score / this.totalQuestions) * 100);
    this.isTestCompleted = true;
    this.testCompleted.emit(finalScore);
  }

  getDifficultyLevel(difficulty: Difficulty): string {
    const levelMap: Record<Difficulty, string> = {
      'easy': 'Level 1: Easy',
      'medium': 'Level 2: Medium',
      'hard': 'Level 3: Hard',
      'very hard': 'Level 4: Very Hard'
    };
    return levelMap[difficulty] || difficulty;
  }

  getTestTypeName(type: string): string {
    const typeNames: Record<string, string> = {
      logical: 'Logical Reasoning',
      numerical: 'Numerical Reasoning',
      memory: 'Memory & Attention'
    };
    return typeNames[type] || 'IQ Test';
  }

  getDifficultyClass(): string {
    return this.currentTest?.difficulty.toLowerCase().replace(' ', '-') || '';
  }

  retryTest(): void {
    this.isTestCompleted = false;
    this.initializeTest();
  }
}