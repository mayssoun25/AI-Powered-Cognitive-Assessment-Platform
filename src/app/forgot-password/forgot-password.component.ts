import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css'],
  imports: [
    ReactiveFormsModule, CommonModule,
    HeaderComponent,
    FooterComponent
]
})
export class ForgotPasswordComponent {
  forgotForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });
  
  isLoading = false;
  message = '';
  isSuccess = false;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) {}

  get email() { return this.forgotForm.get('email'); }

  onSubmit() {
    if (this.forgotForm.invalid) return;
    
    this.isLoading = true;
    // Replace with your actual API endpoint
    this.http.post('/api/auth/forgot-password', this.forgotForm.value)
      .subscribe({
        next: () => {
          this.isSuccess = true;
          this.message = 'Password reset link sent to your email';
          this.isLoading = false;
          setTimeout(() => this.router.navigate(['/login']), 3000);
        },
        error: (err) => {
          this.isSuccess = false;
          this.message = err.error?.message || 'Error sending reset link';
          this.isLoading = false;
        }
      });
  }
}