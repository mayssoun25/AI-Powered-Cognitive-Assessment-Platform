import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CognitiveGamesComponent } from './cognitive-games.component';

describe('CognitiveGamesComponent', () => {
  let component: CognitiveGamesComponent;
  let fixture: ComponentFixture<CognitiveGamesComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CognitiveGamesComponent]
    });
    fixture = TestBed.createComponent(CognitiveGamesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
