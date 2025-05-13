import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProfessionalService {
  public apiUrl = `${environment.apiUrl}/api/professionals`;

  constructor(private http: HttpClient) {
    console.log('ProfessionalService initialized with HttpClient:', http);
  }

getProfessional(id: string): Observable<any> {
  const token = localStorage.getItem('access_token'); 
  
  if (!token) {
    console.error('No token found in localStorage');
    return throwError(() => new Error('Session expired. Please login again'));
  }

  const headers = new HttpHeaders({
    'Authorization': `Bearer ${token}`
  });
  
  return this.http.get(`${this.apiUrl}/${id}`, { headers }).pipe(
    catchError(error => {
      console.error('API Error:', error);
      if (error.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
      }
      return throwError(() => new Error(
        error.error?.message || 
        error.message || 
        'Failed to load professional data'
      ));
    })
  );
}

  updateProfessional(id: string, data: any): Observable<any> {
    const token = localStorage.getItem('token');
    if (!token) {
      return throwError(() => new Error('No authentication token found'));
    }

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    
    return this.http.put(`${this.apiUrl}/${id}`, data, { headers }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Update Error:', error);
        return throwError(() => new Error(
          error.error?.message ||
          error.message ||
          'Failed to update professional data'
        ));
      })
    );
  }
}