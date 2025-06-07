// feedback-list.component.ts
import { Component, Input, OnInit } from '@angular/core';
import { FeedbackService } from '../feedback/feedback.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-feedback-list',
  templateUrl: './feedback-list.component.html',
  styleUrls: ['./feedback-list.component.css'],
  imports: [CommonModule]
})
export class FeedbackListComponent implements OnInit {
  @Input() limit: number = 5;
  feedbacks: any[] = [];
  isLoading = true;
  error = '';

  constructor(private feedbackService: FeedbackService) {}

  ngOnInit(): void {
    this.loadFeedbacks();
  }

  loadFeedbacks(): void {
    this.isLoading = true;
    this.feedbackService.getApprovedFeedbacks(this.limit).subscribe({
      next: (feedbacks) => {
        this.feedbacks = feedbacks;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = err.message;
        this.isLoading = false;
      }
    });
  }
}