import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../login/auth.service';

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
    const user = localStorage.getItem('currentUser') ? JSON.parse(localStorage.getItem('currentUser')!) : null;
    
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }

    const isPatient = user.specialization?.toLowerCase() === 'patient';
    const redirectPath = isPatient ? '/profile-settings2' : '/professional-profile';
    
    setTimeout(() => {
      this.router.navigate([redirectPath]);
    }, 300);
  }
}