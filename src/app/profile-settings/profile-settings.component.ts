import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';



@Component({
  selector: 'app-profile-settings',
  standalone: true,
  templateUrl: './profile-settings.component.html',
  styleUrls: ['./profile-settings.component.css'],
  imports: [
    FormsModule,
  ]

  
})

export class ProfileSettingsComponent {
  patientData = {
    firstName: 'Richard',
    lastName: 'Wilson',
    dob: '24-07-1983',
    email: 'richard@example.com',
    phone: '+1 202-555-0125',
    address: '806 Twin Willow Lane',
    city: 'Old Forge',
    state: 'Newyork',
    zipCode: '13420',
    country: 'United States',
    image: 'assets/img/patients/patient.jpg',
    age: '38 years',
    location: 'Newyork, USA'
  };

  onSubmit() {
    // Handle form submission here
    console.log('Form submitted:', this.patientData);
    // Typically you would call a service here to update the profile
  }
  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    
    if (file) {
      // Validate file type and size
      if (!file.type.match(/image\/(jpeg|png|gif)/)) {
        alert('Only JPG, PNG, or GIF images are allowed');
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        alert('File size should not exceed 2MB');
        return;
      }
      
      
  
      // Create a preview of the image
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.patientData.image = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }
  profileForm: FormGroup;

constructor(private fb: FormBuilder) {
  this.profileForm = this.fb.group({
    firstName: [this.patientData.firstName, Validators.required],
    // ... other form controls
  });
}

  isDropdownOpen = false;

toggleDropdown() {
  this.isDropdownOpen = !this.isDropdownOpen;
}
}
