import { Component } from '@angular/core';
import { HeaderComponent } from '../header/header.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { Router } from '@angular/router';
import { AdminService } from '../admin.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent, 
    SidebarComponent
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent {
  user = {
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

  constructor(
    private adminService: AdminService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadAdminProfile();
  }

  loadAdminProfile(): void {
    this.isLoading = true;
    this.adminService.getProfile().subscribe({
      next: (response) => {
        this.user = {
          name: response.name,
          dob: response.dob ? response.dob.split('T')[0] : '',
          email: response.email,
          mobile: response.mobile,
          address: response.address
        };
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Profile error:', error);
        this.isLoading = false;
        this.errorMessage = 'Failed to load profile';
        if (error.status === 401) {
          this.router.navigate(['/admin/login2']);
        }
      }
    });
  }

  onSubmitPersonalDetails(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.adminService.updateProfile({
      name: this.user.name,
      dob: this.user.dob,
      mobile: this.user.mobile,
      address: this.user.address
    }).subscribe({
      next: () => {
        this.isLoading = false;
        this.successMessage = 'Profile updated successfully';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = 'Failed to update profile';
        console.error('Error updating profile:', error);
      }
    });
  }

 onChangePassword(): void {
  // Client-side validation
  if (this.password.newPassword !== this.password.confirmPassword) {
    this.errorMessage = 'New passwords do not match';
    return;
  }

  if (this.password.newPassword.length < 8) {
    this.errorMessage = 'Password must be at least 8 characters';
    return;
  }

  this.isLoading = true;
  this.errorMessage = '';
  this.successMessage = '';

  this.adminService.changePassword({
    current_password: this.password.oldPassword,
    new_password: this.password.newPassword
  }).subscribe({
    next: () => {
      this.isLoading = false;
      this.successMessage = 'Password changed successfully';
      this.password = { oldPassword: '', newPassword: '', confirmPassword: '' };
      setTimeout(() => this.successMessage = '', 3000);
    },
    error: (error) => {
      this.isLoading = false;
      this.errorMessage = error.message || 'Failed to change password';
    }
  });
}

  handleLogout(): void {
    this.adminService.logout().subscribe({
      next: () => {
        localStorage.removeItem('admin_token');
        this.router.navigate(['/admin/login2']);
      },
      error: () => {
        localStorage.removeItem('admin_token');
        this.router.navigate(['/admin/login2']);
      }
    });
  }
}