import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';


@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.css'],
  imports: [
    ReactiveFormsModule,CommonModule,
    HeaderComponent,
    FooterComponent

  ]
})
export class ResetPasswordComponent {
  resetForm: FormGroup;
  isLoading = false;
  message = '';
  isSuccess = false;
  token = '';

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.resetForm = this.fb.group({
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['']
    }, { validator: this.passwordMatchValidator });

    this.route.queryParams.subscribe(params => {
      this.token = params['token'];
      if (!this.token) {
        this.router.navigate(['/login']);
      }
    });
  }

  // Getter for easy access to form controls
  get newPassword() {
    return this.resetForm.get('newPassword');
  }

  // Custom validator to check if passwords match
  passwordMatchValidator(form: FormGroup) {
    const password = form.get('newPassword')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { mismatch: true };
  }

  onSubmit() {
    // Exit if form is invalid or token is missing
    if (this.resetForm.invalid || !this.token) return;

    this.isLoading = true;
    this.message = '';

    const payload = {
      token: this.token,
      newPassword: this.resetForm.value.newPassword
    };

    this.http.post('/api/auth/reset-password', payload).subscribe({
      next: () => {
        this.isSuccess = true;
        this.message = 'Password updated successfully! Redirecting to login...';
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (error) => {
        this.isSuccess = false;
        this.message = error.error?.message || 'Error resetting password. Please try again.';
      },
      complete: () => {
        this.isLoading = false;
      }
    });
  }
}