// dashboard.service.ts
import { Inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminService } from '../admin.service';
import { Router } from '@angular/router'; // Import Router
@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private apiUrl = environment.apiUrl;
    constructor(
      private http: HttpClient,
      private adminService: AdminService,
      @Inject(Router)
      private router: Router  // Properly inject Router

    ) { }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('admin_token') || this.adminService.getToken();
    if (!token) {
      console.error('No admin token found - redirecting to login');
      this.router.navigate(['/admin/login2']);
      throw new Error('Authentication required');
    }
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

getDashboardStats(): Observable<any> {
  return this.http.get(`${this.apiUrl}/api/admin/dashboard/stats`, { 
    headers: this.getHeaders(),
    observe: 'response'
  }).pipe(
    catchError(error => {
      if (error.status === 401 || error.status === 403) {
        this.handleAuthError();
      }
      return throwError(error);
    })
  );
}

private handleAuthError(): void {
  localStorage.removeItem('admin_token');
  this.router.navigate(['/admin/login2']);
}

  getRecentUsers(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/admin/dashboard/recent-users`, { headers: this.getHeaders() });
  }

  getExercisePerformance(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/admin/dashboard/exercise-performance`, { headers: this.getHeaders() });
  }

  getBadgesData(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/admin/dashboard/badges`, { headers: this.getHeaders() });
  }

  getCognitiveChartData(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/admin/dashboard/cognitive-chart`, { headers: this.getHeaders() });
  }

  getUserGrowthData(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/admin/dashboard/user-growth`, { headers: this.getHeaders() });
  }

  getActivityDistribution(): Observable<any> {
    return this.http.get(`${this.apiUrl}/api/admin/dashboard/activity-distribution`, { headers: this.getHeaders() });
  }
}