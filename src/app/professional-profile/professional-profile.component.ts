import { Component } from '@angular/core';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';

@Component({
  selector: 'app-professional-profile',
  templateUrl: './professional-profile.component.html',
  styleUrls: ['./professional-profile.component.css'],
  imports: [HeaderComponent, FooterComponent],
  standalone: true
})
export class ProfessionalProfileComponent {

}
