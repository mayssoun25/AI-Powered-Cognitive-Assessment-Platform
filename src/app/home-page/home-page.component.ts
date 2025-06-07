import { Component } from '@angular/core';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';
import { FeedbackListComponent } from '../feedback-list/feedback-list.component';

@Component({

  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  styleUrls: ['./home-page.component.css'],
  imports: [HeaderComponent,FooterComponent, FeedbackListComponent]
})
export class HomePageComponent {

}
