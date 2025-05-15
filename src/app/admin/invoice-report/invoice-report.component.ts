import { Component } from '@angular/core';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReportService } from './report.service';


@Component({
  selector: 'app-invoice-report',
  templateUrl: './invoice-report.component.html',
  styleUrls: ['./invoice-report.component.css'],
   standalone: true,
  imports: [ HeaderComponent, SidebarComponent, CommonModule, FormsModule ],
})
export class InvoiceReportComponent {
isAdmin: any;
  authService: any;
  currentPage: number | undefined;
  totalPages: any;
  toastr: any;
openDeleteModal(_t35: any) {
throw new Error('Method not implemented.');
}
  users: any[] = [];
  reportReason: string = '';
  userToReport: any;
  isLoading = false;
  router: any;

  constructor(private reportService: ReportService) {}

  ngOnInit() {
  this.checkAdminStatus();
  this.loadUsers();
}
  loadUsers(page: number = 1, searchTerm: string = ''): void {
    this.isLoading = true;
    
    this.reportService.getUsers(page, 10, searchTerm).subscribe({
      next: (response) => {
        this.users = response.users.map((user: any) => ({
          ...user,
          score: this.calculateUserScore(user) 
        }));
        this.currentPage = page;
        this.totalPages = response.total_pages;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading users:', err);
        this.isLoading = false;
        this.toastr.error('Failed to load users', 'Error');
      }
    });
  }

  private calculateUserScore(user: any): number {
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
        // Remove the user from the local array or refresh the list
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
  // Implement how you check admin status (from JWT, user service, etc.)
  // This is a simplified example:
  this.authService.getCurrentUser().subscribe((user: { isAdmin: boolean; }) => {
    this.isAdmin = user?.isAdmin || false;
  });
}


 handleSearch(searchTerm: string): void {
    console.log('Search initiated for:', searchTerm);
    // Implement search functionality
  }
    handleLogout(): void {
    console.log('Logging out...');
    this.router.navigate(['/admin/login']);
  }
}
