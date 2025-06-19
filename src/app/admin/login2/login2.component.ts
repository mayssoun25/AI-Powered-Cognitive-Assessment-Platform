import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-login2',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login2.component.html',
  styleUrls: ['./login2.component.css']
})
export class Login2Component {
  loginData = {
    email: 'maysounhamdouni@gmail.com',
    password: 'Admin123'
  };

  isLoading = false;
  errorMessage = '';
  showPassword = false;

  constructor(private http: HttpClient, private router: Router) {}

  onSubmit() {
    this.isLoading = true;
    this.errorMessage = '';

    this.http.post<any>(`${environment.apiUrl}/api/admin/login`, this.loginData)
      .subscribe({
        next: (response) => {
          localStorage.setItem('admin_token', response.access_token);
          localStorage.setItem('admin_data', JSON.stringify(response.admin));
          this.router.navigate(['/admin/profile']);
        },
        error: (error) => {
          this.isLoading = false;
          if (error.status === 404) {
            this.errorMessage = 'API endpoint not found. Check backend service.';
          } else if (error.status === 401) {
            this.errorMessage = 'Invalid credentials';
          } else {
            this.errorMessage = 'Login failed. Please try again.';
          }
        }
      });
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }
}