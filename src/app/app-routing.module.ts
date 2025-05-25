import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

// Public Components
import { LoginComponent } from './login/login.component';
import { SignupComponent } from './signup/signup.component';
import { HomePageComponent } from './home-page/home-page.component';
import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';

// Profile Components
import { ProfileRedirectComponent } from './profile-redirect/profile-redirect.component';
import { ProfileSettings2Component } from './profile-settings2/profile-settings2.component';
import { ProfessionalProfileComponent } from './professional-profile/professional-profile.component';

// Test/Games Components
import { IqTestComponent } from './iq-test/iq-test.component';
import { CognitiveGamesComponent } from './cognitive-games/cognitive-games.component';
import { UserScoresHistoryComponent } from './user-scores-history/user-scores-history.component';

// Admin Components
import { DashboardComponent } from './admin/dashboard/dashboard.component';
import { DataTablesComponent } from './admin/data-tables/data-tables.component';
import { Error404Component } from './admin/error-404/error-404.component';
import { Error500Component } from './admin/error-500/error-500.component';
import { ForgotPassword2Component } from './admin/forgot-password2/forgot-password2.component';
import { InvoiceReportComponent } from './admin/invoice-report/invoice-report.component';
import { Login2Component } from './admin/login2/login2.component';
import { PatientListComponent } from './admin/patient-list/patient-list.component';
import { ProfileComponent } from './admin/profile/profile.component';
import { RegisterComponent } from './admin/register/register.component';
import { TestPageComponent } from './iq-test/test-page/test-page.component';
import { RecommendationComponent } from './recommendation/recommendation.component';
import { HealthProDashboardComponent } from './professional-dashboard/professional-dashboard.component';
import { AddQuestionComponent } from './create-test/create-test.component';
import { ReportComponent } from './generate-report/generate-report.component';
import { ReportListComponent } from './report-list/report-list.component';

// Export routes for potential standalone use
export const appRoutes: Routes = [
  // Public routes
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomePageComponent },
  { path: 'login', component: LoginComponent },
  { path: 'signup', component: SignupComponent },
  { path: 'forgot-password', component: ForgotPasswordComponent },
  { path: 'reset-password', component: ResetPasswordComponent },

  // Profile redirection system
  { 
    path: 'profile', 
    component: ProfileRedirectComponent 
  },
  { 
    path: 'profile-settings2', 
    component: ProfileSettings2Component,
    data: { profileType: 'patient' }

  },
  { 
    path: 'professional-profile', 
    component: ProfessionalProfileComponent,
    data: { profileType: 'professional' } 
  },

  // IQ Test with child routes
  { 
    path: 'iq-test', 
    component: IqTestComponent,
    children: [
      { path: '', redirectTo: 'welcome', pathMatch: 'full' },
      { path: 'welcome', component: IqTestComponent, data: { view: 'welcome' } },
      { path: 'test-selection', component: IqTestComponent, data: { view: 'test-selection' } },
      { path: 'test/:type', component: IqTestComponent, data: { view: 'test' } },
      { path: 'results', component: IqTestComponent, data: { view: 'results' } },
      { path: 'iq-test/:category', component: TestPageComponent }

    ]
  },
  {path: 'add-test' , component: AddQuestionComponent},
  // Cognitive games
  { path: 'cognitive-games', component: CognitiveGamesComponent },

  // User scores
  { path: 'user-scores-history', component: UserScoresHistoryComponent },
  { path: 'recommendations', component: RecommendationComponent },

  // Admin routes
  { path: 'admin', redirectTo: 'admin/dashboard', pathMatch: 'full' },
  { path: 'admin/dashboard', component: DashboardComponent },
  { path: 'admin/data-tables', component: DataTablesComponent },
  { path: 'admin/error-404', component: Error404Component },
  { path: 'admin/error-500', component: Error500Component },
  { path: 'admin/forgot-password2', component: ForgotPassword2Component },
  { path: 'admin/invoice-report', component: InvoiceReportComponent },
  { path: 'admin/login2', component: Login2Component },
  { path: 'admin/patient-list', component: PatientListComponent },
  { path: 'admin/profile', component: ProfileComponent },
  { path: 'admin/register', component: RegisterComponent },
  { path: 'healthprodashboard' , component: HealthProDashboardComponent},
  { path: 'generate-report', component: ReportComponent },
  { path : 'report-list', component: ReportListComponent },
  // Fallback route (404 handling)
  { path: '**', redirectTo: 'admin/error-404' }
];

@NgModule({
  imports: [RouterModule.forRoot(appRoutes, { 
    onSameUrlNavigation: 'reload',
    scrollPositionRestoration: 'enabled',
    enableTracing: false // Set to true for debugging routes
  })],
  exports: [RouterModule]
})
export class AppRoutingModule { }