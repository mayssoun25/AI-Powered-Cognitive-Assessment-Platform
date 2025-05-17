// src/app/components/recommendation/recommendation.component.ts
import { Component, OnInit } from '@angular/core';
import { RecommendationService } from '../recommendation.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatListModule } from '@angular/material/list';
import { MatSliderModule } from '@angular/material/slider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';
import { MatSnackBarModule } from '@angular/material/snack-bar';

@Component({
  selector: 'app-recommendation',
  standalone: true,
  templateUrl: './recommendation.component.html',
  styleUrls: ['./recommendation.component.css'],
  imports: [
    CommonModule,
    FormsModule,
    MatChipsModule,
    MatFormFieldModule,
    MatCardModule,
    MatListModule,
    MatProgressSpinnerModule,
    MatButtonModule,
    MatSliderModule,
    MatInputModule,
    MatIconModule,
    HeaderComponent,
    FooterComponent,
    MatSnackBarModule
  ]
})
export class RecommendationComponent implements OnInit {
  recommendations: any;
  isLoading = true;
  selectedGames: string[] = [];
  feedbackRating = 3;
  feedbackComment = '';

  constructor(
    private recommendationService: RecommendationService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadRecommendations();
  }

 loadRecommendations(): void {
    this.isLoading = true;
    this.recommendationService.getRecommendations().subscribe(
      (response) => {
        this.recommendations = response.recommendations;
        this.isLoading = false;
      },
      (error) => {
        console.error('Error loading recommendations:', error);
        this.isLoading = false;
        this.snackBar.open('Failed to load recommendations', 'Close', { duration: 3000 });
      }
    );
  }

   toggleGameSelection(gameType: string): void {
    if (this.selectedGames.includes(gameType)) {
      this.selectedGames = this.selectedGames.filter(g => g !== gameType);
    } else {
      this.selectedGames.push(gameType);
    }
  }

 submitFeedback(): void {
    if (this.selectedGames.length === 0) {
      this.snackBar.open('Please select at least one game', 'Close', { duration: 3000 });
      return;
    }

    const feedback = {
      selected_recommendations: this.selectedGames,
      recommendations_shown: this.recommendations.recommended_games.map((g: any) => g.game_type),
      feedback_rating: this.feedbackRating,
      comments: this.feedbackComment
    };

    this.recommendationService.sendFeedback(feedback).subscribe(
      () => {
        this.snackBar.open('Feedback submitted successfully!', 'Close', { duration: 3000 });
        this.selectedGames = [];
        this.feedbackComment = '';
        this.feedbackRating = 3;
      },
      (error) => {
        console.error('Error submitting feedback:', error);
        this.snackBar.open('Failed to submit feedback', 'Close', { duration: 3000 });
      }
    );
  }


  getGameIcon(gameType: string): string {
    const icons: {[key: string]: string} = {
      'flip_card': '🃏',
      'eagle_eye': '👁️',
      'word_bubbles': '💬',
      'color_match': '🎨',
      'speed_match': '⚡',
      'lost_in_migration': '🧭'
    };
    return icons[gameType] || '🎮';
  }
}