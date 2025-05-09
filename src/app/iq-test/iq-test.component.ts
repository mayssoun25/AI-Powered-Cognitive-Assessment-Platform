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
  styleUrls: [    
    './css/base.css',
    './css/animations.css',
    './css/buttons.css',
    './css/cards.css',
    './css/test-selection.css',
    './css/test-page.css',
    './css/results-page.css',
    './css/progress.css',
    './css/responsive.css'
  ],
  encapsulation: ViewEncapsulation.None
})
export class IqTestComponent {
  currentView: 'welcome' | 'test-selection' | 'test' | 'results' = 'welcome';
  currentTestType: TestCategory = 'logical';
  score: number = 0;
  totalQuestions: number = 0;
  questionsAnswered: number = 0;

  // Define number of questions per test type
  readonly testConfigurations = {
    logical: { totalQuestions: 16 },
    numerical: { totalQuestions: 16 },
    memory: { totalQuestions: 16 }
  };

  goToTestTypes() {
    this.currentView = 'test-selection';
  }

  startTest(type: TestCategory) {
    this.currentTestType = type;
    this.totalQuestions = this.testConfigurations[type].totalQuestions;
    this.currentView = 'test';
  }

  onTestCompleted(event: { score: number, answered: number }) {
    this.score = event.score;
    this.questionsAnswered = event.answered;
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