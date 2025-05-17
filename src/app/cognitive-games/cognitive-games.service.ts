// cognitive-games.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { AuthService } from '../login/auth.service';

@Injectable({
  providedIn: 'root'
})
export class CognitiveGamesService {
  private apiUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private authService: AuthService,


  ) { }

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An unknown error occurred';
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Error: ${error.error.message}`;
    } else {
      // Server-side error
      errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
      if (error.error?.message) {
        errorMessage += `\nDetails: ${error.error.message}`;
      }
    }
    console.error(errorMessage);
    return throwError(errorMessage);
  }

  // Get game categories
  getGameCategories(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/game-categories`, { headers: this.getHeaders() }).pipe(
      catchError(this.handleError)
    );
  }

  // Get game levels for a specific game type
  getGameLevels(gameType: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/game/levels?game_type=${gameType}`, { headers: this.getHeaders() }).pipe(
      catchError(this.handleError)
    );
  }

  // Get picture levels
  getPictureLevels(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/games/picture-levels`, { headers: this.getHeaders() }).pipe(
      catchError(this.handleError)
    );
  }

  // Save game result with enhanced error handling
  saveGameResult(result: any): Observable<any> {
    console.log('Saving game result:', result); // Debug log
    return this.http.post(`${this.apiUrl}/api/games/save-result`, result, { 
      headers: this.getHeaders() 
    }).pipe(
      tap((response: any) => {
        console.log('Game result saved successfully:', response);
      }),
      catchError((error) => {
        console.error('Error saving game result:', error);
        if (error.status === 401) {
          console.warn('Authentication error - consider refreshing token or redirecting to login');
        }
        return this.handleError(error);
      })
    );
  }

  // Get user stats with caching support
  getUserStats(userId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/games/user-stats`, { 
      headers: this.getHeaders(),
      params: { user_id: userId } // Add user_id as query parameter
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Get game history with pagination
  getGameHistory(userId: string, page: number = 1, perPage: number = 10): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/api/games/history`, 
      { 
        headers: this.getHeaders(),
        params: { 
          user_id: userId,
          page: page.toString(),
          per_page: perPage.toString()
        }
      }
    ).pipe(
      catchError(this.handleError)
    );
  }


  // Test authentication endpoint
  testAuthentication(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/test-auth`, { 
      headers: this.getHeaders() 
    }).pipe(
      catchError(this.handleError)
    );
  }
}