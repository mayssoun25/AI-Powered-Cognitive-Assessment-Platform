import { Component, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { filter, take } from 'rxjs/operators';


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
    
    const { email, password } = this.loginForm.value;
    
    this.authService.login(email, password).subscribe({
      next: () => {
        this.isLoading = false;
        // Navigate to default page after login
        this.router.navigate(['/home']);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error.message;
      }
    });
  } else {
    this.markFormGroupTouched(this.loginForm);
    this.errorMessage = 'Please fill all required fields correctly.';
  }
}



private redirectUser(user: any): void {
  console.log('Attempting to redirect user:', user); // Debug
  
  // Default route if no specialization
  let route = '/';
  
  if (user?.specialization) {
    route = user.specialization.toLowerCase() === 'patient'
      ? '/profile-settings2'
      : '/professional-profile';
  }
  
  console.log('Navigating to:', route); // Debug
  
  this.router.navigate([route])
    .then(navResult => {
      if (!navResult) {
        console.error('Navigation failed to:', route);
        // Fallback to home if navigation fails
        this.router.navigate(['/']);
      }
    })
    .catch(err => {
      console.error('Navigation error:', err);
      // Fallback to home if navigation errors
      this.router.navigate(['/']);
    })
    .finally(() => {
      this.isLoading = false;
    });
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