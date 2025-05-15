import { Component } from '@angular/core';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from 'src/app/footer/footer.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent, 
    FooterComponent,
    SidebarComponent
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent {
  user = {
    id: '',
    name: '',
    dob: '',
    email: '',
    mobile: '',
    address: ''
  };

  password = {
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(private http: HttpClient, private router: Router) {
    this.loadAdminProfile();
  }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('admin_token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  loadAdminProfile(): void {
    this.isLoading = true;
    this.http.get<any>('/api/admin/profile', { headers: this.getAuthHeaders() })
      .pipe(
        catchError(error => {
          this.isLoading = false;
          this.errorMessage = 'Failed to load profile';
          if (error.status === 401) {
            this.router.navigate(['/admin/login']);
          }
          return throwError(error);
        })
      )
      .subscribe({
        next: (response) => {
          this.user = {
            id: response.id,
            name: response.name,
            dob: this.formatDate(response.dob),
            email: response.email,
            mobile: response.mobile,
            address: response.address
          };
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error loading profile:', error);
        }
      });
  }

  onSubmitPersonalDetails(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Prepare the data for the API
    const updateData = {
      name: this.user.name,
      dob: this.user.dob,
      mobile: this.user.mobile,
      address: this.user.address
    };

    this.http.put('/api/admin/profile', updateData, { headers: this.getAuthHeaders() })
      .pipe(
        catchError(error => {
          this.isLoading = false;
          this.errorMessage = 'Failed to update profile';
          return throwError(error);
        })
      )
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.successMessage = 'Profile updated successfully';
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error updating profile:', error);
        }
      });
  }

  onChangePassword(): void {
    if (this.password.newPassword !== this.password.confirmPassword) {
      this.errorMessage = 'New passwords do not match';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const passwordData = {
      old_password: this.password.oldPassword,
      new_password: this.password.newPassword
    };

    this.http.post('/api/admin/change-password', passwordData, { headers: this.getAuthHeaders() })
      .pipe(
        catchError(error => {
          this.isLoading = false;
          if (error.status === 401) {
            this.errorMessage = 'Old password is incorrect';
          } else {
            this.errorMessage = 'Failed to change password';
          }
          return throwError(error);
        })
      )
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.successMessage = 'Password changed successfully';
          this.password = { oldPassword: '', newPassword: '', confirmPassword: '' };
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error changing password:', error);
        }
      });
  }

  handleLogout(): void {
    this.http.post('/api/admin/logout', {}, { headers: this.getAuthHeaders() })
      .subscribe({
        next: () => {
          localStorage.removeItem('admin_token');
          this.router.navigate(['/admin/login']);
        },
        error: (error) => {
          console.error('Logout error:', error);
          localStorage.removeItem('admin_token');
          this.router.navigate(['/admin/login']);
        }
      });
  }

  private formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0]; // Returns YYYY-MM-DD format
  }

  handleSearch(searchTerm: string): void {
    console.log('Search initiated for:', searchTerm);
    // Implement search functionality if needed
  }
}