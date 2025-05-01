import { Component, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';
import { WelcomeComponent } from './welcome-page/welcome-page.component';
import { TestSelectionComponent } from './test-selection/test-selection.component';
import { TestPageComponent } from './test-page/test-page.component';
import { ResultsComponent } from './results-page/results-page.component';

type TestCategory = 'logical' | 'numerical' | 'memory';

@Component({
  selector: 'app-iq-test',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    HeaderComponent,
    FooterComponent,
    WelcomeComponent,
    TestSelectionComponent,
    TestPageComponent,
    ResultsComponent
  ],
  templateUrl: './iq-test.component.html',
  styleUrls: [    './css/base.css',
    './css/animations.css',
    './css/buttons.css',
    './css/cards.css',
    './css/test-selection.css',
    './css/test-page.css',
    './css/results-page.css',
    './css/progress.css',
    './css/responsive.css'],
    encapsulation: ViewEncapsulation.None
})
export class IqTestComponent {
  currentView: 'welcome' | 'test-selection' | 'test' | 'results' = 'welcome';
  currentTestType: TestCategory = 'logical'; // Changed to use TestCategory type
  score: number = 0;
  
  goToTestTypes() {
    this.currentView = 'test-selection';
  }

  startTest(type: TestCategory) { // Updated parameter type
    this.currentTestType = type;
    this.currentView = 'test';
  }

  onTestCompleted(score: number) {
    this.score = score;
    this.currentView = 'results';
  }

  restartTest() {
    this.currentView = 'test';
  }

  selectNewTest() {
    this.currentView = 'test-selection';
  }

  backToWelcome() {
    this.currentView = 'welcome';
  }
}