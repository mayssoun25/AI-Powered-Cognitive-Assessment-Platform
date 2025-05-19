import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../login/auth.service';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';
import { ProfessionalService } from '../professional-profile/professional.service';
import { DatePipe } from '@angular/common';
import { finalize } from 'rxjs/operators';
import { ErrorResponse, UserUpdateResponse } from '../login/auth.model';
import { Router } from '@angular/router';

interface Professional {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialization: string | string[];
  gender: string;
  accountStatus?: string;
  createdAt: string;
  birthday: string;
  biography?: string | null;
  clinicName?: string | null;
  clinicAddress?: string | null;
  experiences?: Experience[];
  is_professional?: boolean;
}

interface Experience {
  hospitalName: string;
  from: string;
  to: string;
  designation: string;
}

interface ProfileForm {
  firstName: FormControl<string | null>;
  lastName: FormControl<string | null>;
  phone: FormControl<string | null>;
  gender: FormControl<string | null>;
  birthday: FormControl<string | null>;
  biography: FormControl<string | null>;
  specialization: FormControl<string | null>;
  clinicName: FormControl<string | null>;
  clinicAddress: FormControl<string | null>;
  experiences: FormArray<FormGroup<ExperienceForm>>;
}

interface ExperienceForm {
  hospitalName: FormControl<string | null>;
  from: FormControl<string | null>;
  to: FormControl<string | null>;
  designation: FormControl<string | null>;
}

@Component({
  selector: 'app-professional-profile',
  templateUrl: './professional-profile.component.html',
  styleUrls: ['./professional-profile.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    HeaderComponent,
    FooterComponent,
  ],
  providers: [DatePipe]
})
export class ProfessionalProfileComponent implements OnInit {
  profileForm: FormGroup<ProfileForm>;
  professional: Professional | null = null;
  isLoading = true;
  isUpdating = false;
  isEditing = false;
  error: string | null = null;
  successMessage: string | null = null;
  age: number | null = null;

  constructor(
    private fb: FormBuilder,
    private professionalService: ProfessionalService,
    public authService: AuthService,
    private datePipe: DatePipe,
    private router: Router
  ) {
    this.profileForm = this.fb.group<ProfileForm>({
      firstName: this.fb.control('', [Validators.required, Validators.maxLength(50)]),
      lastName: this.fb.control('', [Validators.required, Validators.maxLength(50)]),
      phone: this.fb.control('', [Validators.required, Validators.pattern(/^[0-9]{10,15}$/)]),
      gender: this.fb.control('', Validators.required),
      birthday: this.fb.control('', Validators.required),
      biography: this.fb.control('', [Validators.maxLength(1000)]),
      clinicName: this.fb.control('', [Validators.maxLength(100)]),
      clinicAddress: this.fb.control('', [Validators.maxLength(200)]),
      specialization: this.fb.control('', Validators.required),
      experiences: this.fb.array<FormGroup<ExperienceForm>>([])
    });
  }

ngOnInit(): void {
  
  if (!this.authService.getToken()) {
    console.error('Profile access denied - no token found');
    this.router.navigate(['/login']);
    
    return;
  }
  
  // Add a small delay to ensure auth state is initialized
  setTimeout(() => {
    this.verifyAuthAndLoadProfile();
  }, 100);

  
}



private verifyAuthAndLoadProfile(): void {
  // First check authentication state
  if (!this.authService.isAuthenticated()) {
    this.handleError('Please login to access this page');
    this.redirectToLogin();
    return;
  }

  // Then get user data
  const currentUser = this.authService.getCurrentUser();
  console.log('Current User Data:', currentUser); // Debug log
  
  // Handle both id and _id cases
  const userId = currentUser?.id || currentUser?.id;
  if (!userId) {
    this.handleError('User information not available. Please login again.');
    this.authService.clearAuth();
    this.redirectToLogin();
    return;
  }

  this.fetchProfessionalData(userId);
}


private fetchProfessionalData(userId: string): void {
  this.isLoading = true;
  this.error = null;

  this.professionalService.getProfessional(userId).pipe(
    finalize(() => this.isLoading = false) // Add finalize here
  ).subscribe({
    next: (response) => {
      if (!response) {
        this.handleError('Empty response from server');
        return;
      }
      
      this.professional = response;
      this.age = this.calculateAge(response.birthday);
      this.initializeForm();
    },
    error: (err) => {
      if (err.status === 401 || err.message === 'Session expired. Please login again') {
        this.authService.clearAuth();
        this.redirectToLogin();
      }
      this.handleApiError(err.error?.details || err.message || 'Failed to load profile');
    }
  });
}
  private handleApiError(error: any): void {
    if (error.status === 401) {
      this.authService.clearAuth();
      this.redirectToLogin();
    }
    this.handleError(error.error?.details || error.message || 'Failed to load profile');
  }

  private initializeForm(): void {
    if (!this.professional) return;

    // Clear existing experiences
    this.experiences.clear();

    this.profileForm.patchValue({
      firstName: this.professional.firstName,
      lastName: this.professional.lastName,
      phone: this.professional.phone,
      gender: this.professional.gender,
      birthday: this.formatDate(this.professional.birthday),
      biography: this.professional.biography || '',
      clinicName: this.professional.clinicName || '',
      clinicAddress: this.professional.clinicAddress || '',
      specialization: this.displaySpecialization(this.professional.specialization)
    });

    if (this.professional.experiences?.length) {
      this.professional.experiences.forEach(exp => {
        this.addExperience({
          ...exp,
          from: this.formatDate(exp.from) || '',
          to: this.formatDate(exp.to) || ''
        });
      });
    }
  }

  formatDate(dateString: string): string | null {
    if (!dateString) return null;
    try {
      const date = new Date(dateString);
      return this.datePipe.transform(date, 'yyyy-MM-dd') || dateString;
    } catch (e) {
      console.error('Date formatting error:', e);
      return dateString;
    }
  }

  redirectToLogin(): void {
    this.router.navigate(['/professional-profile']);
 
  }

  private handleError(message: string): void {
    this.error = message;
    this.isLoading = false;
    console.error('Error:', message);
    setTimeout(() => this.error = null, 5000);
  }

  enableEditing(): void {
    if (!this.professional) return;

    this.isEditing = true;
    if (this.experiences.length === 0) {
      this.addExperience();
    }
  }

  cancelEditing(): void {
    this.isEditing = false;
    this.initializeForm();
    this.error = null;
    this.successMessage = null;
  }

  updateProfile(): void {
    if (this.profileForm.invalid || !this.professional) {
      this.markFormAsTouched();
      return;
    }

    this.isUpdating = true;
    this.error = null;
    this.successMessage = null;

    const formData = this.prepareUpdateData();

    this.authService.updateProfessional(formData).pipe(
      finalize(() => this.isUpdating = false)
    ).subscribe({
      next: (response) => this.handleUpdateSuccess(response),
      error: (error) => this.handleUpdateError(error)
    });
  }

  private markFormAsTouched(): void {
    Object.values(this.profileForm.controls).forEach(control => {
      if (control instanceof FormControl) {
        control.markAsTouched();
      } else if (control instanceof FormArray) {
        control.controls.forEach(group => {
          if (group instanceof FormGroup) {
            Object.values(group.controls).forEach(subControl => {
              subControl.markAsTouched();
            });
          }
        });
      }
    });
  }

  private prepareUpdateData(): any {
    const formValues = this.profileForm.value;
    return {
      firstName: formValues.firstName || '',
      lastName: formValues.lastName || '',
      phone: formValues.phone || '',
      gender: formValues.gender || '',
      birthday: this.formatDateForBackend(formValues.birthday),
      biography: formValues.biography || '',
      specialization: formValues.specialization?.split(',').map((s: string) => s.trim()) || [],
      clinicName: formValues.clinicName || '',
      clinicAddress: formValues.clinicAddress || '',
      experiences: this.getExperiences().map(exp => ({
        ...exp,
        from: this.formatDateForBackend(exp.from),
        to: this.formatDateForBackend(exp.to)
      }))
    };
  }

  private formatDateForBackend(dateString: string | null | undefined): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch (e) {
      console.error('Date formatting error:', e);
      return dateString;
    }
  }

  private handleUpdateSuccess(response: UserUpdateResponse): void {
    this.successMessage = 'Profile updated successfully!';
    this.professional = response.user as Professional;
    this.age = this.calculateAge(response.user.birthday);
    this.isEditing = false;
    setTimeout(() => this.successMessage = null, 3000);
  }

  private handleUpdateError(error: ErrorResponse): void {
    console.error('Update failed:', error);
    this.error = error.details || error.error || 'Update failed. Please try again.';
    setTimeout(() => this.error = null, 5000);
  }

  calculateAge(birthday: string | Date): number {
    const birthDate = typeof birthday === 'string' ? new Date(birthday) : birthday;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  }

  displaySpecialization(specialization: string | string[] | undefined): string {
    if (!specialization) return '';
    return Array.isArray(specialization) ? specialization.join(', ') : specialization;
  }

  getFormattedDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  get experiences(): FormArray<FormGroup<ExperienceForm>> {
    return this.profileForm.controls.experiences;
  }

  addExperience(experience?: Partial<Experience>): void {
    const experienceGroup = this.fb.group<ExperienceForm>({
      hospitalName: this.fb.control(experience?.hospitalName || '', Validators.required),
      from: this.fb.control(experience?.from || '', Validators.required),
      to: this.fb.control(experience?.to || '', Validators.required),
      designation: this.fb.control(experience?.designation || '', Validators.required)
    });
    this.experiences.push(experienceGroup);
  }

  removeExperience(index: number): void {
    this.experiences.removeAt(index);
  }

  getExperiences(): Experience[] {
    return this.experiences.value.map(exp => ({
      hospitalName: exp.hospitalName || '',
      from: exp.from || '',
      to: exp.to || '',
      designation: exp.designation || ''
    }));
  }


}