import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { JwtHelperService, JWT_OPTIONS } from '@auth0/angular-jwt';
import { AuthService } from '../login/auth.service';
import { Observable } from 'rxjs';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  specialization: string;
  avatar?: string;
}

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
  imports: [CommonModule, RouterModule],
  providers: [
    { provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
    JwtHelperService,
    { provide: AuthService, useClass: AuthService }
  ]
})
export class HeaderComponent implements OnInit {
  isLoggedIn = false;
  userFirstName = '';
  userLastName = '';
  userEmail = '';
  userId = '';
  userAvatar = 'assets/dash/images/female-silhouette.jpg';

  constructor(
    private authService: AuthService,
    private jwtHelper: JwtHelperService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.checkLoginStatus();
  }

  get displayName(): string {
    if (this.userFirstName && this.userLastName) {
      return `${this.userFirstName} ${this.userLastName}`;
    }
    if (this.userFirstName) {
      return this.userFirstName;
    }
    if (this.userLastName) {
      return this.userLastName;
    }
    return this.userEmail || 'User';
  }

  checkLoginStatus(): void {
    this.isLoggedIn = this.authService.isAuthenticated();
    if (this.isLoggedIn) {
      this.loadUserData();
    }
  }

  loadUserData(): void {
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');

    if (userData) {
      try {
        const user: User = JSON.parse(userData);
        this.userFirstName = user.firstName || '';
        this.userLastName = user.lastName || '';
        this.userEmail = user.email || '';
        this.userId = user.id || '';
        this.userAvatar = user.avatar || 'assets/dash/images/female-silhouette.jpg';
      } catch (error) {
        console.error('Error parsing user data:', error);
        if (token) {
          this.loadUserFromToken(token);
        }
      }
    } else if (token) {
      this.loadUserFromToken(token);
    }
  }

  private loadUserFromToken(token: string | null): void {
    if (!token) return;
    
    try {
      const decoded = this.jwtHelper.decodeToken(token);
      this.userFirstName = decoded.given_name || decoded.firstName || '';
      this.userLastName = decoded.family_name || decoded.lastName || '';
      this.userEmail = decoded.email || '';
      this.userId = decoded.sub || decoded.userId || '';
    } catch (error) {
      console.error('Error decoding token:', error);
    }
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => this.handleLogout(),
      error: (err) => {
        console.error('Logout error:', err);
        this.handleLogout();
      }
    });
  }

  private handleLogout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    this.isLoggedIn = false;
    this.userFirstName = '';
    this.userLastName = '';
    this.userEmail = '';
    this.userId = '';
    this.router.navigate(['/login']);
  }
}