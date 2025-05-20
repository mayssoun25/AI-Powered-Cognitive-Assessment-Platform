import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent {
  isReportsOpen = false;
  isAuthOpen = false;
  isErrorOpen = false;

  toggleMenu(menu: string) {
    if (menu === 'reports') {
      this.isReportsOpen = !this.isReportsOpen;
    } else if (menu === 'auth') {
      this.isAuthOpen = !this.isAuthOpen;
    } else if (menu === 'error') {
      this.isErrorOpen = !this.isErrorOpen;
    }
  }
}