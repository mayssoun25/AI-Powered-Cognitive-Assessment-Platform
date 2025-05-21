import { Component } from '@angular/core';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from './report.service';
import { AuthService } from '../../login/auth.service'; // Add this import
import { Router } from '@angular/router'; // Add this import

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
    private authService: AuthService, // Inject AuthService
    private router: Router // Inject Router
  ) {}


ngOnInit() {
  if (!this.authService.isAuthenticated()) {
    this.router.navigate(['/login']); // Redirect to login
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
      
      // Special handling for pagination errors
      if (err.message.includes('Invalid page')) {
        // Reset to first page
        this.loadUsers(1, searchTerm);
      }
    }
  });
}
  searchTerm(page: number, arg1: number, searchTerm: any) {
    throw new Error('Method not implemented.');
  }

  public calculateUserScore(user: any): number {
    return user.gameStats?.averageScore || 0;
  }

  openReportModal(user: any) {
    this.userToReport = user;
    this.reportReason = '';
    // Show modal logic
  }

  submitReport() {
    if (this.reportReason.trim() && this.userToReport) {
      this.reportService.reportUser(this.userToReport._id, this.reportReason)
        .subscribe({
          next: (response) => {
            alert('User reported successfully!');
            // Close modal logic
          },
          error: (error) => {
            console.error('Error reporting user:', error);
            alert('Failed to report user. Please try again.');
          }
        });
    } else {
      alert('Please provide a reason for reporting.');
    }
  }

  deleteUser(user: any) {
    if (confirm(`Are you sure you want to delete ${user.name}? This action cannot be undone.`)) {
      this.reportService.deleteUser(user._id).subscribe({
        next: () => {
          this.users = this.users.filter(u => u._id !== user._id);
          alert('User deleted successfully');
        },
        error: (err) => {
          console.error('Error deleting user:', err);
          alert('Failed to delete user');
        }
      });
    }
  }

  checkAdminStatus() {
    // Check admin status using the injected authService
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
