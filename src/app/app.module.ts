import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { JwtHelperService, JWT_OPTIONS } from '@auth0/angular-jwt';
import { CommonModule } from '@angular/common';
import { WelcomeComponent } from './iq-test/welcome-page/welcome-page.component';
import { TestSelectionComponent } from './iq-test/test-selection/test-selection.component';
import { TestPageComponent } from './iq-test/test-page/test-page.component';
import { ResultsComponent } from './iq-test/results-page/results-page.component';



@NgModule({
  providers: [
    { provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
    JwtHelperService
  ],
  declarations: [


    // other components
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    ReactiveFormsModule,
    HttpClientModule,
    FormsModule,
    CommonModule
    // other modules

  ],
 
})
export class AppModule { }
