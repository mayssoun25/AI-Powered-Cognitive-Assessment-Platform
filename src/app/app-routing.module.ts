import { Component, NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { SignupComponent } from './signup/signup.component';
import { IqTestComponent } from './iq-test/iq-test.component';
import { PatientProfileComponent } from './user-profile/user-profile.component';
import { ProfileSettingsComponent } from './profile-settings/profile-settings.component';
import { CognitiveGamesComponent } from './cognitive-games/cognitive-games.component';
import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { HomePageComponent } from './home-page/home-page.component';
import { ProfileSettings2Component } from './profile-settings2/profile-settings2.component';
import { ProfessionalProfileComponent } from './professional-profile/professional-profile.component';

const routes: Routes = [

  {path:'login',component:LoginComponent},
  {path:'signup',component:SignupComponent},
  {path:'iq-test',component:IqTestComponent},
  {path:'patient-profile',component:PatientProfileComponent},
  { path: 'profile-settings', component: ProfileSettingsComponent },
  {path: 'cognitive-games', component: CognitiveGamesComponent },
  {path: 'forgot-password', component: ForgotPasswordComponent },
  {path: 'reset-password', component: ResetPasswordComponent },
  { path: '', component: HomePageComponent },
  { path: 'home', component: HomePageComponent},
  { path: 'profile-settings2', component: ProfileSettings2Component },
  { path: 'professional-profile', component: ProfessionalProfileComponent },
  {path: '**', redirectTo: ''} // Redirect to home page for any unknown routes

];

@NgModule({
  imports: [RouterModule.forRoot(routes, { onSameUrlNavigation: 'reload' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
