import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { JwtHelperService, JWT_OPTIONS } from '@auth0/angular-jwt';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
  imports: [CommonModule, RouterModule],
  providers: [
    // Provide JWT configuration and service
    { provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
    JwtHelperService,
    AuthService
  ]
})
export class HeaderComponent implements OnInit {
  isLoggedIn = false;
  userName = 'User';
  userId = '';

  constructor(
    private authService: AuthService,
    private jwtHelper: JwtHelperService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.checkLoginStatus();
  }

  checkLoginStatus(): void {
    this.isLoggedIn = this.authService.isLoggedIn();
    if (this.isLoggedIn) {
      this.loadUserData();
    }
  }

  loadUserData(): void {
    const token = localStorage.getItem('auth_token');
    if (token) {
      try {
        const decoded = this.jwtHelper.decodeToken(token);
        this.userName = decoded.name || decoded.email || 'User';
        this.userId = decoded.sub || decoded.user_id || '';
      } catch (error) {
        console.error('Error decoding token:', error);
      }
    }
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.handleLogout();
      },
      error: (err) => {
        console.error('Logout error:', err);
        this.handleLogout(); // Force logout even if server fails
      }
    });
  }

  private handleLogout(): void {
    localStorage.removeItem('auth_token');
    this.isLoggedIn = false;
    this.router.navigate(['/login']);
  }
}