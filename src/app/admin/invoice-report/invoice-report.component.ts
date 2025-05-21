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

  public calculateUserScore(user: any): number {
    return user.gameStats?.averageScore || 0;
  }

  openReportModal(user: any) {
    this.userToReport = user;
    this.reportReason = '';
  }

  submitReport() {
    if (this.reportReason.trim() && this.userToReport) {
      this.reportService.reportUser(this.userToReport._id, this.reportReason)
        .subscribe({
          next: (response) => {
            alert('User reported successfully!');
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
  if (confirm(`Are you sure you want to delete ${user.firstname || 'this user'}?`)) {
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
