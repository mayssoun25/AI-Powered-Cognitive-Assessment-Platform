import { Component } from '@angular/core';
import { HeaderComponent } from "../header/header.component";
import { FooterComponent } from '../footer/footer.component';
import { UserScoresHistoryComponent } from '../user-scores-history/user-scores-history.component';

@Component({
  selector: 'app-profile-settings2',
  templateUrl: './profile-settings2.component.html',
  styleUrls: ['./profile-settings2.component.css'],
  imports: [HeaderComponent, FooterComponent, UserScoresHistoryComponent],
})
export class ProfileSettings2Component {

}
