import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-profile-redirect',
  template: '<div class="loading">Loading your profile...</div>',
  styles: [`
    .loading {
      padding: 2rem;
      text-align: center;
      font-size: 1.2rem;
    }
  `]
})
export class ProfileRedirectComponent implements OnInit {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Get user from local storage
    const user = localStorage.getItem('currentUser') ? JSON.parse(localStorage.getItem('currentUser')!) : null;
    
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }

    // Determine redirect path
    const isPatient = user.specialization?.toLowerCase() === 'patient';
    const redirectPath = isPatient ? '/profile-settings2' : '/professional-profile';
    
    // Redirect after a brief delay for better UX
    setTimeout(() => {
      this.router.navigate([redirectPath]);
    }, 300);
  }
}