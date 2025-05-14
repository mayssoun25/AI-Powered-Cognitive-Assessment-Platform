import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { CognitiveGamesService } from '../cognitive-games/cognitive-games.service';


// ==================== TYPE DEFINITIONS ====================
type GameCategory = 'memory' | 'attention' | 'problem_solving' | 'speed';
type SpecificGameType = 'flip_card' | 'picture_flash' | 'eagle_eye' | 'color_match' | 'pet_detective' | 'word_bubbles' | 'speed_match' | 'lost_in_migration';
type GameTab = GameCategory;

interface GameInfo {
  name: string;
  type: SpecificGameType;
  description: string;
}

interface Bird {
  type: string;
  position: number;
  matched: boolean;
  isTarget: boolean;
}

interface GameCategoryInfo {
  name: string;
  description: string;
  icon: string;
  tab: GameTab;
  games: GameInfo[];
}

interface PictureQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}

interface PictureLevel {
  name: string;
  viewTime: number;
  questionsCount: number;
  scoreMultiplier: number;
  images: {
    url: string;
    questions: PictureQuestion[];
  }[];
}

interface GameLevel {
  name: string;
  difficulty: number;
  description: string;
  settings: any;
}

// ==================== COMPONENT DEFINITION ====================
@Component({
  selector: 'app-cognitive-games',
  templateUrl: './cognitive-games.component.html',
  styleUrls: ['./cognitive-games.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, FooterComponent],
    providers: [CognitiveGamesService]  

})
export class CognitiveGamesComponent implements OnInit, OnDestroy {
    // Removed duplicate constructor

  // ==================== VIEW MANAGEMENT ====================
  currentView: 'intro' | 'categories' | 'game' | 'level_select' = 'intro';
  activeTab: GameTab | null = null;
  lastAnswerCorrect = false;
  answerSubmitted = false;

  // ==================== GAME DATA ====================
  gameCategories: GameCategoryInfo[] = [
    {
      name: 'Memory', description: 'Improve your memory skills with these games',
      icon: '🧠', tab: 'memory',
      games: [
        { name: 'Flip Card Memory', type: 'flip_card', description: 'Match pairs of cards to test your memory' },
        { name: 'Picture Flash', type: 'picture_flash', description: 'Remember details from flashed pictures' }
      ]
      
    },
    {
      name: 'Attention', description: 'Enhance your focus and attention',
      icon: '👀', tab: 'attention',
      games: [
        { name: 'Eagle Eye', type: 'eagle_eye', description: 'Identify matching birds quickly' },
        { name: 'Color Challenge', type: 'color_match', description: 'Advanced color recognition and reaction game' }
      ]
    },
    {
      name: 'Problem Solving', description: 'Challenge your problem-solving abilities',
      icon: '🧩', tab: 'problem_solving',
      games: [
        { name: 'Pet Detective', type: 'pet_detective', description: 'Use clues to identify the correct pet' },
        { name: 'Word Bubbles', type: 'word_bubbles', description: 'Form words from given letters' }
      ]
    },
    {
      name: 'Speed', description: 'Test and improve your reaction time',
      icon: '⚡', tab: 'speed',
      games: [
        { name: 'Speed Match', type: 'speed_match', description: 'Quickly match symbols' },
        { name: 'Lost in Migration', type: 'lost_in_migration', description: 'Identify bird directions quickly' }
      ]
    }
  ];

  currentSubGame: Record<GameTab, number> = {
    memory: 0, attention: 0, problem_solving: 0, speed: 0
  };

  gameLevels: Record<SpecificGameType, GameLevel[]> = {
    flip_card: [
      { name: 'Easy', difficulty: 1, description: '4 pairs (4x4 grid)', settings: { pairs: 4, gridColumns: 4, timeLimit: 120 } },
      { name: 'Medium', difficulty: 2, description: '8 pairs (4x4 grid)', settings: { pairs: 8, gridColumns: 4, timeLimit: 180 } },
      { name: 'Hard', difficulty: 3, description: '12 pairs (6x6 grid)', settings: { pairs: 12, gridColumns: 6, timeLimit: 240 } },
      { name: 'Expert', difficulty: 4, description: '16 pairs (8x8 grid)', settings: { pairs: 16, gridColumns: 8, timeLimit: 300 } }
    ],
    picture_flash: [
      { name: 'Easy', difficulty: 1, description: '10s view time, 3 questions', settings: { viewTime: 10, questionsCount: 3 } },
      { name: 'Medium', difficulty: 2, description: '7s view time, 4 questions', settings: { viewTime: 7, questionsCount: 4 } },
      { name: 'Hard', difficulty: 3, description: '5s view time, 5 questions', settings: { viewTime: 5, questionsCount: 5 } }
    ],
    eagle_eye: [
      { name: 'Beginner', difficulty: 1, description: '1 target bird', settings: { targetCount: 1, totalBirds: 12, timeLimit: 60 } },
      { name: 'Intermediate', difficulty: 2, description: '1-2 target birds', settings: { targetCount: 2, totalBirds: 16, timeLimit: 60 } },
      { name: 'Advanced', difficulty: 3, description: '1-3 target birds', settings: { targetCount: 3, totalBirds: 20, timeLimit: 60 } },
      { name: 'Expert', difficulty: 4, description: '2-4 target birds', settings: { targetCount: 4, totalBirds: 24, timeLimit: 60 } }
    ],
    color_match: [
      { name: 'Level 1', difficulty: 1, description: 'Word matching only', settings: { mode: 'word', timeLimit: 40 } },
      { name: 'Level 2', difficulty: 2, description: 'Color matching only', settings: { mode: 'color', timeLimit: 35 } },
      { name: 'Level 3', difficulty: 3, description: 'Word or color matching', settings: { mode: 'word_or_color', timeLimit: 30 } },
      { name: 'Level 4', difficulty: 4, description: 'Match or no-match', settings: { mode: 'both', timeLimit: 30 } },
    ],
    pet_detective: [
      { name: 'Easy', difficulty: 1, description: '3 clues, 5 options', settings: { clueCount: 3, optionsCount: 5 } },
      { name: 'Medium', difficulty: 2, description: '2 clues, 6 options', settings: { clueCount: 2, optionsCount: 6 } },
      { name: 'Hard', difficulty: 3, description: '1 clue, 8 options', settings: { clueCount: 1, optionsCount: 8 } }
    ],
    word_bubbles: [
      { name: 'Easy', difficulty: 1, description: '4 letters, 2-3 words', settings: { letterCount: 4, minWords: 2, timeLimit: 120 } },
      { name: 'Medium', difficulty: 2, description: '5 letters, 3-4 words', settings: { letterCount: 5, minWords: 3, timeLimit: 120 } },
      { name: 'Hard', difficulty: 3, description: '6 letters, 4-5 words', settings: { letterCount: 6, minWords: 4, timeLimit: 120 } }
    ],
    speed_match: [
      { name: 'Slow', difficulty: 1, description: '3s per symbol', settings: { symbolTime: 3000, timeLimit: 60 } },
      { name: 'Medium', difficulty: 2, description: '2s per symbol', settings: { symbolTime: 2000, timeLimit: 60 } },
      { name: 'Fast', difficulty: 3, description: '1s per symbol', settings: { symbolTime: 1000, timeLimit: 60 } },
      { name: 'Lightning', difficulty: 4, description: '0.5s per symbol', settings: { symbolTime: 500, timeLimit: 60 } }
    ],
    lost_in_migration: [
      { name: 'Easy', difficulty: 1, description: 'Slow speed', settings: { speed: 1, timeLimit: 60 } },
      { name: 'Medium', difficulty: 2, description: 'Medium speed', settings: { speed: 1.5, timeLimit: 60 } },
      { name: 'Hard', difficulty: 3, description: 'Fast speed', settings: { speed: 2, timeLimit: 60 } },
      { name: 'Expert', difficulty: 4, description: 'Very fast speed', settings: { speed: 3, timeLimit: 60 } }
    ]
  };

  currentLevels: GameLevel[] = [];
  currentLevel: GameLevel | null = null;

  // ==================== GAME STATE VARIABLES ====================
  // Picture Flash Game
  pictureLevels: PictureLevel[] = [ 
    { 
      name: 'Easy', 
      viewTime: 10, 
      questionsCount: 3, 
      scoreMultiplier: 1,
      images: [
        {
          url: 'assets/memory-game/easy/montains-lake.jpg',
          questions: [
            {
              question: 'Was there any mountains ?',
              options: ['Yes', 'No'],
              correctAnswer: 'Yes'
            },
            {
              question: 'Is there snow visible on the mountain?',
              options: ['Yes', 'No'],
              correctAnswer: 'No'
            },
            {
              question: 'What body of water is in the foreground?',
              options: ['Lake', 'River', 'Ocean', 'Pond'],
              correctAnswer: 'Lake'
            },
            {
              question: 'Are there any man-made structures visible?',
              options: ['Yes', 'No'],
              correctAnswer: 'No'
            }
          ]
        },
        {
          url: 'assets/memory-game/easy/troppical-beach.jpg',
          questions: [
            {
              question: 'What is the primary color of the water?',
              options: ['Blue', 'Green', 'Gray', 'Brown'],
              correctAnswer: 'Blue'
            },
            {
              question: 'Are there any boats visible on the water?',
              options: ['Yes', 'No'],
              correctAnswer: 'No'
            },
            {
              question: 'Was there any trees ?',
              options: ['Yes','No'],
              correctAnswer: 'Yes'
            },
            {
              question: 'Is the sun setting or rising?',
              options: ['Setting', 'Rising', 'Neither', 'Cannot tell'],
              correctAnswer: 'Setting'
            }
          ]
        }
      ]
    },
    { 
      name: 'Medium', 
      viewTime: 7, 
      questionsCount: 4, 
      scoreMultiplier: 1.5,
      images: [
        {
          url: 'assets/memory-game/medium/Flowers.jpg',
          questions: [
            {
              question: 'What is the dominant flower color in the painting?',
              options: ['Blue', 'Red', 'Yellow', 'Purple'],
              correctAnswer: 'Red'
            },
            {
              question: 'Is there fog visible in the scene?',
              options: ['Yes', 'No'],
              correctAnswer: 'Yes'
            },
            {
              question: 'The flowers most resemble',
              options: ['Poppies', 'Roses', 'Tulips', 'Abstract shapes'],
              correctAnswer: 'Tulips'
            },
            {
              question: 'Some flowers appear',
              options: ['Freshly bloomed', 'Starting to wilt' ,  'Fully dried' , 'Impossible to tell'],
              correctAnswer: 'Freshly bloomed'
            }
          ]
        },
        {
          url: 'assets/memory-game/medium/house.jpg',
          questions: [
            {
              question: 'What is the primary color of the sofa?',
              options: ['Blue', 'Beige', 'Green', 'Patterned'],
              correctAnswer: 'Blue'
            },
            {
              question: 'What type of trees are reflecting in the water?',
              options: ['Pine', 'Oak', 'Maple', 'Birch'],
              correctAnswer: 'Pine'
            },
            {
              question: 'How many cushions are on the main seating?',
              options: ['2', '3' ,  '5' , 'None'],
              correctAnswer: '3'
            },
            {
              question: 'This living room style is best described as:',
              options: ['Industrial', 'Modern Scandinavian', 'Traditional', 'Bohemian'],
              correctAnswer: 'Traditional'
            }
          ]
        }
      ]
    },
    { 
      name: 'Hard', 
      viewTime: 5, 
      questionsCount: 5, 
      scoreMultiplier: 2,
      images: [
        {
          url: 'assets/memory-game/hard/street.jpeg',
          questions: [
            {
              question: 'What is the dominant color of the building facades?',
              options: ['Red brick', 'Gray concrete', 'Yellow stucco', 'Glass panels'],
              correctAnswer: 'Yellow stucco'
            },
            {
              question: 'Where is the crosswalk located?',
              options: ['Near the center of the image', 'Far left side', 'Not visible' , 'Next to a traffic light'],
              correctAnswer: 'Next to a traffic light'
            },
            {
              question: 'The tallest building is positioned:',
              options: ['On the left edge', 'In the background', 'Directly center', 'No tall buildings'],
              correctAnswer: 'On the left edge'
            },
            {
              question: 'This street is likely in:',
              options: ['A rural area', 'A downtown district' , 'A residential suburb' , 'An industrial zone'],
              correctAnswer: 'A downtown district'
            },
            {
              question: 'The time of day appears to be:',
              options: ['Sunrise', 'Midday', 'Night', 'Dusk'],
              correctAnswer: 'Midday'
            }
          ]
        },
        {
          url: 'assets/memory-game/hard/train-station.jpg',
          questions: [
            {
              question: 'How many train platforms are visible?',
              options: ['1', '2', '+4', 'None'],
              correctAnswer: '2'
            },
            {
              question: 'How many people are using phones?',
              options: ['None', '1', 'Most passengers', 'Can\'t see'],
              correctAnswer: '1'
            },
            {
              question: 'The station building is:',
              options: ['Small wooden structure', 'Modern glass tower' , 'Underground' , 'Repurposed warehouse'],
              correctAnswer: 'Repurposed warehouse'
            },
            {
              question: 'What is the color of the traffic light?',
              options: ['Green', 'Red', 'Orange', 'Can\'t tell'],
              correctAnswer: 'Red'
            },
            {
              question: 'Is there a clock visible?',
              options: ['Yes', 'No'],
              correctAnswer: 'No'
            }
          ]
        }
      ]
    }
  ];
  currentPictureLevel = this.pictureLevels[0];
  currentPictureIndex = 0;
  currentQuestions: PictureQuestion[] = [];
  currentQuestionIndex = 0;
  pictureShowing = false;
  pictureFlashCompleted = false;
  pictureFlashScore = 0;
  pictureFlashTimeLeft = 0;
  pictureFlashTimer: any;
  selectedAnswer: string | null = null;
  pictureFlashCorrectAnswers = 0;

  // Flip Card Memory Game
  fruitEmojis = ['🍎', '🍌', '🍒', '🍓', '🍊', '🍋', '🍉', '🍇', '🥝', '🍑', '🍍', '🥥', '🍈', '🍐', '🫐', '🍏'];
  memoryCards: { id: number, value: string, flipped: boolean, matched: boolean }[] = [];
  flippedCards: number[] = [];
  matchedPairs = 0;
  moveCount = 0;
  memoryGameCompleted = false;
  memoryGameTimer: any;
  memoryGameTime = 0;
  memoryScore = 0;

  // Attention Games
  birds: Bird[] = [];
  targetBird = '';
  eagleScore = 0;
  eagleTimeLeft = 60;
  eagleTimer: any;
  eagleActive = false;
  birdTypes = ['🐦', '🦅', '🦉', '🦆', '🦜', '🦚'];
  eagleStreak = 0;
  eagleLevel = 1;
  eagleCorrectSelection = -1;
  eagleWrongSelection = -1;
  eagleTargetCount = 1;
  eagleTotalBirds = 12;

  // Color Match Game
  colorMatchActive = false;
  colorMatchScore = 0;
  colorMatchTimeLeft = 60;
  colorMatchTimer: any;
  colorMatchRound = 0;
  colorMatchLevel = 1;
  colorMatchStreak = 0;
  colorWords = ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'ORANGE', 'PINK', 'BROWN'];
  colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'brown'];
  colorMatchModes: ('word' | 'color' | 'both')[] = ['word', 'color', 'both'];
  currentMode: 'word' | 'color' | 'both' = 'word';
  currentColorWord = '';
  currentDisplayText = '';
  currentDisplayColor = '';
  currentColor1: string = '';
  currentColor2: string = '';
  colorOptions = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'brown'];

  // Problem Solving Games
  petClues: string[] = [];
  possiblePets: string[] = [];
  correctPet = '';
  petDetectiveScore = 0;
  petDetectiveActive = false;
  petOptions = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼'];

  wordBubblesLetters = '';
  wordBubblesWords: string[] = [];
  userWordInput = '';
  wordBubblesScore = 0;
  wordBubblesTimeLeft = 120;
  wordBubblesTimer: any;
  wordBubblesActive = false;
  wordBubblesFound: string[] = [];

  // Speed Games
  speedMatchSymbols = ['★', '●', '▲', '■', '♥', '♦', '♣', '♠'];
  currentSpeedSymbol = '';
  previousSpeedSymbol = '';
  speedMatchScore = 0;
  speedMatchTimeLeft = 60;
  speedMatchTimer: any;
  speedMatchActive = false;
  speedMatchRounds = 0;

  migrationBirds: {direction: string, isTarget: boolean}[] = [];
  migrationScore = 0;
  migrationTimeLeft = 60;
  migrationTimer: any;
  migrationActive = false;
  directions = ['⬆️', '⬇️', '⬅️', '➡️'];

  constructor(private http: HttpClient, private gamesService: CognitiveGamesService) {
    this.initializeAllGames();
  }


ngOnInit(): void {
  this.loadInitialData();
  this.initializeAllGames();
}
  private loadInitialData(): void {
  // Load game categories from backend
  this.gamesService.getGameCategories().subscribe({
    next: (categories: string | any[]) => {
      if (categories && categories.length > 0) {
        if (Array.isArray(categories)) {
          this.gameCategories = categories;
        } else {
          console.error('Invalid data format for game categories:', categories);
        }
      }
      // Use local data if API fails or returns empty
    },
    error: (err: any) => {
      console.error('Failed to load game categories', err);
    }
  });

  // Load picture levels from backend
  this.gamesService.getPictureLevels().subscribe({
    next: (levels: string | any[]) => {
      if (levels && levels.length > 0) {
        if (Array.isArray(levels)) {
          this.pictureLevels = levels;
        } else {
          console.error('Invalid data format for picture levels:', levels);
        }
      }
    },
    error: (err: any) => {
      console.error('Failed to load picture levels', err);
    }
  });
}

  // ==================== TRACK BY FUNCTIONS ====================
  trackByTab(index: number, item: any): any { return item.tab; }
  trackByCardId(index: number, item: any): any { return item.id; }
  trackByLevel(index: number, item: GameLevel): any { return item.name; }
  trackByIndex(index: number): number { return index; }

  // ==================== VIEW NAVIGATION ====================
  showCategories(): void {
    this.currentView = 'categories';
    this.activeTab = this.gameCategories[0].tab;
    this.initializeFloatingIcons();

  }

  selectCategory(tab: GameTab): void {
    this.activeTab = tab;
    this.initializeFloatingIcons();

  }


private saveGameResult(gameData: any): void {
  this.gamesService.saveGameResult(gameData).subscribe({
    next: (response: any) => {
      console.log('Game result saved successfully', response);
    },
    error: (err: any) => {
      console.error('Error saving game result:', err);
    }
  });
}

userStats: any;

loadUserStats(): void {
  const userId = 'someUserId'; // Replace 'someUserId' with the actual user ID
  this.gamesService.getUserStats(userId).subscribe({
    next: (stats: any) => {
      this.userStats = stats;
    },
    error: (err: any) => {
      console.error('Failed to load user stats', err);
    }
  });
}



  backToCategories(): void { 
    this.currentView = 'categories';
      this.initializeFloatingIcons();


   }
  backToIntro(): void { 
    this.currentView = 'intro'; this.activeTab = null;
    this.initializeFloatingIcons();

   }
  backToLevelSelect(): void { 
    this.currentView = 'level_select'; 
    this.initializeFloatingIcons();


  }

  // ==================== GAME UTILITIES ====================
  getCurrentGameName(): string {
    if (!this.activeTab) return '';
    const games = this.getGamesForTab(this.activeTab);
    const currentIndex = this.currentSubGame[this.activeTab];
    return games[currentIndex]?.name || '';
  }

  getCurrentGameType(): SpecificGameType | null {
    if (!this.activeTab) return null;
    const games = this.getGamesForTab(this.activeTab);
    const currentIndex = this.currentSubGame[this.activeTab];
    return games[currentIndex]?.type || null;
  }

  getGamesForTab(tab: GameTab): GameInfo[] {
    const category = this.gameCategories.find(c => c.tab === tab);
    return category ? category.games : [];
  }

  getGameIcon(gameType: SpecificGameType): string {
    const iconMap: Record<SpecificGameType, string> = {
      'flip_card': '🧠', 'picture_flash': '🖼️', 'eagle_eye': '🦅', 'color_match': '🌈',
      'pet_detective': '🕵️', 'word_bubbles': '💬', 'speed_match': '⚡', 'lost_in_migration': '🐦'
    };
    return iconMap[gameType] || '🎮';
  }

  // ==================== GAME INITIALIZATION ====================
initializeAllGames(): void {
  // Initialize with default values, but actual game setup will happen when selected
  this.initializeMemoryGame();
  this.initializePictureFlashGame();
  this.initializeEagleGame();
  this.initializeColorMatchGame();
  this.initializePetDetectiveGame();
  this.initializeWordBubblesGame();
  this.initializeSpeedMatchGame();
  this.initializeMigrationGame();
}

  initializeMemoryGame(): void {
    this.memoryCards = [];
    this.flippedCards = [];
    this.matchedPairs = 0;
    this.moveCount = 0;
    this.memoryGameCompleted = false;
    this.memoryGameTime = 0;
    this.memoryScore = 0;
  }

  initializePictureFlashGame(): void {
    this.currentPictureIndex = 0;
    this.currentQuestions = [];
    this.currentQuestionIndex = 0;
    this.pictureShowing = false;
    this.pictureFlashCompleted = false;
    this.pictureFlashScore = 0;
    this.pictureFlashTimeLeft = 0;
    this.selectedAnswer = null;
    this.answerSubmitted = false;
    this.pictureFlashCorrectAnswers = 0;
  }

  initializeEagleGame(): void {
    this.birds = [];
    this.targetBird = '';
    this.eagleScore = 0;
    this.eagleTimeLeft = 60;
    this.eagleActive = false;
    this.eagleStreak = 0;
    this.eagleLevel = 1;
    this.eagleCorrectSelection = -1;
    this.eagleWrongSelection = -1;
    this.eagleTargetCount = 1;
    this.eagleTotalBirds = 12;
  }

  initializeColorMatchGame(): void {
    this.colorMatchActive = false;
    this.colorMatchScore = 0;
    this.colorMatchTimeLeft = 60;
    this.colorMatchRound = 0;
    this.colorMatchStreak = 0;
    this.currentColor1 = '';
    this.currentColor2 = '';
  }

  initializePetDetectiveGame(): void {
    this.petClues = [];
    this.possiblePets = [...this.petOptions];
    this.correctPet = this.petOptions[Math.floor(Math.random() * this.petOptions.length)];
    this.petDetectiveScore = 0;
    this.petDetectiveActive = false;
    this.generatePetClues(this.correctPet);
  }

  initializeWordBubblesGame(): void {
    this.wordBubblesLetters = '';
    this.wordBubblesWords = [];
    this.userWordInput = '';
    this.wordBubblesScore = 0;
    this.wordBubblesTimeLeft = 120;
    this.wordBubblesActive = false;
    this.wordBubblesFound = [];
    this.generateWordBubblesLetters();
  }

  initializeSpeedMatchGame(): void {
    this.currentSpeedSymbol = '';
    this.previousSpeedSymbol = '';
    this.speedMatchScore = 0;
    this.speedMatchTimeLeft = 60;
    this.speedMatchActive = false;
    this.speedMatchRounds = 0;
  }

  initializeMigrationGame(): void {
    this.migrationBirds = [];
    this.migrationScore = 0;
    this.migrationTimeLeft = 60;
    this.migrationActive = false;
  }

  // ==================== GAME RESET ====================
  private resetCurrentGame(): void {
    if (!this.activeTab || !this.currentLevel) return;
    
    const gameType = this.getCurrentGameType();
    if (!gameType) return;
    
    switch (gameType) {
      case 'flip_card': 
        this.resetMemoryGame();
        this.setupMemoryGame(); // Add this
        break;
      case 'picture_flash': 
        this.resetPictureFlashGame();
        this.startPictureFlashGame(); // Add this
        break;
      case 'eagle_eye': 
        this.resetEagleGame();
        this.startEagleGame(); // Add this
        break;
      case 'color_match': 
        this.resetColorMatchGame();
        this.startColorMatchGame(); // Add this
        break;
      case 'pet_detective': 
        this.resetPetDetectiveGame();
        this.startPetDetectiveGame(); // Add this
        break;
      case 'word_bubbles': 
        this.resetWordBubblesGame();
        this.startWordBubblesGame(); // Add this
        break;
      case 'speed_match': 
        this.resetSpeedMatchGame();
        this.startSpeedMatchGame(); // Add this
        break;
      case 'lost_in_migration': 
        this.resetMigrationGame();
        this.startMigrationGame(); // Add this
        break;
    }
  }

  resetMemoryGame(): void {
    if (this.memoryGameTimer) clearInterval(this.memoryGameTimer);
    this.initializeMemoryGame();
    this.setupMemoryGame();
    this.memoryScore = 0;  
  }

  resetPictureFlashGame(): void {
    if (this.pictureFlashTimer) clearInterval(this.pictureFlashTimer);
    this.initializePictureFlashGame();
    this.startPictureFlashGame();
  }

  resetEagleGame(): void {
    if (this.eagleTimer) clearInterval(this.eagleTimer);
    this.initializeEagleGame();
    this.startEagleGame();
  }

  resetColorMatchGame(): void {
    if (this.colorMatchTimer) clearInterval(this.colorMatchTimer);
    this.initializeColorMatchGame();
    this.startColorMatchGame();
  }

  resetPetDetectiveGame(): void {
    this.initializePetDetectiveGame();
    this.startPetDetectiveGame();
  }

  resetWordBubblesGame(): void {
    if (this.wordBubblesTimer) clearInterval(this.wordBubblesTimer);
    this.initializeWordBubblesGame();
    this.startWordBubblesGame();
  }

  resetSpeedMatchGame(): void {
    if (this.speedMatchTimer) clearInterval(this.speedMatchTimer);
    this.initializeSpeedMatchGame();
    this.startSpeedMatchGame();
  }

  resetMigrationGame(): void {
    if (this.migrationTimer) clearInterval(this.migrationTimer);
    this.initializeMigrationGame();
    this.startMigrationGame();
  }

  // ==================== MEMORY GAME METHODS ====================
  setupMemoryGame(): void {
    if (!this.currentLevel) return;
    
    const settings = this.currentLevel.settings;
    const selected = this.fruitEmojis.slice(0, settings.pairs);
    const cardValues = [...selected, ...selected].sort(() => 0.5 - Math.random());
    
    this.memoryCards = cardValues.map((value, index) => ({
      id: index,
      value,
      flipped: false,
      matched: false
    }));
    
    this.flippedCards = [];
    this.matchedPairs = 0;
    this.moveCount = 0;
    this.memoryGameCompleted = false;
    this.memoryGameTime = 0;
    this.memoryScore = 0;
  }

  flipCard(index: number): void {
    const card = this.memoryCards[index];
    
    if (card.flipped || card.matched || this.flippedCards.length === 2 || this.memoryGameCompleted) {
      return;
    }
    
    if (this.moveCount === 0) {
      this.startMemoryTimer();
    }
    
    card.flipped = true;
    this.flippedCards.push(index);
    
    if (this.flippedCards.length === 2) {
      this.moveCount++;
      this.checkForMatch();
    }
  }
  
  checkForMatch(): void {
    const [firstIndex, secondIndex] = this.flippedCards;
    const firstCard = this.memoryCards[firstIndex];
    const secondCard = this.memoryCards[secondIndex];
    
    if (firstCard.value === secondCard.value) {
      firstCard.matched = true;
      secondCard.matched = true;
      this.matchedPairs++;
      this.flippedCards = [];
      
      if (this.matchedPairs === this.currentLevel?.settings.pairs) {
        this.endMemoryGame(true);
      }
    } else {
      setTimeout(() => {
        firstCard.flipped = false;
        secondCard.flipped = false;
        this.flippedCards = [];
      }, 1000);
    }
  }

  startMemoryTimer(): void {
    if (this.memoryGameTimer) clearInterval(this.memoryGameTimer); // Add this
    
    this.memoryGameTime = 0;
    this.memoryGameTimer = setInterval(() => {
      this.memoryGameTime++;
      if (this.currentLevel && this.memoryGameTime >= this.currentLevel.settings.timeLimit) {
        this.endMemoryGame(false);
      }
    }, 1000);
  }

  endMemoryGame(success: boolean): void {
    if (this.memoryGameTimer) clearInterval(this.memoryGameTimer);
    this.memoryGameCompleted = true;
    this.calculateMemoryScore();

    if (success && this.currentLevel) {
      const gameData = {
        game_category: this.activeTab,
        game_type: this.getCurrentGameType(),
        level: this.currentLevel.name,
        difficulty: this.currentLevel.difficulty,
        score: this.memoryScore,
        time_spent: this.memoryGameTime,
        moves: this.moveCount,
        correct_answers: this.matchedPairs,
        wrong_answers: this.moveCount - this.matchedPairs,
        completed: true,
        details: {
          matched_pairs: this.matchedPairs,
          grid_size: this.currentLevel.settings.gridColumns,
          time_limit: this.currentLevel.settings.timeLimit
        }
      };
      
      this.saveGameResult(gameData);
    }
  }

  calculateMemoryScore(): number {
    if (!this.currentLevel) return 0;
    
    const timeBonus = Math.max(0, 500 - (this.memoryGameTime * 2));
    const moveBonus = Math.max(0, 500 - (this.moveCount * 10));
    const difficultyMultiplier = this.currentLevel.difficulty;
    
    this.memoryScore = Math.floor((timeBonus + moveBonus) * difficultyMultiplier);
    return this.memoryScore;
  }

  // ==================== PICTURE FLASH GAME METHODS ====================
  startPictureFlashGame(): void {
    if (!this.currentLevel) return;
    
    const settings = this.currentLevel.settings;
    const levelImages = this.pictureLevels[this.currentLevel.difficulty - 1].images;
    this.currentPictureIndex = Math.floor(Math.random() * levelImages.length);
    this.currentQuestions = this.getRandomQuestions(
      levelImages[this.currentPictureIndex].questions,
      settings.questionsCount
    );
    
    this.currentQuestionIndex = 0;
    this.pictureShowing = true;
    this.pictureFlashTimeLeft = settings.viewTime;
    
    this.pictureFlashTimer = setInterval(() => {
      this.pictureFlashTimeLeft--;
      if (this.pictureFlashTimeLeft <= 0) {
        this.pictureShowing = false;
        clearInterval(this.pictureFlashTimer);
      }
    }, 1000);
  }

  getRandomQuestions(allQuestions: PictureQuestion[], count: number): PictureQuestion[] {
    return [...allQuestions].sort(() => 0.5 - Math.random()).slice(0, count);
  }

  submitPictureAnswer(): void {
    if (!this.selectedAnswer) return;
    
    const currentQuestion = this.currentQuestions[this.currentQuestionIndex];
    const isCorrect = this.selectedAnswer === currentQuestion.correctAnswer;
    
    if (isCorrect) {
      this.pictureFlashCorrectAnswers++;
      this.pictureFlashScore += 100 * (this.currentLevel?.difficulty || 1);
    }
    
    this.answerSubmitted = true;
    
    setTimeout(() => {
      this.answerSubmitted = false;
      this.selectedAnswer = null;
      this.currentQuestionIndex++;
      
      if (this.currentQuestionIndex >= this.currentQuestions.length) {
        this.endPictureFlashGame();
      }
    }, 1500);
  }

  endPictureFlashGame(): void {
    this.pictureFlashCompleted = true;
    if (this.pictureFlashCorrectAnswers === this.currentQuestions.length) {
      this.pictureFlashScore += 200 * (this.currentLevel?.difficulty || 1);
    }

    const gameData = {
      game_category: this.activeTab,
      game_type: this.getCurrentGameType(),
      level: this.currentLevel?.name || '',
      difficulty: this.currentLevel?.difficulty || 1,
      score: this.pictureFlashScore,
      time_spent: this.currentLevel?.settings.viewTime || 0,
      correct_answers: this.pictureFlashCorrectAnswers,
      wrong_answers: this.currentQuestions.length - this.pictureFlashCorrectAnswers,
      completed: true,
      details: {
        image_index: this.currentPictureIndex,
        questions_count: this.currentQuestions.length,
        perfect_score: this.pictureFlashCorrectAnswers === this.currentQuestions.length
      }
    };

    this.saveGameResult(gameData);
  }

  // ==================== EAGLE EYE GAME METHODS ====================
  startEagleGame(): void {
  if (!this.currentLevel) return;
  
  const settings = this.currentLevel.settings;
  this.eagleActive = true;
  this.eagleScore = 0;
  this.eagleStreak = 0;
  this.eagleTimeLeft = settings.timeLimit;
  this.eagleTargetCount = settings.targetCount;
  this.eagleTotalBirds = settings.totalBirds;
  
  // Use bird types from settings if available
  this.birdTypes = settings.birdTypes || ['🐦', '🦅', '🦉', '🦆', '🦜', '🦚'];
  
  this.generateBirds();
  this.startEagleTimer();
}

  startEagleTimer(): void {
    if (this.eagleTimer) clearInterval(this.eagleTimer);
    this.eagleTimer = setInterval(() => {
      this.eagleTimeLeft--;
      if (this.eagleTimeLeft <= 0) {
        this.endEagleGame();
      }
    }, 1000);
  }

  generateBirds(): void {
    const birds: Bird[] = [];
    
    // Add target birds
    for (let i = 0; i < this.eagleTargetCount; i++) {
      birds.push({
        type: this.targetBird,
        position: i,
        matched: false,
        isTarget: true
      });
    }
    
    // Add non-target birds
    for (let i = this.eagleTargetCount; i < this.eagleTotalBirds; i++) {
      const nonTargetBirds = this.birdTypes.filter(b => b !== this.targetBird);
      birds.push({
        type: nonTargetBirds[Math.floor(Math.random() * nonTargetBirds.length)],
        position: i,
        matched: false,
        isTarget: false
      });
    }
    
    this.birds = this.shuffleArray(birds);
  }

  selectBird(index: number): void {
    if (!this.eagleActive || this.birds[index].matched) return;
    
    const selectedBird = this.birds[index];
    if (selectedBird.isTarget) {
      this.handleCorrectSelection(index);
    } else {
      this.handleWrongSelection(index);
    }
  }

  private handleCorrectSelection(index: number): void {
    this.birds[index].matched = true;
    this.eagleCorrectSelection = index;
    
    // Calculate score
    const baseScore = 10 * (this.currentLevel?.difficulty || 1);
    const streakBonus = Math.floor(this.eagleStreak / 3) * 5;
    this.eagleScore += baseScore + streakBonus;
    this.eagleStreak++;

    // Check if all targets found
    const remainingTargets = this.birds.filter(b => b.isTarget && !b.matched).length;
    if (remainingTargets === 0) {
      // All targets found - generate new set
      setTimeout(() => {
        this.generateBirds();
        this.eagleCorrectSelection = -1;
      }, 1000);
    } else {
      // Just hide the selection indicator
      setTimeout(() => {
        this.eagleCorrectSelection = -1;
      }, 500);
    }
  }

  private handleWrongSelection(index: number): void {
    this.eagleWrongSelection = index;
    this.eagleScore = Math.max(0, this.eagleScore - 5);
    this.eagleStreak = 0;

    setTimeout(() => {
      this.eagleWrongSelection = -1;
    }, 500);
  }

  endEagleGame(): void {
    if (this.eagleTimer) {
      clearInterval(this.eagleTimer);
      this.eagleTimer = null;
    }
    this.eagleActive = false;

    const correctSelections = this.birds.filter(b => b.isTarget && b.matched).length;
    const wrongSelections = this.birds.filter(b => !b.isTarget && b.matched).length;

    const gameData = {
      game_category: this.activeTab,
      game_type: this.getCurrentGameType(),
      level: this.currentLevel?.name || '',
      difficulty: this.currentLevel?.difficulty || 1,
      score: this.eagleScore,
      time_spent: (this.currentLevel?.settings.timeLimit || 60) - this.eagleTimeLeft,
      correct_answers: correctSelections,
      wrong_answers: wrongSelections,
      completed: true,
      details: {
        streak: this.eagleStreak,
        target_count: this.eagleTargetCount,
        total_birds: this.eagleTotalBirds
      }
    };

    this.saveGameResult(gameData);
  }

selectLevel(level: GameLevel): void {
  if (!level?.settings) {
    console.error('Invalid level settings');
    return;
  }
  
  this.currentLevel = level;
  this.currentView = 'game';
  this.resetCurrentGame();
}


  
  // ==================== COLOR MATCH GAME METHODS ====================
  startColorMatchGame(): void {
    if (!this.currentLevel) return;
    
    this.colorMatchActive = true;
    this.colorMatchScore = 0;
    this.colorMatchTimeLeft = this.currentLevel.settings.timeLimit;
    this.colorMatchRound = 0;
    this.colorMatchStreak = 0;
    this.currentMode = this.currentLevel.settings.mode; // Add this
    
    // Initialize display properties
    const colorIndex = Math.floor(Math.random() * this.colors.length);
    this.currentDisplayText = this.colorWords[colorIndex];
    this.currentDisplayColor = this.colors[Math.floor(Math.random() * this.colors.length)];
    
    this.startColorMatchTimer();
  }

  startColorMatchTimer(): void {
    if (this.colorMatchTimer) clearInterval(this.colorMatchTimer);
    this.colorMatchTimer = setInterval(() => {
      this.colorMatchTimeLeft--;
      if (this.colorMatchTimeLeft <= 0) {
        this.endColorMatchGame();
      }
    }, 1000);
  }

  generateColorPair(): void {
    const isMatch = Math.random() > 0.5;
    const colorIndex = Math.floor(Math.random() * this.colorOptions.length);
    
    this.currentColor1 = this.colorOptions[colorIndex];
    
    if (isMatch) {
      this.currentColor2 = this.currentColor1;
    } else {
      let differentColorIndex;
      do {
        differentColorIndex = Math.floor(Math.random() * this.colorOptions.length);
      } while (differentColorIndex === colorIndex);
      this.currentColor2 = this.colorOptions[differentColorIndex];
    }
    
    this.colorMatchRound++;
  }
  
  checkColorMatch(isWordMode: boolean): void {
    if (this.currentMode === 'word') {
      // For word mode, isWordMode=true means user selected "WORD" button
      const actualMatch = this.currentDisplayText === this.currentDisplayColor.toUpperCase();
      const userIsCorrect = (isWordMode && actualMatch) || (!isWordMode && !actualMatch);
      
      if (userIsCorrect) {
        this.colorMatchScore += 10 * (this.currentLevel?.difficulty || 1);
        this.colorMatchStreak++;
        
        if (this.colorMatchStreak % 5 === 0) {
          this.colorMatchScore += 20 * (this.currentLevel?.difficulty || 1);
        }
      } else {
        this.colorMatchScore = Math.max(0, this.colorMatchScore - 5);
        this.colorMatchStreak = 0;
      }
    } 
    else if (this.currentMode === 'both') {
      // For both mode, isWordMode=true means user selected "MATCH" button
      const actualMatch = this.currentColor1 === this.currentColor2;
      
      if (isWordMode === actualMatch) {
        this.colorMatchScore += 10 * (this.currentLevel?.difficulty || 1);
        this.colorMatchStreak++;
        
        if (this.colorMatchStreak % 5 === 0) {
          this.colorMatchScore += 20 * (this.currentLevel?.difficulty || 1);
        }
      } else {
        this.colorMatchScore = Math.max(0, this.colorMatchScore - 5);
        this.colorMatchStreak = 0;
      }
    }
    
    this.generateColorPair();
  }
  

  endColorMatchGame(): void {
    clearInterval(this.colorMatchTimer);
    this.colorMatchActive = false;

    const gameData = {
      game_category: this.activeTab,
      game_type: this.getCurrentGameType(),
      level: this.currentLevel?.name || '',
      difficulty: this.currentLevel?.difficulty || 1,
      score: this.colorMatchScore,
      time_spent: (this.currentLevel?.settings.timeLimit || 60) - this.colorMatchTimeLeft,
      completed: true,
      details: {
        streak: this.colorMatchStreak,
        rounds: this.colorMatchRound,
        mode: this.currentMode
      }
    };

    this.saveGameResult(gameData);
  }


  // ==================== PET DETECTIVE GAME METHODS ====================
  generatePetClues(correctPet: string): void {
    if (!this.currentLevel) return;
    
    const settings = this.currentLevel.settings;
    this.petClues = [];
    const sizeIndex = this.petOptions.indexOf(correctPet);
    
    if (sizeIndex < 3) this.petClues.push("It's small in size");
    else if (sizeIndex < 6) this.petClues.push("It's medium in size");
    else this.petClues.push("It's large in size");
    
    if (['🐶', '🐺', '🦊'].includes(correctPet)) this.petClues.push("It's a canine");
    else if (['🐱', '🐯', '🦁'].includes(correctPet)) this.petClues.push("It's a feline");
    else if (['🐭', '🐹'].includes(correctPet)) this.petClues.push("It's a rodent");
    else this.petClues.push("It's a unique animal");
    
    if (['🐻', '🐯', '🦁'].includes(correctPet)) this.petClues.push("Lives in the wild");
    else this.petClues.push("Can be a pet");
    
    // Randomize and limit clues based on level
    this.petClues = this.petClues
      .sort(() => 0.5 - Math.random())
      .slice(0, settings.clueCount);
  }

  startPetDetectiveGame(): void {
    if (!this.currentLevel) return;
    
    const settings = this.currentLevel.settings;
    this.petDetectiveActive = true;
    this.petDetectiveScore = 0;
    
    // Filter pet options based on level
    this.possiblePets = [...this.petOptions]
      .sort(() => 0.5 - Math.random())
      .slice(0, settings.optionsCount);
    
    this.correctPet = this.possiblePets[Math.floor(Math.random() * this.possiblePets.length)];
    this.generatePetClues(this.correctPet);
  }

  selectPet(pet: string): void {
    if (!this.petDetectiveActive) return;
    
    if (pet === this.correctPet) {
      this.petDetectiveScore = 100 * (this.currentLevel?.difficulty || 1);
    } else {
      this.petDetectiveScore = Math.max(0, this.petDetectiveScore - 10);
      this.possiblePets = this.possiblePets.filter(p => p !== pet);
    }
  }

  // ==================== WORD BUBBLES GAME METHODS ====================
  generateWordBubblesLetters(): void {
    if (!this.currentLevel) return;
    
    const settings = this.currentLevel.settings;
    const consonants = 'BCDFGHJKLMNPQRSTVWXYZ';
    const vowels = 'AEIOU';
    
    this.wordBubblesLetters = '';
    for (let i = 0; i < settings.letterCount - 1; i++) {
      this.wordBubblesLetters += consonants.charAt(Math.floor(Math.random() * consonants.length));
    }
    this.wordBubblesLetters += vowels.charAt(Math.floor(Math.random() * vowels.length));
    
    this.wordBubblesWords = this.generatePossibleWords(this.wordBubblesLetters, settings.minWords);
  }

  private generatePossibleWords(letters: string, minWords: number): string[] {
    const possibleWords: string[] = [];
    const allWords = [
      'BAT', 'CAT', 'DOG', 'FAT', 'HAT', 'MAT', 'RAT', 'BET', 'GET', 'LET',
      'MET', 'NET', 'PET', 'SET', 'BIT', 'FIT', 'HIT', 'KIT', 'LIT', 'PIT',
      'SIT', 'COT', 'DOT', 'GOT', 'HOT', 'JOT', 'LOT', 'NOT', 'POT', 'ROT'
    ];
    
    // Find words that can be made from the letters
    for (const word of allWords) {
      if (this.canFormWord(word, letters)) {
        possibleWords.push(word);
        if (possibleWords.length >= minWords + 2) break;
      }
    }
    
    return possibleWords.slice(0, minWords + Math.floor(Math.random() * 2));
  }

  private canFormWord(word: string, letters: string): boolean {
    const letterCounts: Record<string, number> = {};
    
    for (const letter of letters) {
      letterCounts[letter] = (letterCounts[letter] || 0) + 1;
    }
    
    for (const letter of word) {
      if (!letterCounts[letter]) return false;
      letterCounts[letter]--;
    }
    
    return true;
  }

  startWordBubblesGame(): void {
    if (!this.currentLevel) return;
    
    const settings = this.currentLevel.settings;
    this.wordBubblesActive = true;
    this.wordBubblesScore = 0;
    this.wordBubblesTimeLeft = settings.timeLimit;
    this.wordBubblesFound = [];
    this.generateWordBubblesLetters();
    this.startWordBubblesTimer();
  }

  startWordBubblesTimer(): void {
    if (this.wordBubblesTimer) clearInterval(this.wordBubblesTimer);
    this.wordBubblesTimer = setInterval(() => {
      this.wordBubblesTimeLeft--;
      if (this.wordBubblesTimeLeft <= 0) {
        this.endWordBubblesGame();
      }
    }, 1000);
  }

  submitWord(): void {
    const word = this.userWordInput.toUpperCase();
    if (word.length < 3) return;
    
    const tempLetters = [...this.wordBubblesLetters];
    let canForm = true;
    
    for (const char of word) {
      const index = tempLetters.indexOf(char);
      if (index === -1) {
        canForm = false;
        break;
      }
      tempLetters.splice(index, 1);
    }
    
    if (canForm && !this.wordBubblesFound.includes(word)) {
      this.wordBubblesFound.push(word);
      this.wordBubblesScore += word.length * 10 * (this.currentLevel?.difficulty || 1);
      this.userWordInput = '';
      
      if (this.wordBubblesFound.length === this.wordBubblesWords.length) {
        this.endWordBubblesGame();
      }
    }
  }

   endWordBubblesGame(): void {
    if (this.wordBubblesTimer) clearInterval(this.wordBubblesTimer);
    this.wordBubblesActive = false;

    const gameData = {
      game_category: this.activeTab,
      game_type: this.getCurrentGameType(),
      level: this.currentLevel?.name || '',
      difficulty: this.currentLevel?.difficulty || 1,
      score: this.wordBubblesScore,
      time_spent: (this.currentLevel?.settings.timeLimit || 120) - this.wordBubblesTimeLeft,
      completed: this.wordBubblesFound.length === this.wordBubblesWords.length,
      details: {
        words_found: this.wordBubblesFound.length,
        total_words: this.wordBubblesWords.length,
        letters: this.wordBubblesLetters
      }
    };

    this.saveGameResult(gameData);
  }


  // ==================== SPEED MATCH GAME METHODS ====================
  startSpeedMatchGame(): void {
    if (!this.currentLevel) return;
    
    const settings = this.currentLevel.settings;
    this.speedMatchActive = true;
    this.speedMatchScore = 0;
    this.speedMatchTimeLeft = settings.timeLimit;
    this.speedMatchRounds = 0;
    this.generateSpeedSymbol();
    this.startSpeedMatchTimer(settings.symbolTime);
  }

  startSpeedMatchTimer(symbolTime: number): void {
    if (this.speedMatchTimer) clearInterval(this.speedMatchTimer);
    this.speedMatchTimer = setInterval(() => {
      this.generateSpeedSymbol();
    }, symbolTime);
  }

  generateSpeedSymbol(): void {
    this.previousSpeedSymbol = this.currentSpeedSymbol;
    this.currentSpeedSymbol = this.speedMatchSymbols[Math.floor(Math.random() * this.speedMatchSymbols.length)];
    this.speedMatchRounds++;
  }

  checkSpeedMatch(isMatch: boolean): void {
    const actualMatch = this.currentSpeedSymbol === this.previousSpeedSymbol;
    
    if (isMatch === actualMatch) {
      this.speedMatchScore += 10 * (this.currentLevel?.difficulty || 1);
    } else {
      this.speedMatchScore = Math.max(0, this.speedMatchScore - 5);
    }
    
    this.generateSpeedSymbol();
  }

   endSpeedMatchGame(): void {
    if (this.speedMatchTimer) clearInterval(this.speedMatchTimer);
    this.speedMatchActive = false;

    const gameData = {
      game_category: this.activeTab,
      game_type: this.getCurrentGameType(),
      level: this.currentLevel?.name || '',
      difficulty: this.currentLevel?.difficulty || 1,
      score: this.speedMatchScore,
      time_spent: (this.currentLevel?.settings.timeLimit || 60) - this.speedMatchTimeLeft,
      completed: true,
      details: {
        rounds: this.speedMatchRounds,
        symbol_time: this.currentLevel?.settings.symbolTime || 1000
      }
    };

    this.saveGameResult(gameData);
  }

  // ==================== LOST IN MIGRATION GAME METHODS ====================
  startMigrationGame(): void {
    if (!this.currentLevel) return;
    
    const settings = this.currentLevel.settings;
    this.migrationActive = true;
    this.migrationScore = 0;
    this.migrationTimeLeft = settings.timeLimit;
    this.generateMigrationBirds();
    this.startMigrationTimer();
  }

  generateMigrationBirds(): void {
    this.migrationBirds = Array.from({length: 5}, (_, i) => ({
      direction: this.directions[Math.floor(Math.random() * this.directions.length)],
      isTarget: i === 2
    }));
  }

  startMigrationTimer(): void {
    if (this.migrationTimer) clearInterval(this.migrationTimer);
    this.migrationTimer = setInterval(() => {
      this.migrationTimeLeft--;
      if (this.migrationTimeLeft <= 0) {
        this.endMigrationGame();
      }
    }, 1000);
  }

  selectBirdDirection(index: number): void {
    if (!this.migrationActive || !this.migrationBirds[index].isTarget) return;
    
    this.migrationScore += 10 * (this.currentLevel?.difficulty || 1);
    this.generateMigrationBirds();
  }

  


  // Add these properties to your component class (near other game state variables)
floatingIcons: { icon: string, x: number, y: number, speed: number, size: number }[] = [];
iconCategories: Record<GameTab, string[]> = {
  memory: ['bi-card-text', 'bi-card-image', 'bi-card-heading', 'bi-card-list'],
  attention: ['bi-eye', 'bi-eye-fill', 'bi-search', 'bi-binoculars'],
  problem_solving: ['bi-puzzle', 'bi-puzzle-fill', 'bi-lightbulb', 'bi-lightbulb-fill'],
  speed: ['bi-clock', 'bi-clock-fill', 'bi-stopwatch', 'bi-stopwatch-fill']
};


showLevelSelect(tab: GameTab, index: number): void {
  this.activeTab = tab;
  this.currentSubGame[tab] = index;
  const gameType = this.gameCategories.find(c => c.tab === tab)?.games[index].type;
  
  if (gameType) {
    this.gamesService.getGameLevels(gameType).subscribe({
      next: (levels: GameLevel[]) => {
        this.currentLevels = levels || this.gameLevels[gameType as SpecificGameType];
      },
      error: (err: any) => {
        console.error('Failed to load game levels', err);
        this.currentLevels = this.gameLevels[gameType as SpecificGameType];
      }
    });
  }
  
  this.currentView = 'level_select';
  this.initializeFloatingIcons();
}






// Add this method to initialize floating icons
initializeFloatingIcons(): void {
  this.floatingIcons = [];
  const iconCount = 15;
  const currentIcons = this.activeTab ? 
    this.iconCategories[this.activeTab] : 
    ['bi-brain', 'bi-lightbulb', 'bi-cpu', 'bi-robot'];
  
  for (let i = 0; i < iconCount; i++) {
    this.floatingIcons.push({
      icon: currentIcons[Math.floor(Math.random() * currentIcons.length)],
      x: Math.random() * 100,
      y: Math.random() * 100,
      speed: 0.2 + Math.random() * 0.8,
      size: 1 + Math.random() * 2
    });
  }
  
  if (!this.activeTab) {
    // For intro view, use a mix of all icons
    const allIcons = Object.values(this.iconCategories).flat();
    for (let i = 0; i < 5; i++) {
      this.floatingIcons.push({
        icon: allIcons[Math.floor(Math.random() * allIcons.length)],
        x: Math.random() * 100,
        y: Math.random() * 100,
        speed: 0.2 + Math.random() * 0.8,
        size: 1 + Math.random() * 2
      });
    }
  }
  
  this.animateIcons();
}

// Add this method to animate the icons
animateIcons(): void {
  const animate = () => {
    this.floatingIcons.forEach(icon => {
      // Move vertically with slight horizontal variation
      icon.y -= icon.speed * 0.1;
      icon.x += Math.sin(icon.y * 0.01) * 0.05;
      
      // Reset position when off screen
      if (icon.y < -5) {
        icon.y = 105;
        icon.x = Math.random() * 100;
      }
    });
    
    // Trigger change detection for animation
    this.floatingIcons = [...this.floatingIcons];
    requestAnimationFrame(animate);
  };
  
  animate();
}

endMigrationGame(): void {
    if (this.migrationTimer) clearInterval(this.migrationTimer);
    this.migrationActive = false;

    const gameData = {
      game_category: this.activeTab,
      game_type: this.getCurrentGameType(),
      level: this.currentLevel?.name || '',
      difficulty: this.currentLevel?.difficulty || 1,
      score: this.migrationScore,
      time_spent: (this.currentLevel?.settings.timeLimit || 60) - this.migrationTimeLeft,
      completed: true,
      details: {
        speed: this.currentLevel?.settings.speed || 1
      }
    };

    this.saveGameResult(gameData);
  }


  // ==================== UTILITY METHODS ====================
  private shuffleArray<T>(array: T[]): T[] {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  }

  ngOnDestroy(): void {
    if (this.memoryGameTimer) clearInterval(this.memoryGameTimer);
    if (this.pictureFlashTimer) clearInterval(this.pictureFlashTimer);
    if (this.eagleTimer) clearInterval(this.eagleTimer);
    if (this.colorMatchTimer) clearInterval(this.colorMatchTimer);
    if (this.wordBubblesTimer) clearInterval(this.wordBubblesTimer);
    if (this.speedMatchTimer) clearInterval(this.speedMatchTimer);
    if (this.migrationTimer) clearInterval(this.migrationTimer);
  }

  logGameState(): void {
    console.log('Current Game State:', {
      view: this.currentView,
      tab: this.activeTab,
      subGame: this.currentSubGame,
      level: this.currentLevel,
      gameType: this.getCurrentGameType()
    });
  }
  
  checkImagePaths(): void {
    console.log('Picture Flash Images:', this.pictureLevels.map(l => l.images.map(i => i.url)));
  }
  
}