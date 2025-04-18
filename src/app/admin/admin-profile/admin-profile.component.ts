import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';

@Component({
  selector: 'app-admin-profile',
  templateUrl: './admin-profile.component.html',
  styleUrls: ['./admin-profile.component.css']
})
export class AdminProfileComponent implements OnInit {
  activeTab = 'about';
  editProfileForm!: FormGroup;
  changePasswordForm!: FormGroup;
  
  user = {
    firstName: 'Ryan',
    lastName: 'Taylor',
    email: 'ryantaylor@admin.com',
    mobile: '305-310-5857',
    dob: '24-07-1983',
    address: '4663 Agriculture Lane',
    city: 'Miami',
    state: 'Florida',
    zipCode: '33165',
    country: 'United States',
    role: 'Administrator',
    avatar: 'assets/img/profiles/avatar-01.jpg',
    about: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'
  };

  constructor(private fb: FormBuilder) { }

  ngOnInit(): void {
    this.initForms();
  }

  initForms(): void {
    this.editProfileForm = this.fb.group({
      firstName: [this.user.firstName, Validators.required],
      lastName: [this.user.lastName, Validators.required],
      dob: [this.user.dob, Validators.required],
      email: [this.user.email, [Validators.required, Validators.email]],
      mobile: [this.user.mobile, Validators.required],
      address: [this.user.address],
      city: [this.user.city],
      state: [this.user.state],
      zipCode: [this.user.zipCode],
      country: [this.user.country],
      about: [this.user.about]
    });

    this.changePasswordForm = this.fb.group({
      oldPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const newPassword = control.get('newPassword');
    const confirmPassword = control.get('confirmPassword');
    
    if (!newPassword || !confirmPassword) {
      return null;
    }
    
    return newPassword.value === confirmPassword.value ? null : { mismatch: true };
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  onSubmitProfile(): void {
    if (this.editProfileForm.valid) {
      Object.assign(this.user, this.editProfileForm.value);
      console.log('Profile updated:', this.user);
    }
  }

  onSubmitPassword(): void {
    if (this.changePasswordForm.valid) {
      const { oldPassword, newPassword } = this.changePasswordForm.value;
      console.log('Password changed');
      this.changePasswordForm.reset();
    }
  }
}