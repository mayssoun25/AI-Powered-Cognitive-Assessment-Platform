import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class IqTestService {
  private apiUrl = 'http://localhost:5000/api';

  constructor(private http: HttpClient) { }

  getQuestions(category: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/questions?type=${category}`).pipe(
      map((response: any) => {
        if (!response.success) {
          throw new Error(response.error || 'Failed to load questions');
        }

        return {
          questions: response.questions.map((q: any) => ({
            ...q,
            // Ensure consistent property names
            memorization_content: q.memorizationContent || q.memorization_content,
            correct_answer: q.correctAnswer || q.correct_answer
          })),
          category: response.category,
          count: response.count
        };
      }),
      catchError(error => {
        console.error('Error fetching questions:', error);
        throw error;
      })
    );
  }
}