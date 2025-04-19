import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './login/login.component';
import { ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { SignupComponent } from './signup/signup.component';
import { IqTestComponent } from './iq-test/iq-test.component';
import { PatientProfileComponent } from './user-profile/user-profile.component';
import { FormsModule } from '@angular/forms';
import { ProfileSettingsComponent } from './profile-settings/profile-settings.component';
import { CognitiveGamesComponent } from './cognitive-games/cognitive-games.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { HomePageComponent } from './home-page/home-page.component';
import { ProfileSettings2Component } from './profile-settings2/profile-settings2.component';
import { ProfessionalProfileComponent } from './professional-profile/professional-profile.component';
import { AdminProfileComponent } from './admin/admin-profile/admin-profile.component';
import { AdminDashboardComponent } from './admin/admin-dashboard/admin-dashboard.component';
import { AdminSidebarComponent } from './admin/admin-sidebar/admin-sidebar.component';
import Chart from 'chart.js/auto';
import 'featherlight/release/featherlight.jquery.min.js';
import 'zone.js'; 
import {
  registerables
} from 'chart.js';

Chart.register(...registerables);

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    SignupComponent,
    PatientProfileComponent,
    ProfileSettingsComponent,
    ResetPasswordComponent,
    ForgotPasswordComponent,
    HomePageComponent,
    ProfileSettings2Component,
    ProfessionalProfileComponent,
    AdminProfileComponent,
    AdminDashboardComponent,
    AdminSidebarComponent,
    

 
    
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    ReactiveFormsModule,
    HttpClientModule,
    IqTestComponent,
    FormsModule,
    CognitiveGamesComponent,


  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
