// profile.component.ts
import { Component } from '@angular/core';
import { HeaderComponent } from "../../header/header.component";
import { FooterComponent } from 'src/app/footer/footer.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent, 
    FooterComponent
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent {
  // You can add component logic here
  user = {
    name: 'John Doe',
    dob: '24 Jul 1983',
    email: 'johndoe@example.com',
    mobile: '305-310-5857',
    address: '4663 Agriculture Lane, Miami, Florida - 33165, United States.'
  };

  password = {
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  onSubmitPersonalDetails() {
    // Handle personal details form submission
  }

  onChangePassword() {
    // Handle password change form submission
  }
}