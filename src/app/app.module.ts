import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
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
import { RouterModule } from '@angular/router';
import { AppComponent } from './app.component';
import { CommonModule } from '@angular/common';




@NgModule({
declarations: [
],

  
imports: [
  BrowserModule,
  AppRoutingModule,
  ReactiveFormsModule,
  HttpClientModule,
  CommonModule,  HttpClientModule,
  
  FormsModule,
  ResetPasswordComponent,
  CognitiveGamesComponent,
  AppComponent,
  LoginComponent,
  ProfileSettingsComponent,
  ForgotPasswordComponent,
  HomePageComponent,
  ProfileSettings2Component,
  ProfessionalProfileComponent,
  PatientProfileComponent,
  SignupComponent,
  IqTestComponent,
  RouterModule,
],
bootstrap: []
})

export class AppModule { }
