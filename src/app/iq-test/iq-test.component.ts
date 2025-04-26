import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { FormsModule } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Router } from '@angular/router';
import { HeaderComponent } from '../header/header.component';
import { FooterComponent } from '../footer/footer.component';


type Difficulty = 'easy' | 'medium' | 'hard' | 'very hard';

interface IQQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  difficulty: Difficulty;
  image?: string;
  memorizationContent?: string;
}

type TestCategory = 'logical' | 'visual' | 'numerical' | 'memory';

interface IQTestLevel {
  level1: IQQuestion[];
  level2: IQQuestion[];
  level3: IQQuestion[];
  level4: IQQuestion[];
}

interface IQTestCategory {
  logical: IQTestLevel;
  visual: IQTestLevel;
  numerical: IQTestLevel;
  memory: IQTestLevel;
}

@Component({
  selector: 'app-iq-test',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, HeaderComponent, FooterComponent],
  templateUrl: './iq-test.component.html',
  styleUrls: ['./iq-test.component.css'],
})
export class IqTestComponent  {
  
  showWelcome: boolean = true;
  showIntro: boolean = false;
  showTest: boolean = false;
  memorizationPhase: boolean = false;
  memorizationTimer: any;
  memorizationTime: number = 5000;
  showMemorizationContent: boolean = false;
  testCategories: IQTestCategory = {
    logical: {
      level1: [
        {
          question: 'If all cats are animals, and all animals are mammals, are all cats mammals?',
          options: ['Yes', 'No'],
          correctAnswer: 'Yes',
          difficulty: 'easy'
        },
        {
          question: 'Which word does not belong: apple, banana, orange, carrot?',
          options: ['apple', 'banana', 'orange', 'carrot'],
          correctAnswer: 'carrot',
          difficulty: 'easy'
        },
        {
          question: 'If today is Monday, what day will it be in 3 days?',
          options: ['Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          correctAnswer: 'Thursday',
          difficulty: 'easy'
        },
        {
          question: 'Which is the odd one out: square, circle, triangle, chair?',
          options: ['square', 'circle', 'triangle', 'chair'],
          correctAnswer: 'chair',
          difficulty: 'easy'
        }
      ],
      level2: [
        {
          question: 'Which word does not belong: Apple, Banana, Carrot, Dog?',
          options: ['Apple', 'Banana', 'Carrot', 'Dog'],
          correctAnswer: 'Dog',
          difficulty: 'medium'
        },
        {
          question: 'Complete the analogy: Book is to reading as fork is to ___',
          options: ['Eating', 'Writing', 'Cooking', 'Cutting'],
          correctAnswer: 'Eating',
          difficulty: 'medium'
        },
        {
          question: 'If some doctors are scientists and all scientists are researchers, then some doctors must be researchers.',
          options: ['True', 'False', 'Uncertain'],
          correctAnswer: 'True',
          difficulty: 'medium'
        },
        {
          question: 'What comes next: 2, 4, 6, 8, ___?',
          options: ['9', '10', '12', '14'],
          correctAnswer: '10',
          difficulty: 'medium'
        }
      ],
      level3: [
        {
          question: 'What is the next letter in the sequence: A, E, I, M, Q, __?',
          options: ['U', 'V', 'W'],
          correctAnswer: 'U',
          difficulty: 'hard'
        },
        {
          question: 'If in a code, "COMPUTER" is "PMOCRETU", how is "KEYBOARD" written?',
          options: ['YEKROADB', 'YEKDROAB', 'YEKDRAOB', 'YEKDRABO'],
          correctAnswer: 'YEKDRAOB',
          difficulty: 'hard'
        },
        {
          question: 'Three friends have ages that are consecutive prime numbers. The sum is 41. What is the oldest age?',
          options: ['11', '13', '17', '19'],
          correctAnswer: '17',
          difficulty: 'hard'
        },
        {
          question: 'If all Bloops are Razzies and all Razzies are Lazzies, are all Bloops definitely Lazzies?',
          options: ['Yes', 'No', 'Maybe'],
          correctAnswer: 'Yes',
          difficulty: 'hard'
        }
      ],
      level4: [
        {
          question: 'In a room of 23 people, what is the probability two people share the same birthday?',
          options: ['10%', '50%', '75%', '90%'],
          correctAnswer: '50%',
          difficulty: 'very hard'
        },
        {
          question: 'If 3 workers can build 3 fences in 3 hours, how many fences can 6 workers build in 6 hours?',
          options: ['6', '9', '12', '18'],
          correctAnswer: '12',
          difficulty: 'very hard'
        },
        {
          question: 'What is the next number in the sequence: 2, 3, 5, 7, 11, 13, 17, 19, 23, __?',
          options: ['25', '27', '29', '31'],
          correctAnswer: '29',
          difficulty: 'very hard'
        },
        {
          question: 'A man builds a house rectangular all sides face south. A bear walks by. What color is the bear?',
          options: ['Black', 'White', 'Brown', 'No bear'],
          correctAnswer: 'White',
          difficulty: 'very hard'
        }
      ]
    },
    visual: {
      level1: [
        {
          question: 'Which shape is symmetrical?',
          options: ['Option A', 'Option B', 'Option C'],
          correctAnswer: 'Option B',
          difficulty: 'easy',
          image: 'assets/images/symmetry-easy.png'
        },
        {
          question: 'Which shape is a triangle?',
          options: ['Shape A', 'Shape B', 'Shape C'],
          correctAnswer: 'Shape A',
          difficulty: 'easy',
          image: 'assets/images/shapes-easy.png'
        },
        {
          question: 'Which color is missing from the rainbow sequence?',
          options: ['Red', 'Blue', 'Green', 'Purple'],
          correctAnswer: 'Purple',
          difficulty: 'easy',
          image: 'assets/images/rainbow-easy.png'
        },
        {
          question: 'Which figure is identical to the given shape?',
          options: ['A', 'B', 'C', 'D'],
          correctAnswer: 'B',
          difficulty: 'easy',
          image: 'assets/images/identical-shape.png'
        }
      ],
      level2: [
        {
          question: 'Which cube net can form a perfect cube?',
          options: ['Net A', 'Net B', 'Net C'],
          correctAnswer: 'Net A',
          difficulty: 'medium',
          image: 'assets/images/cube-net.png'
        },
        {
          question: 'Which image is the mirror reflection of the given shape?',
          options: ['Option 1', 'Option 2', 'Option 3'],
          correctAnswer: 'Option 2',
          difficulty: 'medium',
          image: 'assets/images/mirror-image.png'
        },
        {
          question: 'How many triangles are in this figure?',
          options: ['5', '6', '7', '8'],
          correctAnswer: '6',
          difficulty: 'medium',
          image: 'assets/images/triangle-count.png'
        },
        {
          question: 'Which shape completes the pattern?',
          options: ['Shape A', 'Shape B', 'Shape C'],
          correctAnswer: 'Shape B',
          difficulty: 'medium',
          image: 'assets/images/pattern-completion-medium.png'
        }
      ],
      level3: [
        {
          question: 'How many squares are in this figure?',
          options: ['14', '16', '18', '20'],
          correctAnswer: '16',
          difficulty: 'hard',
          image: 'assets/images/count-squares.png'
        },
        {
          question: 'Which 3D shape has this 2D development?',
          options: ['Cube', 'Pyramid', 'Cylinder', 'Cone'],
          correctAnswer: 'Pyramid',
          difficulty: 'hard',
          image: 'assets/images/3d-development.png'
        },
        {
          question: 'Which pattern completes the sequence?',
          options: ['Pattern A', 'Pattern B', 'Pattern C'],
          correctAnswer: 'Pattern B',
          difficulty: 'hard',
          image: 'assets/images/pattern-completion.png'
        },
        {
          question: 'What does this shape look like when folded?',
          options: ['Option X', 'Option Y', 'Option Z'],
          correctAnswer: 'Option Y',
          difficulty: 'hard',
          image: 'assets/images/folded-shape.png'
        }
      ],
      level4: [
        {
          question: 'Which 3D shape matches this 2D projection?',
          options: ['Shape A', 'Shape B', 'Shape C'],
          correctAnswer: 'Shape B',
          difficulty: 'very hard',
          image: 'assets/images/3d-projection.png'
        },
        {
          question: 'How many edges does this complex 3D shape have?',
          options: ['12', '14', '16', '18'],
          correctAnswer: '14',
          difficulty: 'very hard',
          image: 'assets/images/3d-edges.png'
        },
        {
          question: 'Which isometric view matches the given orthographic projections?',
          options: ['View A', 'View B', 'View C'],
          correctAnswer: 'View B',
          difficulty: 'very hard',
          image: 'assets/images/isometric-match.png'
        },
        {
          question: 'What is the minimum number of colors needed to color this map?',
          options: ['2', '3', '4', '5'],
          correctAnswer: '4',
          difficulty: 'very hard',
          image: 'assets/images/map-coloring.png'
        }
      ]
    },
    numerical: {
      level1: [
        {
          question: 'What is 7 × 8?',
          options: ['48', '56', '64'],
          correctAnswer: '56',
          difficulty: 'easy'
        },
        {
          question: 'What is 15 + 23?',
          options: ['28', '38', '48'],
          correctAnswer: '38',
          difficulty: 'easy'
        },
        {
          question: 'What is half of 100?',
          options: ['25', '50', '75'],
          correctAnswer: '50',
          difficulty: 'easy'
        },
        {
          question: 'What is 12 × 5?',
          options: ['50', '60', '70'],
          correctAnswer: '60',
          difficulty: 'easy'
        }
      ],
      level2: [
        {
          question: 'What is the next number: 2, 4, 8, 16, ___?',
          options: ['24', '32', '64'],
          correctAnswer: '32',
          difficulty: 'medium'
        },
        {
          question: 'What is 25% of 200?',
          options: ['25', '50', '75'],
          correctAnswer: '50',
          difficulty: 'medium'
        },
        {
          question: 'If a train travels 60 miles in 1 hour, how far will it travel in 3 hours?',
          options: ['120 miles', '180 miles', '240 miles'],
          correctAnswer: '180 miles',
          difficulty: 'medium'
        },
        {
          question: 'What is 3/4 as a percentage?',
          options: ['25%', '50%', '75%'],
          correctAnswer: '75%',
          difficulty: 'medium'
        }
      ],
      level3: [
        {
          question: 'If 3x + 7 = 22, what is x?',
          options: ['3', '5', '7'],
          correctAnswer: '5',
          difficulty: 'hard'
        },
        {
          question: 'What is the square root of 144?',
          options: ['10', '12', '14'],
          correctAnswer: '12',
          difficulty: 'hard'
        },
        {
          question: 'What is the next number in the Fibonacci sequence: 0, 1, 1, 2, 3, 5, 8, ___?',
          options: ['11', '12', '13'],
          correctAnswer: '13',
          difficulty: 'hard'
        },
        {
          question: 'What is 7² + 4³?',
          options: ['49', '64', '113'],
          correctAnswer: '113',
          difficulty: 'hard'
        }
      ],
      level4: [
        {
          question: 'What is the sum of the first 50 odd numbers?',
          options: ['1250', '2500', '5000'],
          correctAnswer: '2500',
          difficulty: 'very hard'
        },
        {
          question: 'If 5 machines take 5 minutes to make 5 widgets, how long would 100 machines take to make 100 widgets?',
          options: ['1 minute', '5 minutes', '100 minutes'],
          correctAnswer: '5 minutes',
          difficulty: 'very hard'
        },
        {
          question: 'What is the smallest positive integer divisible by all integers from 1 to 10?',
          options: ['2520', '5040', '7560'],
          correctAnswer: '2520',
          difficulty: 'very hard'
        },
        {
          question: 'What is the value of π to 4 decimal places?',
          options: ['3.1415', '3.1416', '3.1428'],
          correctAnswer: '3.1416',
          difficulty: 'very hard'
        }
      ]
    },
    memory: {
      level1: [
        {
          question: 'Which color was not shown?',
          options: ['Red', 'Yellow', 'Blue', 'Green'],
          correctAnswer: 'Yellow',
          difficulty: 'easy',
          memorizationContent: 'Red, Blue, Green'
        },
        {
          question: 'What was the first number?',
          options: ['1', '3', '5'],
          correctAnswer: '1',
          difficulty: 'easy',
          memorizationContent: '1, 3, 5'
        },
        {
          question: 'Which shape was second?',
          options: ['○', '□', '△'],
          correctAnswer: '□',
          difficulty: 'easy',
          memorizationContent: '○ □ △'
        },
        {
          question: 'Which letter was last?',
          options: ['A', 'C', 'E'],
          correctAnswer: 'E',
          difficulty: 'easy',
          memorizationContent: 'A, C, E'
        }
      ],
      level2: [
        {
          question: 'What was the middle number?',
          options: ['5', '9', '2'],
          correctAnswer: '9',
          difficulty: 'medium',
          memorizationContent: '5-9-2'
        },
        {
          question: 'Which word was third?',
          options: ['Dog', 'Cat', 'Bird', 'Fish'],
          correctAnswer: 'Bird',
          difficulty: 'medium',
          memorizationContent: 'Dog, Cat, Bird, Fish'
        },
        {
          question: 'Which symbol was first?',
          options: ['★', '☆'],
          correctAnswer: '★',
          difficulty: 'medium',
          memorizationContent: '★ ☆ ★'
        },
        {
          question: 'What was third in the sequence?',
          options: ['up', 'down', 'left', 'right'],
          correctAnswer: 'left',
          difficulty: 'medium',
          memorizationContent: 'up, down, left, right'
        }
      ],
      level3: [
        {
          question: 'Which symbol was second?',
          options: ['▲', '▼', '◀', '▶'],
          correctAnswer: '▼',
          difficulty: 'hard',
          memorizationContent: '▲ ▼ ◀ ▶'
        },
        {
          question: 'What was the sum of first and last numbers?',
          options: ['11', '13', '16'],
          correctAnswer: '16',
          difficulty: 'hard',
          memorizationContent: '7-2-4-9'
        },
        {
          question: 'Which color was between Orange and Blue?',
          options: ['Purple', 'Orange', 'Green', 'Blue'],
          correctAnswer: 'Green',
          difficulty: 'hard',
          memorizationContent: 'Purple, Orange, Green, Blue'
        },
        {
          question: 'What was the second item?',
          options: ['♠', '5', '♥', '8'],
          correctAnswer: '5',
          difficulty: 'hard',
          memorizationContent: '♠ 5 ♥ 8'
        }
      ],
      level4: [
        {
          question: 'What was the 5-digit number?',
          options: ['74925', '74295', '74952'],
          correctAnswer: '74925',
          difficulty: 'very hard',
          memorizationContent: '7-4-9-2-5'
        },
        {
          question: 'Which items were in even positions?',
          options: ['A, C, E, G', '3, 5, 7', 'A, 3, C, 5'],
          correctAnswer: '3, 5, 7',
          difficulty: 'very hard',
          memorizationContent: 'A, 3, C, 5, E, 7, G'
        },
        {
          question: 'Which shape was in the center?',
          options: ['Circle', 'Square', 'Triangle', 'Diamond'],
          correctAnswer: 'Square',
          difficulty: 'very hard',
          memorizationContent: '3×3 grid with shapes',
          image: 'assets/images/memory-matrix.png'
        },
        {
          question: 'What was the order of symbols?',
          options: ['⚤, ⚢, ⚣, ⚡, ⚥', '⚡, ⚢, ⚣, ⚤, ⚥', '⚡, ⚢, ⚤, ⚣, ⚥'],
          correctAnswer: '⚤, ⚢, ⚣, ⚡, ⚥',
          difficulty: 'very hard',
          memorizationContent: '⚡, ⚢, ⚣, ⚤, ⚥'
        }
      ]
    }
  };

  currentTestType: TestCategory | null = null;
  currentTestIndex: number = 0;
  currentTest: IQQuestion | null = null;
  selectedOption: string = '';
  isCorrect: boolean | null = null;
  testStarted: boolean = false;
  testCompleted: boolean = false;
  score: number = 0;
  totalQuestions: number = 0;
  showNextButton: boolean = false;
  allQuestions: IQQuestion[] = [];

  constructor(private http: HttpClient, private router: Router) {}

  getDifficultyLevel(difficulty: Difficulty): string {
    const levelMap: Record<Difficulty, string> = {
      'easy': 'Level 1: Easy',
      'medium': 'Level 2: Medium',
      'hard': 'Level 3: Hard',
      'very hard': 'Level 4: Very Hard'
    };
    return levelMap[difficulty] || difficulty;
  }

  goToTestTypes(): void {
    this.showWelcome = false;
    this.showIntro = true;
  }

  startTest(testType: TestCategory): void {
    if (!this.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.currentTestType = testType;
    this.currentTestIndex = 0;
    this.allQuestions = [
      ...this.testCategories[testType].level1,
      ...this.testCategories[testType].level2,
      ...this.testCategories[testType].level3,
      ...this.testCategories[testType].level4
    ];
    this.totalQuestions = this.allQuestions.length;
    
    this.showIntro = false;
    this.showTest = true;
    this.testStarted = true;
    this.testCompleted = false;
    this.score = 0;
    this.loadCurrentQuestion();
  }

  loadCurrentQuestion(): void {
    this.currentTest = this.allQuestions[this.currentTestIndex];
    this.selectedOption = '';
    this.isCorrect = null;
    this.showNextButton = false;

    this.memorizationPhase = !!this.currentTest.memorizationContent;
    
    if (this.currentTest.memorizationContent) {
      this.startMemorizationPhase();
    }
}

  startMemorizationPhase(): void {
    this.memorizationPhase = true;
    this.showMemorizationContent = true;
    
    this.memorizationTimer = setTimeout(() => {
      this.showMemorizationContent = false;
    }, this.memorizationTime);
  }

  skipMemorization(): void {
    clearTimeout(this.memorizationTimer);
    this.showMemorizationContent = false;
  }

  nextTest(): void {
    if (!this.currentTestType) return;

    clearTimeout(this.memorizationTimer);
    this.showNextButton = false;
    this.isCorrect = null;
    this.selectedOption = '';
    this.memorizationPhase = false;

    if (this.currentTestIndex < this.totalQuestions - 1) {
      this.currentTestIndex++;
      this.loadCurrentQuestion();
    } else {
      this.completeTest();
    }
  }

  previousTest(): void {
    if (!this.currentTestType || this.currentTestIndex <= 0) return;

    clearTimeout(this.memorizationTimer);
    this.currentTestIndex--;
    this.loadCurrentQuestion();
  }

  selectAnswer(option: string): void {
    this.selectedOption = option;
  }

  submitAnswer(): void {
    if (!this.selectedOption || !this.currentTest) return;
    
    this.isCorrect = this.selectedOption === this.currentTest.correctAnswer;
    
    if (this.isCorrect) {
      this.score++;
    }

    this.showNextButton = true;
  }

  completeTest(): void {
    this.testCompleted = true;
    this.showTest = false;
    this.score = Math.floor((this.score / this.totalQuestions) * 100);
  }

  restartTest(): void {
    if (this.currentTestType) {
      this.startTest(this.currentTestType);
    }
  }

  selectNewTest(): void {
    this.showIntro = true;
    this.showTest = false;
    this.testStarted = false;
    this.testCompleted = false;
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('authToken');
  }

  getScoreMessage(): string {
    if (this.score >= 90) return 'Excellent! You have exceptional skills in this area.';
    if (this.score >= 75) return 'Great job! You performed well above average.';
    if (this.score >= 50) return 'Good effort! Your performance is average.';
    return 'Keep practicing! You can improve with more effort.';
  }

  getScoreClass(): string {
    if (this.score >= 90) return 'excellent';
    if (this.score >= 75) return 'good';
    if (this.score >= 50) return 'average';
    return 'poor';
  }

  getTestTypeName(type: TestCategory | null): string {
    const typeNames: Record<TestCategory, string> = {
      logical: 'Logical Reasoning',
      visual: 'Visual-Spatial',
      numerical: 'Numerical Reasoning',
      memory: 'Memory & Attention'
    };
    return type ? typeNames[type] : 'IQ Test';
  }

  getDifficultyClass(): string {
    if (!this.currentTest?.difficulty) return '';
    return this.currentTest.difficulty.toLowerCase().replace(' ', '-');
  }

  onNewsletterSubmit(): void {
    console.log('Newsletter subscription submitted');
    alert('Thank you for subscribing to our newsletter!');
  }


}