import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';
import { Router } from '@angular/router';

interface SignupResponse {
  message: string;
  user: User;
  access_token: string;
}

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  specialization: string;
}

interface SignupOptions {
  specializations: string[];
  genders: string[];
}

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css'],
  encapsulation: ViewEncapsulation.None,
  imports: [
    ReactiveFormsModule, CommonModule,
    HeaderComponent,
    FooterComponent
  ],
  standalone: true
})
export class SignupComponent {
  signupForm: FormGroup;
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  specializations: string[] = [];
  genders: { value: string; display: string }[] = [];

  private apiUrl = environment.apiUrl;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) {
    this.signupForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.pattern(/^[a-zA-Z\s]*$/)]],
      lastName: ['', [Validators.required, Validators.pattern(/^[a-zA-Z\s]*$/)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\+?[\d\s-]{10,}$/)]],
      specialization: ['', Validators.required],
      birthday: ['', [Validators.required, this.validateBirthday]],
      gender: ['', Validators.required],
      password: ['', [
        Validators.required,
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
      ]],
      confirmPassword: ['', Validators.required]
    }, { validator: this.passwordMatchValidator });

    this.fetchSignupOptions();
  }

  private fetchSignupOptions() {
    this.http.get<SignupOptions>(`${this.apiUrl}/api/signup/options`).subscribe({
      next: (options) => {
        this.specializations = options.specializations;
        this.genders = options.genders.map(gender => ({
          value: gender,
          display: this.capitalizeFirstLetter(gender)
        }));
      },
      error: (err) => {
        console.error('Failed to fetch signup options', err);
        // Fallback to defaults if API fails
        this.specializations = [
          'Psychologist',
          'Psychiatrist',
          'Therapist',
          'Counselor',
          'Researcher',
          'Other'
        ];
        this.genders = [
          { value: 'male', display: 'Male' },
          { value: 'female', display: 'Female' },
          { value: 'other', display: 'Other' }
        ];
      }
    });
  }

  private passwordMatchValidator(fg: FormGroup) {
    const password = fg.get('password')?.value;
    const confirmPassword = fg.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { mismatch: true };
  }

  private validateBirthday(control: any): { [key: string]: any } | null {
    if (!control.value) return null;
    
    const birthday = new Date(control.value);
    const today = new Date();
    
    if (birthday > today) {
      return { futureDate: true };
    }
    
    return null;
  }

  private capitalizeFirstLetter(string: string): string {
    return string.charAt(0).toUpperCase() + string.slice(1);
  }

  onSubmit() {
    if (this.signupForm.valid) {
      this.isLoading = true;
      this.errorMessage = null;
      this.successMessage = null;

      const formData = {
        firstName: this.signupForm.value.firstName,
        lastName: this.signupForm.value.lastName,
        email: this.signupForm.value.email,
        phone: this.signupForm.value.phone,
        specialization: this.signupForm.value.specialization,
        birthday: new Date(this.signupForm.value.birthday).toISOString().split('T')[0],
        gender: this.signupForm.value.gender,
        password: this.signupForm.value.password
      };

      this.http.post<SignupResponse>(`${this.apiUrl}/api/signup`, formData).subscribe({
        next: (response) => {
          this.isLoading = false;
          this.successMessage = response.message;
          localStorage.setItem('access_token', response.access_token);
          localStorage.setItem('currentUser', JSON.stringify(response.user));
          
          // Redirect after 2 seconds
          setTimeout(() => {
            this.router.navigate(['/dashboard']);
          }, 2000);
        },
        error: (error) => {
          this.isLoading = false;
          if (error.error?.message) {
            this.errorMessage = error.error.message;
          } else if (error.error?.error) {
            this.errorMessage = error.error.error;
          } else if (error.status === 0) {
            this.errorMessage = 'Unable to connect to the server. Please check your internet connection.';
          } else {
            this.errorMessage = 'An unexpected error occurred. Please try again.';
          }
        }
      });
    } else {
      this.errorMessage = 'Please fill all required fields correctly.';
      this.markFormGroupTouched(this.signupForm);
    }
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();

      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }
}