import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { SignupComponent } from './signup/signup.component';
import { IqTestComponent } from './iq-test/iq-test.component';
import { PatientProfileComponent } from './user-profile/user-profile.component';
import { CognitiveGamesComponent } from './cognitive-games/cognitive-games.component';
import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { HomePageComponent } from './home-page/home-page.component';
import { ProfileSettings2Component } from './profile-settings2/profile-settings2.component';
import { ProfessionalProfileComponent } from './professional-profile/professional-profile.component';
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
import { ReviewsComponent } from './admin/reviews/reviews.component';
import { UserScoresHistoryComponent } from './user-scores-history/user-scores-history.component';


export const routes: Routes = [

  {path:'login',component:LoginComponent},
  {path:'signup',component:SignupComponent},
  {path:'iq-test',component:IqTestComponent},
  {path:'patient-profile',component:PatientProfileComponent},
  {path: 'cognitive-games', component: CognitiveGamesComponent },
  {path: 'forgot-password', component: ForgotPasswordComponent },
  {path: 'reset-password', component: ResetPasswordComponent },
  { path: '', component: HomePageComponent },
  { path: 'home', component: HomePageComponent},
  { path: 'profile-settings2', component: ProfileSettings2Component },
  { path: 'professional-profile', component: ProfessionalProfileComponent },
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
  { path: 'admin/reviews', component: ReviewsComponent },
  { path: 'user-scores-history', component: UserScoresHistoryComponent },
  {path: '**', redirectTo: ''} ,

  { 
    path: 'iq-test', 
    component: IqTestComponent,
    children: [
      { path: '', redirectTo: 'welcome', pathMatch: 'full' },
      { path: 'welcome', component: IqTestComponent, data: { view: 'welcome' } },
      { path: 'test-selection', component: IqTestComponent, data: { view: 'test-selection' } },
      { path: 'test/:type', component: IqTestComponent, data: { view: 'test' } },
      { path: 'results', component: IqTestComponent, data: { view: 'results' } }
    ]
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { 
    onSameUrlNavigation: 'reload',
    scrollPositionRestoration: 'enabled'
  })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
