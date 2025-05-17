// src/app/services/recommendation.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './login/auth.service';

@Injectable({
  providedIn: 'root'
})
export class RecommendationService {
  private apiUrl = 'http://localhost:5000/api'; // Update with your Flask API URL

  constructor(private http: HttpClient, private authService: AuthService) {}

  private getHeaders() {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.authService.getToken()}`
    });
  }

  getRecommendations(): Observable<any> {
    return this.http.get(`${this.apiUrl}/recommendations`, { headers: this.getHeaders() });
  }

  sendFeedback(feedback: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/recommendations/feedback`, feedback, { headers: this.getHeaders() });
  }
}