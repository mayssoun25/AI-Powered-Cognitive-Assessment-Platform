import * as bootstrap from 'bootstrap';
import { ViewChild, ElementRef } from '@angular/core';
import { Component } from '@angular/core';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from './report.service';
import { AuthService } from '../../login/auth.service'; 
import { Router } from '@angular/router'; 
import { AdminService } from '../admin.service'; 
@Component({
  selector: 'app-invoice-report',
  templateUrl: './invoice-report.component.html',
  styleUrls: ['./invoice-report.component.css'],
  standalone: true,
  imports: [HeaderComponent, SidebarComponent, CommonModule, FormsModule],
})
export class InvoiceReportComponent {
getPages(): any {
throw new Error('Method not implemented.');
}
  errorMessage: string | undefined;
  pagination: any;
openDeleteModal(_t35: any) {
throw new Error('Method not implemented.');
}
  isAdmin = false;
  currentPage: number | undefined;
  totalPages: any;
  users: any[] = [];
  reportReason: string = '';
  userToReport: any;
  isLoading = false;

  constructor(
    private reportService: ReportService,
    private authService: AuthService, 
    private router: Router,
    private adminService: AdminService 
  ) {}

getUserGender(user: any): string {
  if (!user.gender) return 'N/A';
  return user.gender.charAt(0).toUpperCase() + user.gender.slice(1).toLowerCase();
}

ngOnInit() {
  if (!this.authService.isAuthenticated()) {
    this.router.navigate(['/login']); 
    return;
  }
  this.checkAdminStatus();
  this.loadUsers(1, '');
}

loadUsers(page: number = 1, searchTerm: string = '') {
  this.isLoading = true;
  this.errorMessage = undefined;

  this.reportService.getUsers(page, 10, searchTerm).subscribe({
    next: (response) => {
      console.log('First user data:', response.data.users[0]);
      console.log('API Response:', response);
      this.users = response.data.users;
      this.pagination = {
        currentPage: response.page || page,
        totalPages: response.total_pages || 1,
        totalItems: response.total || this.users.length
      };
      this.isLoading = false;
    },
    error: (err) => {
      console.error('Error loading users:', err);
      this.isLoading = false;
      this.errorMessage = err.message;
      
      if (err.message.includes('Invalid page')) {
        this.loadUsers(1, searchTerm);
      }
    }
  });
}
  searchTerm(page: number, arg1: number, searchTerm: any) {
    throw new Error('Method not implemented.');
  }

  @ViewChild('reportModal') reportModal!: ElementRef;
private modalInstance: bootstrap.Modal | undefined;


openReportModal(user: any) {
  this.userToReport = user;
  this.reportReason = '';
  const modal = new bootstrap.Modal(this.reportModal.nativeElement);
  modal.show();
  this.modalInstance = new bootstrap.Modal(this.reportModal.nativeElement);
  this.modalInstance.show();
}

closeModal() {
  if (this.modalInstance) {
    this.modalInstance.hide();
  }
}

submitReport() {
  if (!this.validateReportSubmission()) {
    return;
  }

  this.isLoading = true;
  
  this.reportService.reportUser(this.userToReport._id, this.reportReason.trim())
    .subscribe({
      next: (response) => this.handleReportResponse(response),
      error: (error) => this.handleReportError(error)
    });
}

private handleReportResponse(response: any): void {
  this.isLoading = false;
  
  // Determine notification status
  const notificationStatus = response.notifications?.email 
    ? 'The user has been successfully notified.'
    : 'The user was successfully reported but could not be notified.';
  
  // Prepare success message
  const successMessage = [
    '✅ Report submitted successfully!',
    notificationStatus,
    response.notifications?.email_error ? `(Reason: ${response.notifications.email_error})` : ''
  ].filter(Boolean).join('\n\n');

  // Show result to user
  alert(successMessage);
  
  // Reset form
  this.resetReportForm();
}

private handleReportError(error: any): void {
  this.isLoading = false;
  
  const errorMessage = [
    '⚠️ Failed to submit report',
    this.getErrorMessageFromStatus(error.status),
    error.error?.message || error.error?.error || ''
  ].filter(Boolean).join('\n\n');

  alert(errorMessage);
}

private getErrorMessageFromStatus(status: number): string {
  const messages: { [key: number]: string } = {
    400: 'Invalid request data',
    403: 'You are not authorized to report users',
    500: 'Server error occurred',
    0: 'Network connection problem'
  };
  return messages[status] || 'Please try again later';
}

private validateReportSubmission(): boolean {
  if (!this.reportReason.trim()) {
    alert('Please provide a reason for reporting.');
    return false;
  }

  if (!this.userToReport) {
    alert('No user selected for reporting.');
    return false;
  }

  return true;
}

private resetReportForm(): void {
  this.closeModal();
  this.reportReason = '';
  this.userToReport = null;
}


deleteUser(user: any) {
  if (confirm(`Are you sure you want to delete ${user.firstName || 'this user'}?`)) {
    this.isLoading = true;
    this.adminService.deleteUser(user._id).subscribe({
      next: () => {
        this.users = this.users.filter(u => u._id !== user._id);
        this.isLoading = false;
        alert('User deleted successfully');
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Full error:', err);
        
        let errorMessage = 'Failed to delete user';
        if (err.status === 403) {
          errorMessage = 'You do not have permission to delete users';
        } else if (err.status === 404) {
          errorMessage = 'User not found';
        } else if (err.status === 0) {
          errorMessage = 'Could not connect to server';
        }
        
        alert(errorMessage);
      }
    });
  }
}

  checkAdminStatus() {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser && 'isAdmin' in currentUser) {
      this.isAdmin = (currentUser as any).isAdmin || false;
    } else {
      this.isAdmin = false;
    }
  }

  handleSearch(searchTerm: string): void {
    console.log('Search initiated for:', searchTerm);
    this.loadUsers(1, searchTerm);
  }

  handleLogout(): void {
    this.authService.logout();
    this.router.navigate(['/admin/login2']);
  }
}
