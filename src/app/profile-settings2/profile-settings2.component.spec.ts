import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProfileSettings2Component } from './profile-settings2.component';

describe('ProfileSettings2Component', () => {
  let component: ProfileSettings2Component;
  let fixture: ComponentFixture<ProfileSettings2Component>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ProfileSettings2Component]
    });
    fixture = TestBed.createComponent(ProfileSettings2Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
