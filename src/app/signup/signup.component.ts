import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';

interface SignupResponse {
  message: string;
  user: User;
  access_token: string;
  redirect_to: string;
  is_professional: boolean;
}

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  specialization: string;
}

interface Specialization {
  name: string;
  type: 'professional' | 'patient';
}

interface SignupOptions {
  specializations: Specialization[];
  genders: string[];
}

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HeaderComponent,
    FooterComponent
  ]
})
export class SignupComponent implements OnInit {
  signupForm: FormGroup;
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  specializations: Specialization[] = [];
  genders: { value: string; display: string }[] = [];
  professionalSpecializations: Specialization[] = [];
  patientSpecializations: Specialization[] = [];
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
  }

  ngOnInit(): void {
    this.fetchSignupOptions();
  }

  private fetchSignupOptions(): void {
  this.http.get<SignupOptions>(`${this.apiUrl}/api/signup/options`).subscribe({
    next: (options) => {
      // Safely process specializations
      this.specializations = (options?.specializations || []).reduce((acc, spec) => {
        if (spec?.name && typeof spec.name === 'string') {
          acc.push({
            name: spec.name.trim(),
            type: (spec.type && ['professional', 'patient'].includes(spec.type.toLowerCase())) 
              ? spec.type.toLowerCase() as 'professional' | 'patient'
              : 'patient' // default to patient if invalid type
          });
        }
        return acc;
      }, [] as Specialization[]);
        
        this.professionalSpecializations = this.specializations.filter(s => s.type === 'professional');
        this.patientSpecializations = this.specializations.filter(s => s.type === 'patient');

        this.genders = options.genders
          .filter(g => g && g.trim() !== '')
          .map(gender => ({
            value: gender.toLowerCase(),
            display: this.capitalizeFirstLetter(gender)
          }));

        console.log('Specializations loaded:', this.specializations);
      },
      error: (err) => {
        console.error('Failed to fetch signup options', err);
        this.specializations = [
          { name: 'Health Professional', type: 'professional' },
          { name: 'Psychiatrist', type: 'professional' },
          { name: 'Psychologist', type: 'professional' },
          { name: 'Researcher', type: 'professional' },
          { name: 'Therapist', type: 'professional' },
          { name: 'Patient', type: 'patient' }
        ];
        
        this.professionalSpecializations = this.specializations.filter(s => s.type === 'professional');
        this.patientSpecializations = this.specializations.filter(s => s.type === 'patient');

        this.genders = [
          { value: 'male', display: 'Male' },
          { value: 'female', display: 'Female' },
          { value: 'other', display: 'Other' }
        ];
      }
    });
  }


  onSubmit(): void {
    if (this.signupForm.valid) {
      this.isLoading = true;
      this.errorMessage = null;
      this.successMessage = null;

      const formData = {
        ...this.signupForm.value,
        birthday: new Date(this.signupForm.value.birthday).toISOString().split('T')[0]
      };

      this.http.post<SignupResponse>(`${this.apiUrl}/api/signup`, formData).subscribe({
        next: (response) => {
          this.isLoading = false;
          this.successMessage = response.message;
          localStorage.setItem('access_token', response.access_token);
          localStorage.setItem('currentUser', JSON.stringify(response.user));
          
          setTimeout(() => {
            this.router.navigate([response.redirect_to || 
              (response.is_professional ? '/professional-profile' : '/profile-settings2')]);
          }, 2000);
        },
        error: (error) => {
          this.isLoading = false;
          this.handleError(error);
        }
      });
    } else {
      this.errorMessage = 'Please fill all required fields correctly.';
      this.markFormGroupTouched(this.signupForm);
    }
  }

  private handleError(error: any): void {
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

  private passwordMatchValidator(fg: FormGroup): void {
    const password = fg.get('password')?.value;
    const confirmPassword = fg.get('confirmPassword')?.value;
    if (password !== confirmPassword) {
      fg.get('confirmPassword')?.setErrors({ mismatch: true });
    } else {
      fg.get('confirmPassword')?.setErrors(null);
    }
  }

  private validateBirthday(control: any): { [key: string]: any } | null {
    if (!control.value) return null;
    const birthday = new Date(control.value);
    const today = new Date();
    return birthday > today ? { futureDate: true } : null;
  }

  private capitalizeFirstLetter(string: string): string {
    return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }
}