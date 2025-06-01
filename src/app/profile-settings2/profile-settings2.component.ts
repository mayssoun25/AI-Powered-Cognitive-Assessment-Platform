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
import { ErrorResponse, UserUpdateResponse } from '../login/auth.model';
import { SidebarComponent } from '../patient-sidebar/patient-sidebar.component';


interface User {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialization: string | string[];
  gender: string;
  accountStatus?: string; 
  createdAt: string;
  birthday: string;
  profileImage?: string;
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
    SidebarComponent,
    ReactiveFormsModule
  ]
})
export class ProfileSettings2Component implements OnInit {
  user: User | null = null;
  isLoading = true;
  isUpdating = false;
  isEditing = false;
  isUploading = false;
  error: string | null = null;
  successMessage: string | null = null;
  age: number | null = null;
  profileForm: FormGroup;
  profileImage: string | null = null;
  private dataSubscription?: Subscription;

  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('profileCanvas') profileCanvas?: ElementRef<HTMLCanvasElement>;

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

  ngOnInit(): void {
    this.fetchUserData();
  }

  fetchUserData(): void {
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
            this.profileImage = response.profileImage || null;
            this.age = this.calculateAge(response.birthday);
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
  
    this.authService.updateUser(formData).pipe( 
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
      return date.toISOString().split('T')[0]; 
    } catch (e) {
      console.error('Date formatting error:', e);
      return dateString; 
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

  initializeCanvas(ctx: CanvasRenderingContext2D) {
    throw new Error('Method not implemented.');
  }

  loadUserData(): void {
    this.isLoading = true;
    this.error = null;

    // Simulate API call with timeout
    setTimeout(() => {
      const currentUser = this.authService.getCurrentUser();
      if (currentUser) {
        this.user = {
          _id: currentUser._id || '',
          firstName: currentUser.firstName || '',
          lastName: currentUser.lastName || '',
          email: currentUser.email || '',
          phone: currentUser.phone || '',
          gender: currentUser.gender || '',
          birthday: currentUser.birthday || new Date().toISOString(),
          createdAt: currentUser.createdAt || new Date().toISOString(),
          specialization: currentUser.specialization || ''
        };
      } else {
        this.error = 'User data not available';
      }
      this.isLoading = false;
    }, 800);
  }

  handleFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    
    if (!file) return;

    // Client-side validation
    if (file.size > 2097152) {
      this.error = 'File size exceeds 2MB limit';
      setTimeout(() => this.error = null, 3000);
      return;
    }

    if (!file.type.match(/image\/(jpeg|png|jpg)/)) {
      this.error = 'Only JPG/PNG images are allowed';
      setTimeout(() => this.error = null, 3000);
      return;
    }

    this.isUploading = true;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      this.profileImage = e.target?.result as string;
      this.isUploading = false;
      this.successMessage = 'Profile image updated';
      setTimeout(() => this.successMessage = null, 3000);
    };
    reader.readAsDataURL(file);
  }

  removeProfileImage(): void {
    this.profileImage = null;
    this.successMessage = 'Profile image removed';
    setTimeout(() => this.successMessage = null, 3000);
  }

}