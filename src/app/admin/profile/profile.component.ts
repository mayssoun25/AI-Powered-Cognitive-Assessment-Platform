// profile.component.ts
import { Component } from '@angular/core';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from 'src/app/footer/footer.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SidebarComponent } from '../sidebar/sidebar.component';
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent, 
    FooterComponent,
     SidebarComponent
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent {
  // You can add component logic here
  user = {
    name: 'Mayssoun Hamdouni',
    dob: '25 May 2003',
    email: 'maysounhamdouni@gmail.com',
    mobile: '305-310-5857',
    address: 'Sidi Bouzid,Tunisia.'
  };

  password = {
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  };
  router: any;

  onSubmitPersonalDetails() {
    // Handle personal details form submission
  }

  onChangePassword() {
    // Handle password change form submission
  }

   handleSearch(searchTerm: string): void {
    console.log('Search initiated for:', searchTerm);

  }
    handleLogout(): void {
    console.log('Logging out...');
    this.router.navigate(['/admin/login']);
  }
}