import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../admin.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit {
  @Output() search = new EventEmitter<string>();
  adminName: string = 'Admin'; 
  adminAvatar: string = 'assets/dash/images/male-silhouette.jpg';

  constructor(private adminService: AdminService, private router: Router) {}

  ngOnInit(): void {
    this.loadAdminProfile();
  }

  loadAdminProfile(): void {
    if (!localStorage.getItem('admin_token')) {
      this.router.navigate(['/admin/login2']);
      return;
    }

    this.adminService.getProfile().subscribe({
      next: (response) => {
        this.adminName = response.name || 'Admin';
      },
      error: (error) => {
        console.error('Failed to load admin profile:', error);
        if (error.status === 401) {
          this.router.navigate(['/admin/login2']);
        }
      }
    });
  }

  onSearch(event: Event) {
    event.preventDefault();
    const searchTerm = (event.target as HTMLFormElement).querySelector('input')?.value;
    if (searchTerm) {
      this.search.emit(searchTerm);
    }
  }

  onLogout() {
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
