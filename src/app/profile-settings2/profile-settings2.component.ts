import { Component, ElementRef, AfterViewInit, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { catchError, finalize, timeout } from 'rxjs/operators';
import { of, Subscription } from 'rxjs';
import { AuthService } from '../login/auth.service';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';
import { UserScoresHistoryComponent } from '../user-scores-history/user-scores-history.component';
import { ErrorResponse, UserUpdateResponse } from '../login/auth.model';


interface User {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialization: string | string[];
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
  private dataSubscription?: Subscription;

  constructor(
    private http: HttpClient,
    public authService: AuthService,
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

  @ViewChild('profileCanvas', { static: false }) canvasRef?: ElementRef<HTMLCanvasElement>;



  ngOnInit(): void {
    this.fetchUserData();
  }

  fetchUserData(): void {
    // Cancel previous request if exists
    if (this.dataSubscription) {
      this.dataSubscription.unsubscribe();
    }

    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      this.handleError('User not authenticated');
      return;
    }

    const userId = currentUser._id || currentUser.id;
    const token = this.authService.getToken();

    if (!userId || !token) {
      this.handleError('Missing user ID or token');
      return;
    }

    this.isLoading = true;
    this.error = null;

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.dataSubscription = this.http.get<User>(`${this.authService.apiUrl}/users/${userId}`, { headers })
      .pipe(
        catchError(error => {
          console.error('API Error:', error);
          this.handleError(error.error?.message || 'Failed to fetch user data');
          return of(null);
        }),
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe({
        next: (response) => {
          if (response) {
            this.user = response;
            this.age = this.calculateAge(response.birthday);
            // Update form values if in editing mode
            if (this.isEditing) {
              this.profileForm.patchValue({
                firstName: response.firstName,
                lastName: response.lastName,
                phone: response.phone,
                birthday: response.birthday.split('T')[0],
                gender: response.gender
              });
            }
          }
        },
        error: (err) => {
          console.error('Subscription Error:', err);
        }
      });
  }

  private handleError(message: string): void {
    this.error = message;
    this.isLoading = false;
    this.user = null;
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
  
    this.isUpdating = true;
    this.error = null;
    this.successMessage = null;
  
    const formData = {
      ...this.profileForm.value,
      birthday: this.formatDateForBackend(this.profileForm.value.birthday)
    };
  
    this.authService.updateUser(formData).pipe( // ✅ Now passing only 1 argument
      finalize(() => this.isUpdating = false)
    ).subscribe({
      next: (response: UserUpdateResponse) => {
        this.successMessage = response.message;
        this.user = response.user;
        this.age = this.calculateAge(response.user.birthday);
        this.isEditing = false;
        setTimeout(() => this.successMessage = null, 3000);
      },
      error: (error: ErrorResponse) => {
        console.error('Update failed:', error);
        this.error = error.details || error.error || 'Update failed. Please try again.';
        setTimeout(() => this.fetchUserData(), 1000);
      }
    });
  }
  
  private formatDateForBackend(dateString: string): string {
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0]; // YYYY-MM-DD format
    } catch (e) {
      console.error('Date formatting error:', e);
      return dateString; // Fallback to original
    }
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

  private safelyInitializeCanvas(): void {
    try {
      // Method 1: Using ViewChild
      if (this.canvasRef?.nativeElement) {
        const ctx = this.canvasRef.nativeElement.getContext('2d');
        if (ctx) {
          this.initializeCanvas(ctx);
        }
      }
      
      // Method 2: Fallback to direct DOM access
      const canvasElements = document.querySelectorAll('canvas');
      canvasElements.forEach(canvas => {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          this.initializeCanvas(ctx);
        }
      });
    } catch (error) {
      console.error('Canvas initialization error:', error);
    }
  }
  initializeCanvas(ctx: CanvasRenderingContext2D) {
    throw new Error('Method not implemented.');
  }


}