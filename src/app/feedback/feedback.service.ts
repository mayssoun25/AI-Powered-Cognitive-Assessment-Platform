import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Feedback } from '../feedback/feedback.model';
import { AuthService } from '../login/auth.service';

@Injectable({
  providedIn: 'root'
})
export class FeedbackService {
  private apiUrl = 'http://localhost:5000/api/feedback';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    if (!token) {
      throw new Error('No authentication token available');
    }
    
    // Check if token is expired
    if (this.authService.isTokenExpired(token)) {
      throw new Error('Session expired. Please login again.');
    }

    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  getFeedbacks(): Observable<Feedback[]> {
    try {
      const headers = this.getHeaders();
      return this.http.get<Feedback[]>(this.apiUrl, { headers }).pipe(
        catchError(this.handleError)
      );
    } catch (error) {
      return throwError(() => error);
    }
  }

  submitFeedback(feedback: Feedback): Observable<any> {
    try {
      const headers = this.getHeaders();
      return this.http.post(this.apiUrl, feedback, { headers }).pipe(
        catchError(this.handleError)
      );
    } catch (error) {
      return throwError(() => error);
    }
  }

  private handleError(error: HttpErrorResponse) {
    console.error('API Error:', error);
    
    // More specific error messages
    if (error.status === 401) {
      if (error.error?.message === 'Token expired') {
        return throwError(() => new Error('Session expired. Please login again.'));
      }
      return throwError(() => new Error('Authentication required. Please login.'));
    }
    
    // Generic error handling
    const errorMessage = error.error?.message || 
                       error.message || 
                       'Failed to process request';
    return throwError(() => new Error(errorMessage));
  }

getApprovedFeedbacks(limit: number = 5): Observable<any[]> {
    // Use simple get without auth headers for public endpoint
    return this.http.get<any[]>(`${this.apiUrl}?limit=${limit}`).pipe(
      catchError(error => {
        console.error('Error fetching feedbacks:', error);
        return throwError(() => new Error('Failed to load feedbacks'));
      })
    );
}
}