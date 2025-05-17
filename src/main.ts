import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { environment } from './environments/environment';
import { JwtHelperService, JwtModule } from '@auth0/angular-jwt';
import { importProvidersFrom } from '@angular/core';
import { appRoutes } from './app/app-routing.module'; // Import the exported routes
import { provideAnimations } from '@angular/platform-browser/animations'; // Required for Material

// Enable production mode if needed
if (environment.production) {
  enableProdMode();
}

export function tokenGetter() {
  return localStorage.getItem('auth_token');
}

bootstrapApplication(AppComponent, {
  providers: [
    provideHttpClient(),
    provideRouter(appRoutes), // Use the imported routes
    importProvidersFrom(
      JwtModule.forRoot({
        config: {
          tokenGetter: tokenGetter,
          allowedDomains: [environment.apiDomain], // Add your API domain
          disallowedRoutes: [`${environment.apiUrl}/auth/login`] // Add any excluded routes
        }
      })
    ),
    JwtHelperService,
     provideAnimations() // Must include this

  ]
}).catch(err => console.error(err));