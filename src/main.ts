import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { environment } from './environments/environment';
import { JwtHelperService, JwtModule } from '@auth0/angular-jwt';
import { importProvidersFrom } from '@angular/core';
import { appRoutes } from './app/app-routing.module'; 
import { provideAnimations } from '@angular/platform-browser/animations'; 

if (environment.production) {
  enableProdMode();
}

export function tokenGetter() {
  return localStorage.getItem('auth_token');
}

bootstrapApplication(AppComponent, {
  providers: [
    provideHttpClient(),
    provideRouter(appRoutes), 
    importProvidersFrom(
      JwtModule.forRoot({
        config: {
          tokenGetter: tokenGetter,
          allowedDomains: [environment.apiDomain],
          disallowedRoutes: [`${environment.apiUrl}/auth/login`] 
        }
      })
    ),
    JwtHelperService,
     provideAnimations() 

  ]
}).catch(err => console.error(err));