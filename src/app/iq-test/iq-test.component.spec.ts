import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IQTestComponent } from './iq-test.component';

describe('IQTestComponent', () => {
  let component: IQTestComponent;
  let fixture: ComponentFixture<IQTestComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [IQTestComponent]
    });
    fixture = TestBed.createComponent(IQTestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
