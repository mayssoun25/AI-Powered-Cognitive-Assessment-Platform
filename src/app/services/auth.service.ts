import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private postLoginRedirect: string | null = null;
  private redirectState: string | null = null;
  private isAuthenticated = false;

  constructor(private router: Router) {}

  isLoggedIn(): boolean {
    return this.isAuthenticated;
  }

  isReturningFromLogin(): boolean {
    return sessionStorage.getItem('returningFromLogin') === 'true';
  }

  setPostLoginRedirect(url: string): void {
    this.postLoginRedirect = url;
  }

  setRedirectState(state: string): void {
    this.redirectState = state;
  }

  // Other existing AuthService methods...
}