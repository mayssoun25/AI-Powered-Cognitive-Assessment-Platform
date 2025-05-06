import { Component, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HeaderComponent,
    FooterComponent
  ]
})
export class LoginComponent implements AfterViewInit {
  loginForm: FormGroup;
  isLoading = false;
  errorMessage: string | null = null;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      rememberMe: [false]
    });
  }

  ngAfterViewInit(): void {
    this.initializeFormAnimations();
  }

  private initializeFormAnimations(): void {
    const inputs = document.querySelectorAll('.input-field input');
    inputs.forEach(input => {
      input.addEventListener('focus', this.handleInputFocus);
      input.addEventListener('blur', this.handleInputBlur);
    });
    console.log('Attempting login with:', { 
      email: this.loginForm.value.email,
      password: this.loginForm.value.password 
    });
  }

  private handleInputFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    const label = input.nextElementSibling as HTMLLabelElement;
    label.classList.add('active');
  }

  private handleInputBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    const label = input.nextElementSibling as HTMLLabelElement;
    if (!input.value) {
      label.classList.remove('active');
    }
  }

  

  onSubmit() {
    if (this.loginForm.valid) {
      this.isLoading = true;
      this.errorMessage = null;
      
      const { email, password } = this.loginForm.value;
      
      console.log('Login attempt with:', { email }); // Don't log password
      
      this.authService.login(email, password).subscribe({
        next: () => {
          this.isLoading = false;
          const user = this.authService.getCurrentUser();
          
          if (user?.accountStatus !== 'active') {
            this.errorMessage = 'Account is not active';
            return;
          }
  
          // Redirect based on specialization
          const route = user?.specialization?.toLowerCase() === 'patient'
            ? '/profile-settings2'
            : '/professional-profile';
            
          this.router.navigate([route]);
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Login component error:', error);
          
          // Enhanced error messages
          if (error.status === 401) {
            this.errorMessage = 'Invalid email or password. Please try again.';
          } else if (error.status === 403) {
            this.errorMessage = 'Account is inactive. Please contact support.';
          } else {
            this.errorMessage = error.error || 'Login failed. Please try again later.';
          }
        }
      });
    } else {
      this.markFormGroupTouched(this.loginForm);
      this.errorMessage = 'Please fill all required fields correctly.';
    }
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  private handleError(error: any): void {
    console.error('Full error object:', error);
    
    if (error.error === 'Invalid email or password') {
      this.errorMessage = 'The email or password you entered is incorrect.';
    } else if (error.status === 401) {
      this.errorMessage = 'Authentication failed. Please check your credentials.';
    } else {
      this.errorMessage = error.details || 
                        error.message || 
                        'Connection problem. Please try again.';
    }
  }

  get email() {
    return this.loginForm.get('email');
  }

  get password() {
    return this.loginForm.get('password');
  }
}