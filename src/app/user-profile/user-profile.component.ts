import { Component, Input } from '@angular/core';
import { Pipe, PipeTransform } from '@angular/core';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';

interface Patient {
  name: string;
  id: string;
  location: string;
  phone: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  image: string;
}

@Component({
  selector: 'app-patient-profile',
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.css'],
  imports: [HeaderComponent, FooterComponent]
})


export class PatientProfileComponent {
  @Input() patientData: any = {
    name: 'Richard Wilson',
    id: 'PT0016',
    location: 'Newyork, United States',
    phone: '+1 952 001 8563',
    age: 38,
    gender: 'male', 
    image: 'assets/dash/images/patient-profile.png',
  };
  

  get genderIcon(): string {
    switch(this.patientData.gender?.toLowerCase()) {
      case 'male': return 'mars';
      case 'female': return 'venus';
      default: return 'genderless';
    }
  }

  get genderText(): string {
    switch(this.patientData.gender?.toLowerCase()) {
      case 'male': return 'Male';
      case 'female': return 'Female';
      default: return 'Other';
    }
  }
  
}
