// feedback.component.ts
import { Component } from '@angular/core';
import { FeedbackService } from './feedback.service';
import { AuthService } from '../login/auth.service';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../header/header.component';
@Component({
  selector: 'app-feedback',
  templateUrl: './feedback.component.html',
  styleUrls: ['./feedback.component.css'],
  imports: [CommonModule, FormsModule, HeaderComponent],
  standalone: true
})
export class FeedbackComponent {
  feedback = {
    name: '',
    email: '',
    rating: 5,
    comment: '',
    date: new Date()
  };

  submitted = false;
  error = '';

  constructor(
    private feedbackService: FeedbackService,
    private authService: AuthService
  ) {}

  submitFeedback() {
    if (!this.authService.isAuthenticated()) {
      this.error = 'Please login to submit feedback';
      return;
    }

    if (!this.feedback.comment) {
      this.error = 'Please enter your feedback';
      return;
    }

    this.feedbackService.submitFeedback(this.feedback).subscribe({
      next: () => {
        this.submitted = true;
        this.error = '';
      },
      error: (err) => {
        this.error = err.message || 'Error submitting feedback. Please try again.';
      }
    });
  }
}