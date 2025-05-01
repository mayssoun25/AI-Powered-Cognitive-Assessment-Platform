import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IQQuestion as ImportedIQQuestion, TestCategory } from '../iq-test.interfaces';

type Difficulty = 'easy' | 'medium' | 'hard' | 'very hard';

interface LocalIQQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  difficulty: Difficulty;
  memorizationContent?: string;
  explanation?: string;
  testType?: string;
}

@Component({
  selector: 'app-test-page',
  templateUrl: './test-page.component.html',
  styleUrls: ['./test-page.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})


export class TestPageComponent {
  @Input() testType: TestCategory = 'logical'; // Initialize with default value
  @Output() testCompleted = new EventEmitter<number>();
  @Output() cancelTest = new EventEmitter<void>();

  memorizationPhase = false;
  memorizationTimer: any;
  memorizationTime = 5000;
  showMemorizationContent = false;
  currentTestIndex = 0;
  currentTest: LocalIQQuestion | null = null;
  selectedOption = '';
  isCorrect: boolean | null = null;
  testStarted = true;
  isTestCompleted = false;
  score = 0;
  totalQuestions = 0;
  showNextButton = false;
  allQuestions: LocalIQQuestion[] = [];

  testCategories = {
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
    numerical: {
      level1: [
        {
          question: 'What is 7 × 8?',
          options: ['48', '56', '64'],
          correctAnswer: '56',
          difficulty: 'easy'
        },
        {
          question: 'What is 15 + 27?',
          options: ['32', '42', '52'],
          correctAnswer: '42',
          difficulty: 'easy'
        },
        {
          question: 'What is 100 ÷ 4?',
          options: ['20', '25', '30'],
          correctAnswer: '25',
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
          question: 'What is 3/4 as a percentage?',
          options: ['25%', '50%', '75%'],
          correctAnswer: '75%',
          difficulty: 'medium'
        },
        {
          question: 'What is 15% of 200?',
          options: ['15', '30', '45'],
          correctAnswer: '30',
          difficulty: 'medium'
        },
        {
          question: 'Solve: 5² + 3³ = ?',
          options: ['25', '34', '52'],
          correctAnswer: '52',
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
          question: 'What is the average of 12, 15, 18, and 23?',
          options: ['15', '17', '19'],
          correctAnswer: '17',
          difficulty: 'hard'
        },
        {
          question: 'What is 7! (7 factorial)?',
          options: ['5040', '720', '40320'],
          correctAnswer: '5040',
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
          question: 'What is the next prime number after 37?',
          options: ['39', '41', '43'],
          correctAnswer: '41',
          difficulty: 'very hard'
        },
        {
          question: 'What is the value of π rounded to 4 decimal places?',
          options: ['3.1415', '3.1416', '3.1429'],
          correctAnswer: '3.1416',
          difficulty: 'very hard'
        },
        {
          question: 'What is the area of a circle with radius 5?',
          options: ['25π', '50π', '100π'],
          correctAnswer: '25π',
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
          question: 'What was the sequence of numbers?',
          options: ['1-3-5', '2-4-6', '3-5-7'],
          correctAnswer: '2-4-6',
          difficulty: 'easy',
          memorizationContent: '2, 4, 6'
        },
        {
          question: 'Which animal was not mentioned?',
          options: ['Dog', 'Cat', 'Bird', 'Fish'],
          correctAnswer: 'Fish',
          difficulty: 'easy',
          memorizationContent: 'Dog, Cat, Bird'
        },
        {
          question: 'What was the order of shapes?',
          options: ['Circle, Square, Triangle', 'Square, Triangle, Circle', 'Triangle, Circle, Square'],
          correctAnswer: 'Square, Triangle, Circle',
          difficulty: 'easy',
          memorizationContent: 'Square, Triangle, Circle'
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
          question: 'Which word was third in the sequence?',
          options: ['Apple', 'Banana', 'Orange', 'Grape'],
          correctAnswer: 'Orange',
          difficulty: 'medium',
          memorizationContent: 'Apple, Banana, Orange, Grape'
        },
        {
          question: 'What was the 4-digit number?',
          options: ['1357', '2468', '3579'],
          correctAnswer: '2468',
          difficulty: 'medium',
          memorizationContent: '2-4-6-8'
        },
        {
          question: 'Which direction was not mentioned?',
          options: ['North', 'East', 'South', 'West'],
          correctAnswer: 'West',
          difficulty: 'medium',
          memorizationContent: 'North, East, South'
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
          question: 'What was the sequence of letters?',
          options: ['A-C-E-G', 'B-D-F-H', 'C-E-G-I'],
          correctAnswer: 'A-C-E-G',
          difficulty: 'hard',
          memorizationContent: 'A, C, E, G'
        },
        {
          question: 'Which month was not in the list?',
          options: ['January', 'March', 'May', 'July'],
          correctAnswer: 'July',
          difficulty: 'hard',
          memorizationContent: 'January, March, May'
        },
        {
          question: 'What was the order of operations?',
          options: ['Add, Subtract, Multiply', 'Multiply, Add, Subtract', 'Subtract, Multiply, Add'],
          correctAnswer: 'Add, Subtract, Multiply',
          difficulty: 'hard',
          memorizationContent: 'Add, Subtract, Multiply'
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
          question: 'Which chemical element was not listed?',
          options: ['H', 'He', 'Li', 'Be'],
          correctAnswer: 'Be',
          difficulty: 'very hard',
          memorizationContent: 'H, He, Li'
        },
        {
          question: 'What was the sequence of mathematical constants?',
          options: ['π, e, φ', 'e, φ, π', 'φ, π, e'],
          correctAnswer: 'π, e, φ',
          difficulty: 'very hard',
          memorizationContent: 'pi, e, phi'
        },
        {
          question: 'Which programming language was not mentioned?',
          options: ['Python', 'Java', 'C++', 'Ruby'],
          correctAnswer: 'Ruby',
          difficulty: 'very hard',
          memorizationContent: 'Python, Java, C++'
        }
      ]
    }
  };

  ngOnInit() {
    this.loadQuestions();
  }

  loadQuestions() {
    if (!this.testType) return;
    
    const category = this.testType as keyof typeof this.testCategories;
    this.allQuestions = [
      ...this.testCategories[category].level1,
      ...this.testCategories[category].level2,
      ...this.testCategories[category].level3,
      ...this.testCategories[category].level4
    ].map(question => ({
      ...question,
      difficulty: question.difficulty as Difficulty
    }));
    this.totalQuestions = this.allQuestions.length;
    this.currentTestIndex = 0;
    this.score = 0;
    this.loadCurrentQuestion();
  }

  loadCurrentQuestion(): void {
    this.currentTest = this.allQuestions[this.currentTestIndex];
    this.selectedOption = '';
    this.isCorrect = null;
    this.showNextButton = false;

    this.memorizationPhase = !!this.currentTest?.memorizationContent;
    this.showMemorizationContent = !!this.currentTest?.memorizationContent;

    if (this.currentTest?.memorizationContent) {
      this.startMemorizationPhase();
    }
  }

  startMemorizationPhase(): void {
    console.log('Starting memorization phase with content:', this.currentTest?.memorizationContent);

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
    if (!this.testType) return;

    clearTimeout(this.memorizationTimer);
    this.showNextButton = false;
    this.isCorrect = null;
    this.selectedOption = '';
    this.memorizationPhase = false;

    if (this.currentTestIndex < this.totalQuestions - 1) {
      this.currentTestIndex++;
      this.loadCurrentQuestion();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      this.completeTest();
    }
  }

  previousTest(): void {
    if (!this.testType || this.currentTestIndex <= 0) return;

    clearTimeout(this.memorizationTimer);
    this.currentTestIndex--;
    this.loadCurrentQuestion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  selectAnswer(option: string): void {
    this.selectedOption = option;
  }

  submitAnswer(): void {
    if (!this.selectedOption || !this.currentTest) return;
    
    this.isCorrect = this.selectedOption === this.currentTest.correctAnswer;
    if (this.isCorrect) this.score++;
    this.showNextButton = true;
    
    setTimeout(() => {
      const feedbackSection = document.querySelector('.feedback-section');
      if (feedbackSection) feedbackSection.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }

  completeTest(): void {
    const finalScore = Math.floor((this.score / this.totalQuestions) * 100);
    this.isTestCompleted = true;
    this.testCompleted.emit(finalScore);
  }

  getOptionDisplay(option: string): string {
    return option;
  }
  
  getOptionValue(option: string): string {
    return option;
  }

  getCorrectAnswerDisplay(): string {
    if (!this.currentTest) return '';
    return this.currentTest.correctAnswer;
  }

  getDifficultyLevel(difficulty: Difficulty): string {
    const levelMap = {
      'easy': 'Level 1: Easy',
      'medium': 'Level 2: Medium',
      'hard': 'Level 3: Hard',
      'very hard': 'Level 4: Very Hard'
    };
    return levelMap[difficulty] || difficulty;
  }

  getTestTypeName(type: string): string {
    const typeNames: Record<string, string> = {
      logical: 'Logical Reasoning',
      numerical: 'Numerical Reasoning',
      memory: 'Memory & Attention'
    };
    return typeNames[type] || 'IQ Test';
  }

  getDifficultyClass(): string {
    return this.currentTest?.difficulty.toLowerCase().replace(' ', '-') || '';
  }
}