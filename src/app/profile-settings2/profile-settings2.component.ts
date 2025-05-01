import { Component, OnInit, Inject } from '@angular/core';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';
import { UserScoresHistoryComponent } from '../user-scores-history/user-scores-history.component';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { AuthService } from '../login/auth.service';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialization: string;
  gender: string;
  accountStatus: string;
  createdAt: string;
  birthday: string;
}

@Component({
  selector: 'app-profile-settings2',
  templateUrl: './profile-settings2.component.html',
  styleUrls: ['./profile-settings2.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent, 
    FooterComponent, 
    UserScoresHistoryComponent
  ],
  providers: [AuthService] // Add AuthService to providers
})
export class ProfileSettings2Component implements OnInit {
  user: User | null = null;
  isLoading = true;
  error: string | null = null;
  age: number | null = null;

  constructor(
    private http: HttpClient,
    @Inject(AuthService) private authService: AuthService // Properly inject AuthService
  ) {}

  ngOnInit(): void {
    this.fetchUserData();
  }

  fetchUserData(): void {
    const userId = this.authService.getUser()?.id;
    const token = this.authService.getToken();
    
    if (!userId || !token) {
      this.error = 'User not authenticated';
      this.isLoading = false;
      return;
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.get<User>(`http://127.0.0.1:5000/api/users/${userId}`, { headers })
      .pipe(
        catchError(error => {
          this.error = 'Failed to fetch user data';
          this.isLoading = false;
          console.error('Error fetching user data:', error);
          return of(null);
        })
      )
      .subscribe(response => {
        if (response) {
          this.user = response;
          this.age = this.calculateAge(response.birthday);
        }
        this.isLoading = false;
      });
  }

  calculateAge(birthday: string): number {
    const birthDate = new Date(birthday);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  }

  getFormattedDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
}