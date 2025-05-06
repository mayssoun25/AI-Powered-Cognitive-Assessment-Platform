import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class IqTestService {
  private apiUrl = 'http://localhost:5000/questions';

  constructor(private http: HttpClient) { }

  getQuestions(category?: string): Observable<any> {
    const params: any = {};
    if (category) params.category = category;
    
    return this.http.get(this.apiUrl, { params }).pipe(
      catchError(error => {
        console.error('API Error:', error);
        return of({
          success: false,
          questions: []
        });
      })
    );
  }
}