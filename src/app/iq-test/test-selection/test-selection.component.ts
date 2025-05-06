import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type TestCategory = 'logical' | 'numerical' | 'memory';

@Component({
  selector: 'app-test-selection',
  templateUrl: './test-selection.component.html',
  styleUrls: ['./test-selection.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule],
})
export class TestSelectionComponent {
  @Output() testSelected = new EventEmitter<TestCategory>();
  @Output() back = new EventEmitter<void>();

  testTypes: TestCategory[] = ['logical', 'numerical', 'memory'];
  
  getTestTypeName(type: TestCategory): string {
    const typeNames = {
      logical: 'Logical Reasoning',
      numerical: 'Numerical Reasoning',
      memory: 'Memory & Attention'
    };
    return typeNames[type] || 'IQ Test';
  }

  getTestDescription(type: TestCategory): string {
    const descriptions = {
      logical: 'Solve puzzles and identify patterns.',
      numerical: 'Solve mathematical problems quickly.',
      memory: 'Memorize sequences and recall words.'
    };
    return descriptions[type] || '';
  }

  handleImageError(event: any) {
    event.target.style.display = 'none'; // or set a fallback image
    // event.target.src = 'assets/dash/images/default.png';
  }
}