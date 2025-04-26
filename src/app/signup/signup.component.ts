import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';


interface SignupResponse {
  message: string;
  user: User;
}

interface User {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialization: string;
  birthday: string;
  gender: string;
  createdAt?: string;
  updatedAt?: string;
  accountStatus?: string;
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
    ReactiveFormsModule,CommonModule,
    HeaderComponent,
    FooterComponent
  ]
})
export class SignupComponent {
  signupForm: FormGroup;
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  // Will be populated from API
  specializations: string[] = [];
  genders: { value: string; display: string }[] = [];

  private apiUrl = environment.apiUrl;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient
  ) {
    this.signupForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.pattern(/^[a-zA-Z\s]*$/)]],
      lastName: ['', [Validators.required, Validators.pattern(/^[a-zA-Z\s]*$/)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\+?[\d\s-]{10,}$/)]],
      specialization: ['', Validators.required],
      birthday: ['', [Validators.required, this.validateBirthday]],
      gender: ['', Validators.required]
    });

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
          'Health Professional',
          'Psychiatrist',
          'Psychologist',
          'Researcher',
          'Therapist',
          'Patient'
        ];
        this.genders = [
          { value: 'male', display: 'Male' },
          { value: 'female', display: 'Female' },
          { value: 'other', display: 'Other' }
        ];
      }
    });
  }

  private capitalizeFirstLetter(string: string): string {
    return string.charAt(0).toUpperCase() + string.slice(1);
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

  onSubmit() {
    if (this.signupForm.valid) {
      this.isLoading = true;
      this.errorMessage = null;
      this.successMessage = null;
      

      // Format the data to match backend expectations
      const formData = {
        ...this.signupForm.value,
        birthday: new Date(this.signupForm.value.birthday).toISOString().split('T')[0]
      };

      this.http.post<SignupResponse>(`${this.apiUrl}/api/signup`, formData).subscribe({
        next: (response) => {
          this.isLoading = false;
          this.successMessage = response.message;
          this.signupForm.reset();
        },
        error: (error) => {
          this.isLoading = false;
          if (error.error?.error) {
            this.errorMessage = error.error.error;
            if (error.error.missing) {
              this.errorMessage += `: ${error.error.missing.join(', ')}`;
            }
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