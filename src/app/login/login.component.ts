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
  showResendActivation = false;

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
    setTimeout(() => {
      const inputs = document.querySelectorAll('.input-field input');
      inputs.forEach(input => {
        if (input) {
          input.addEventListener('focus', (e) => this.handleInputFocus(e));
          input.addEventListener('blur', (e) => this.handleInputBlur(e));
        }
      });
    }, 100);
  }

  // Change from private to public
  handleInputFocus(event: Event): void {
    const input = event.target as HTMLInputElement;
    const label = input.nextElementSibling as HTMLLabelElement;
    if (label) {
      label.classList.add('active');
    }
  }

  // Change from private to public
  handleInputBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    const label = input.nextElementSibling as HTMLLabelElement;
    if (label && !input.value) {
      label.classList.remove('active');
    }
  }

  onSubmit() {
    if (this.loginForm.valid) {
      this.isLoading = true;
      this.errorMessage = null;
      this.showResendActivation = false;
      
      const { email, password } = this.loginForm.value;
      
      this.authService.login(email, password).subscribe({
        next: (response) => {
          this.isLoading = false;
          const user = this.authService.getCurrentUser();
          
          if (user?.accountStatus !== 'active') {
            this.errorMessage = 'Account is not active. Please check your email for activation link.';
            this.showResendActivation = true;
            return;
          }

          this.redirectUser(user);
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Login error:', error);
          
          if (error.error?.error === 'Account is not active' || error.status === 403) {
            this.errorMessage = 'Account is not active. Please check your email for activation link.';
            this.showResendActivation = true;
          } else if (error.status === 401) {
            this.errorMessage = 'Invalid email or password';
          } else if (error.status === 0) {
            this.errorMessage = 'Network error. Please check your internet connection.';
          } else {
            this.errorMessage = 'Login failed. Please try again later.';
          }
        }
      });
    } else {
      this.markFormGroupTouched(this.loginForm);
      this.errorMessage = 'Please fill all required fields correctly.';
    }
  }

resendActivation() {
  const email = this.loginForm.get('email')?.value;
  if (email) {
    this.isLoading = true;
    this.errorMessage = null;
    
    this.authService.resendActivation(email).subscribe({
      next: () => {
        this.isLoading = false;
        this.showResendActivation = false;
        // Show success message
        this.showTemporaryMessage('Activation email sent. Please check your inbox.');
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error;
        console.error('Resend activation error:', err);
      }
    });
  }
}

private showTemporaryMessage(message: string, duration: number = 5000): void {
  this.errorMessage = message;
  setTimeout(() => {
    if (this.errorMessage === message) {
      this.errorMessage = null;
    }
  }, duration);
}

  private redirectUser(user: any): void {
    const route = user?.specialization?.toLowerCase() === 'patient'
      ? '/profile-settings2'
      : '/professional-profile';
    this.router.navigate([route]);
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

  get email() {
    return this.loginForm.get('email');
  }

  get password() {
    return this.loginForm.get('password');
  }
}