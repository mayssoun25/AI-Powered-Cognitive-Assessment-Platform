import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';
import { AuthService } from '../login/auth.service';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';
import { UserScoresHistoryComponent } from '../user-scores-history/user-scores-history.component';


interface User {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialization: string;
  gender: string;
  accountStatus?: string; // Make optional to match imported User type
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
    ReactiveFormsModule,
    HeaderComponent,
    FooterComponent,
    UserScoresHistoryComponent
  ]
})
export class ProfileSettings2Component implements OnInit {
  user: User | null = null;
  isLoading = true;
  isUpdating = false;
  isEditing = false;
  error: string | null = null;
  successMessage: string | null = null;
  age: number | null = null;
  profileForm: FormGroup;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private fb: FormBuilder
  ) {
    this.profileForm = this.fb.group({
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      phone: ['', [Validators.required, Validators.pattern('[+0-9 ]{10,}')]],
      birthday: ['', [Validators.required]],
      gender: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.fetchUserData();
  }

  fetchUserData(): void {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      this.error = 'User not authenticated';
      this.isLoading = false;
      return;
    }

    this.user = Response as unknown as User;

  
    const userId = currentUser._id || currentUser.id;
    const token = this.authService.getToken();
  
    if (!userId || !token) {
      this.error = 'Missing user ID or token';
      this.isLoading = false;
      return;
    }
  
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  
    this.http.get<User>(`${this.authService.apiUrl}/users/${userId}`, { headers })
      .pipe(
        catchError(error => {
          this.error = 'Failed to fetch user data';
          console.error('Error:', error);
          return of(null);
        }),
        finalize(() => this.isLoading = false)
      )
      .subscribe(response => {
        if (response) {
          this.user = response;
          this.age = this.calculateAge(response.birthday);
          // Update AuthService with fresh data
          this.authService.setCurrentUser(response);
        }
      });
  }

  enableEditing(): void {
    if (!this.user) return;

    this.isEditing = true;
    this.profileForm.patchValue({
      firstName: this.user.firstName,
      lastName: this.user.lastName,
      phone: this.user.phone,
      birthday: this.user.birthday.split('T')[0],
      gender: this.user.gender
    });
  }

  cancelEditing(): void {
    this.isEditing = false;
  }

  updateProfile(): void {
    if (this.profileForm.invalid || !this.user) return;
  
    const userId = this.user._id || this.user.id;
    if (!userId) {
      this.error = 'No user ID available';
      return;
    }
  
    this.isUpdating = true;
    this.error = null;
    this.successMessage = null;
  
    const formData = {
      ...this.profileForm.value,
      birthday: new Date(this.profileForm.value.birthday).toISOString()
    };
  
    this.authService.updateUser(userId, formData).subscribe({
      next: (response) => {
        if (response && 'user' in response) {
          this.successMessage = 'Profile updated successfully!';
          this.isEditing = false;
          
          // Update local component state
          this.user = response.user;
          this.age = this.calculateAge(response.user.birthday);
          
          // Hide success message after 3 seconds
          setTimeout(() => this.successMessage = null, 3000);
        }
      },
      error: (error) => {
        this.error = error.error?.error || error.message || 'Failed to update profile';
        this.isUpdating = false;
      },
      complete: () => {
        this.isUpdating = false;
      }
    });
  }

  
  calculateAge(birthday: string | Date): number {
    const birthDate = typeof birthday === 'string' ? new Date(birthday) : birthday;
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