import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, of, forkJoin } from 'rxjs';

interface IQTestResult {
  _id: string;
  test_type: string;
  score: number;
  timestamp: string;
  details?: any;
}

interface IQTestHistoryItem {
  id: string;
  test_type: string;
  score: number;
  timestamp: string;
  details?: any;
}

interface IQTestStats {
  test_type: string;
  average_score: number;
  count: number;
  last_taken?: string;
}

@Injectable({
  providedIn: 'root'
})
export class IqTestService {
  private apiUrl = 'http://localhost:5000/api';
  authService: any;

  constructor(private http: HttpClient) { }
private getHeaders() {
  const token = localStorage.getItem('acess_token'); // or wherever you store it
  return new HttpHeaders({
    'Authorization': `Bearer ${token}`
  });
}
  getQuestions(category: string): Observable<any> {
      console.log(`Fetching questions for category: ${category}`);

    return this.http.get(`${this.apiUrl}/questions?type=${category}`).pipe(
      map((response: any) => {
        console.log('Questions response:', response);
        if (!response.success) {
          console.log(`Received ${response.questions.length} questions`);
          throw new Error(response.error || 'Failed to load questions');
        }

        return {
          questions: response.questions.map((q: any) => ({
            ...q,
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

  // Get IQ test results (averages by test type)
getTestResults(): Observable<IQTestStats[]> {
  return this.http.get<{results: IQTestStats[]}>(
    `${this.apiUrl}/iqtest/test_results`,
    { 
      headers: this.getAuthHeaders() 
    }
  ).pipe(
    map(response => response.results),
    catchError(error => {
      console.error('Error fetching test results:', error);
      return of([]);
    })
  );
}

private getAuthHeaders() {
  const token = localStorage.getItem('access_token'); // Ensure this matches what your backend expects
  return new HttpHeaders({
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  });
}

  // Get paginated IQ test history
getTestHistory(): Observable<IQTestHistoryItem[]> {
  return this.http.get<{tests: IQTestHistoryItem[]}>(
    `${this.apiUrl}/iqtest/history`,
    { 
      headers: this.getAuthHeaders()  // Use local method instead of authService
    }
  ).pipe(
      map(response => response.tests),
      catchError(error => {
        console.error('Error fetching test history:', error);
              if (error.status === 401) {
        console.warn('Authentication expired - try refreshing token');
        // You could add automatic token refresh here if needed
      }
        return of([]);
      })
    );
  }

  // Save IQ test result
  saveTestResult(testData: {
  test_type: string;
  score: number;
  details?: any;
}): Observable<{success: boolean, record_id?: string, error?: any}> {
  return this.http.post<{success: boolean, record_id: string}>(
    `${this.apiUrl}/iqtest/save-result`,
    testData,
    { headers: this.getAuthHeaders() }
  ).pipe(
    map(response => ({
      success: response.success,
      record_id: response.record_id
    })),
    catchError(error => {
      console.error('Error saving test result:', error);
      if (error.status === 401) {
        console.warn('Authentication expired');
        // Consider adding token refresh logic here
      }
      return of({
        success: false,
        error: error.error?.message || 'Failed to save test results'
      });
    })
  );
}


  // Get comprehensive IQ test data (results + history)
  getIqTestData(): Observable<{results: IQTestStats[], history: IQTestHistoryItem[]}> {
    return forkJoin({
      results: this.getTestResults(),
      history: this.getTestHistory()
    }).pipe(
      map(({results, history}) => ({results, history}))
    );
  }

  
}