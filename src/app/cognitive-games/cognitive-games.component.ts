import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';
import { HttpClient } from '@angular/common/http';
import { CognitiveGamesService } from '../cognitive-games/cognitive-games.service';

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
  questionTimeLimit?: number; 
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

@Component({
  selector: 'app-cognitive-games',
  templateUrl: './cognitive-games.component.html',
  styleUrls: ['./cognitive-games.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, FooterComponent],
  providers: [CognitiveGamesService]
})
export class CognitiveGamesComponent implements OnInit, OnDestroy {

  currentView: 'intro' | 'categories' | 'game' | 'level_select' = 'intro';
  activeTab: GameTab | null = null;
  lastAnswerCorrect = false; 
  answerSubmitted = false; 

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
      { name: 'Easy', difficulty: 1, description: '4 pairs (2x4 grid)', settings: { pairs: 4, gridColumns: 4, timeLimit: 120 } },
      { name: 'Medium', difficulty: 2, description: '8 pairs (4x4 grid)', settings: { pairs: 8, gridColumns: 4, timeLimit: 180 } },
      { name: 'Hard', difficulty: 3, description: '12 pairs (4x6 grid)', settings: { pairs: 12, gridColumns: 6, timeLimit: 240 } },
      { name: 'Expert', difficulty: 4, description: '16 pairs (4x8 grid)', settings: { pairs: 16, gridColumns: 8, timeLimit: 300 } }
    ],
    picture_flash: [
      { name: 'Easy', difficulty: 1, description: '10s view, 3 questions, 90s for questions', settings: { viewTime: 10, questionsCount: 3, questionTimeLimit: 90 } },
      { name: 'Medium', difficulty: 2, description: '7s view, 4 questions, 100s for questions', settings: { viewTime: 7, questionsCount: 4, questionTimeLimit: 100 } },
      { name: 'Hard', difficulty: 3, description: '5s view, 5 questions, 120s for questions', settings: { viewTime: 5, questionsCount: 5, questionTimeLimit: 120 } }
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
      { name: 'Easy', difficulty: 1, description: '3 clues, 5 options', settings: { clueCount: 3, optionsCount: 5, timeLimit: 90 } },
      { name: 'Medium', difficulty: 2, description: '2 clues, 6 options', settings: { clueCount: 2, optionsCount: 6, timeLimit: 75 } },
      { name: 'Hard', difficulty: 3, description: '1 clue, 8 options', settings: { clueCount: 1, optionsCount: 8, timeLimit: 60 } }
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
  public Math = Math; 

  pictureLevels: PictureLevel[] = [
    {
      name: 'Easy Set', viewTime: 10, questionsCount: 3, scoreMultiplier: 1, questionTimeLimit: 90,
      images: [
        { url: 'assets/dash/images/montains-lake.jpg', questions: [] },
        { url: 'assets/dash/images/troppical-beach.jpg', questions: [] }
      ]
    },
    {
      name: 'Medium Set', viewTime: 7, questionsCount: 4, scoreMultiplier: 1.5, questionTimeLimit: 100,
      images: [
        { url: 'assets/dash/images/Flowers.jpg', questions: [] },
        { url: 'assets/dash/images/house.jpg', questions: [] }
      ]
    },
    {
      name: 'Hard Set', viewTime: 5, questionsCount: 5, scoreMultiplier: 2, questionTimeLimit: 120,
      images: [
        { url: 'assets/dash/images/street.jpeg', questions: [] },
        { url: 'assets/dash/images/train-station.jpg', questions: [] }
      ]
    }
  ];

  fruitEmojis = ['🍎', '🍌', '🍒', '🍓', '🍊', '🍋', '🍉', '🍇', '🥝', '🍑', '🍍', '🥥', '🍈', '🍐', '🫐', '🍏'];
  memoryCards: { id: number, value: string, flipped: boolean, matched: boolean }[] = [];
  flippedCards: number[] = [];
  matchedPairs = 0;
  moveCount = 0;
  memoryGameActive = false;
  memoryGameCompleted = false;
  memoryGameTimer: any;
  memoryGameTime = 0; 
  memoryScore = 0;

  
  currentPictureLevelData: PictureLevel | null = null; 
  currentPictureIndex = 0; 
  currentQuestions: PictureQuestion[] = [];
  currentQuestionIndex = 0;
  pictureShowing = false;
  pictureFlashActive = false; 
  pictureFlashCompleted = false;
  pictureFlashScore = 0;
  pictureFlashImageViewTimeLeft = 0; 
  pictureFlashImageViewTimer: any;
  pictureFlashQuestionTimeLeft = 0; 
  pictureFlashQuestionTimer: any;
  selectedAnswer: string | null = null;
  pictureFlashCorrectAnswers = 0;

  birds: Bird[] = [];
  targetBird = ''; 
  eagleScore = 0;
  eagleTimeLeft = 60;
  eagleTimer: any;
  eagleActive = false;
  eagleCompleted = false;
  birdTypes = ['🐦', '🦅', '🦉', '🦆', '🦜', '🦚']; 
  eagleStreak = 0;
  eagleCorrectSelection = -1; 
  eagleWrongSelection = -1;   
  eagleTargetCount = 1;
  eagleTotalBirds = 12;

  colorMatchActive = false;
  colorMatchCompleted = false;
  colorMatchScore = 0;
  colorMatchTimeLeft = 60;
  colorMatchTimer: any;
  colorMatchRound = 0;
  colorMatchStreak = 0;
  colorWords = ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'ORANGE', 'PINK', 'BROWN'];
  colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'brown']; 
  currentMode: 'word' | 'color' | 'word_or_color' | 'both' = 'word';
  currentDisplayText = ''; 
  currentDisplayColor = ''; 
  currentColor1: string = ''; 
  currentColor2: string = ''; 
  colorOptions = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'brown'];


  petClues: string[] = [];
  possiblePets: string[] = []; 
  correctPet = ''; 
  petDetectiveScore = 0;
  petDetectiveActive = false;
  petDetectiveCompleted = false;
  petDetectiveTimeLeft = 0;
  petDetectiveTimer: any;
  petOptions = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼']; 
  wordBubblesLetters = ''; 
  wordBubblesWords: string[] = []; 
  userWordInput = '';
  wordBubblesScore = 0;
  wordBubblesTimeLeft = 120;
  wordBubblesTimer: any;
  wordBubblesActive = false;
  wordBubblesCompleted = false;
  wordBubblesFound: string[] = []; 

  speedMatchSymbols = ['★', '●', '▲', '■', '♥', '♦', '♣', '♠'];
  currentSpeedSymbol = '';
  previousSpeedSymbol = '';
  speedMatchScore = 0;
  speedMatchTimeLeft = 60; 
  speedMatchSymbolDisplayTimer: any; 
  speedMatchMainGameTimerId: any;    
  speedMatchActive = false;
  speedMatchCompleted = false;
  speedMatchRounds = 0;

  migrationBirds: { direction: string, isTarget: boolean }[] = [];
  migrationScore = 0;
  migrationTimeLeft = 60;
  migrationTimer: any;
  migrationActive = false;
  migrationCompleted = false;
  directions = ['⬆️', '⬇️', '⬅️', '➡️'];

  floatingIcons: { icon: string, x: number, y: number, speed: number, size: number }[] = [];
  iconCategories: Record<GameTab, string[]> = {
    memory: ['bi-card-text', 'bi-card-image', 'bi-card-heading', 'bi-card-list'],
    attention: ['bi-eye', 'bi-eye-fill', 'bi-search', 'bi-binoculars'],
    problem_solving: ['bi-puzzle', 'bi-puzzle-fill', 'bi-lightbulb', 'bi-lightbulb-fill'],
    speed: ['bi-clock', 'bi-clock-fill', 'bi-stopwatch', 'bi-stopwatch-fill']
  };

  userStats: any; 

  constructor(private http: HttpClient, private gamesService: CognitiveGamesService) {
    this.initializeAllGames(); 

    this.pictureLevels[0].images[0].questions = [ { question: 'Was there any mountains ?', options: ['Yes', 'No'], correctAnswer: 'Yes' }, { question: 'Is there snow visible on the mountain?', options: ['Yes', 'No'], correctAnswer: 'No' }, { question: 'What body of water is in the foreground?', options: ['Lake', 'River', 'Ocean', 'Pond'], correctAnswer: 'Lake' }, { question: 'Are there any man-made structures visible?', options: ['Yes', 'No'], correctAnswer: 'No' }];
    this.pictureLevels[0].images[1].questions = [ { question: 'What is the primary color of the water?', options: ['Blue', 'Green', 'Gray', 'Brown'], correctAnswer: 'Blue' }, { question: 'Are there any boats visible on the water?', options: ['Yes', 'No'], correctAnswer: 'No' }, { question: 'Was there any trees ?', options: ['Yes','No'], correctAnswer: 'Yes' }, { question: 'Is the sun setting or rising?', options: ['Setting', 'Rising', 'Neither', 'Cannot tell'], correctAnswer: 'Setting' }];
    this.pictureLevels[1].images[0].questions = [ { question: 'What is the dominant flower color in the painting?', options: ['Blue', 'Red', 'Yellow', 'Purple'], correctAnswer: 'Red' }, { question: 'Is there fog visible in the scene?', options: ['Yes', 'No'], correctAnswer: 'Yes' }, { question: 'The flowers most resemble', options: ['Poppies', 'Roses', 'Tulips', 'Abstract shapes'], correctAnswer: 'Tulips' }, { question: 'Some flowers appear', options: ['Freshly bloomed', 'Starting to wilt' , 'Fully dried' , 'Impossible to tell'], correctAnswer: 'Freshly bloomed' }];
    this.pictureLevels[1].images[1].questions = [ { question: 'What is the primary color of the sofa?', options: ['Blue', 'Beige', 'Green', 'Patterned'], correctAnswer: 'Blue' }, { question: 'What type of trees are reflecting in the water?', options: ['Pine', 'Oak', 'Maple', 'Birch'], correctAnswer: 'Pine' }, { question: 'How many cushions are on the main seating?', options: ['2', '3' , '5' , 'None'], correctAnswer: '3' }, { question: 'This living room style is best described as:', options: ['Industrial', 'Modern Scandinavian', 'Traditional', 'Bohemian'], correctAnswer: 'Traditional' }];
    this.pictureLevels[2].images[0].questions = [ { question: 'What is the dominant color of the building facades?', options: ['Red brick', 'Gray concrete', 'Yellow stucco', 'Glass panels'], correctAnswer: 'Yellow stucco' }, { question: 'Where is the crosswalk located?', options: ['Near the center of the image', 'Far left side', 'Not visible' , 'Next to a traffic light'], correctAnswer: 'Next to a traffic light' }, { question: 'The tallest building is positioned:', options: ['On the left edge', 'In the background', 'Directly center', 'No tall buildings'], correctAnswer: 'On the left edge' }, { question: 'This street is likely in:', options: ['A rural area', 'A downtown district' , 'A residential suburb' , 'An industrial zone'], correctAnswer: 'A downtown district' }, { question: 'The time of day appears to be:', options: ['Sunrise', 'Midday', 'Night', 'Dusk'], correctAnswer: 'Midday' }];
    this.pictureLevels[2].images[1].questions = [ { question: 'How many train platforms are visible?', options: ['1', '2', '+4', 'None'], correctAnswer: '2' }, { question: 'How many people are using phones?', options: ['None', '1', 'Most passengers', 'Can\'t see'], correctAnswer: '1' }, { question: 'The station building is:', options: ['Small wooden structure', 'Modern glass tower' , 'Underground' , 'Repurposed warehouse'], correctAnswer: 'Repurposed warehouse' }, { question: 'What is the color of the traffic light?', options: ['Green', 'Red', 'Orange', 'Can\'t tell'], correctAnswer: 'Red' }, { question: 'Is there a clock visible?', options: ['Yes', 'No'], correctAnswer: 'No' }];
  }

  ngOnInit(): void {
    this.loadInitialData();

  }

  private loadInitialData(): void {
    this.gamesService.getGameCategories().subscribe({
      next: (categories: any) => {
        if (categories && categories.length > 0) {
          this.gameCategories = categories;
        }
      },
      error: (err: any) => console.error('Failed to load game categories, using local data', err)
    });

    this.gamesService.getPictureLevels().subscribe({
        next: (levels: any) => {
            if (levels && levels.length > 0) {
                this.pictureLevels = levels;
            }
        },
        error: (err: any) => console.error('Failed to load picture levels, using local data', err)
    });
  }

  trackByTab(index: number, item: any): any { return item.tab; }
  trackByCardId(index: number, item: any): any { return item.id; }
  trackByLevel(index: number, item: GameLevel): any { return item.name; }
  trackByIndex(index: number): number { return index; }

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
      next: (response: any) => console.log('Game result saved successfully', response),
      error: (err: any) => console.error('Error saving game result:', err)
    });
  }

  loadUserStats(): void {
    const userId = 'someUserId'; 
    this.gamesService.getUserStats(userId).subscribe({
      next: (stats: any) => this.userStats = stats,
      error: (err: any) => console.error('Failed to load user stats', err)
    });
  }

  backToCategories(): void { this.currentView = 'categories'; this.initializeFloatingIcons(); }
  backToIntro(): void { this.currentView = 'intro'; this.activeTab = null; this.initializeFloatingIcons(); }
  backToLevelSelect(): void { this.currentView = 'level_select'; this.initializeFloatingIcons(); }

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

  initializeAllGames(): void {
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
    this.memoryGameActive = false;
    this.memoryGameCompleted = false;
    this.memoryGameTime = 0;
    this.memoryScore = 0;
  }

  initializePictureFlashGame(): void {
    this.currentPictureLevelData = null;
    this.currentPictureIndex = 0;
    this.currentQuestions = [];
    this.currentQuestionIndex = 0;
    this.pictureShowing = false;
    this.pictureFlashActive = false;
    this.pictureFlashCompleted = false;
    this.pictureFlashScore = 0;
    this.pictureFlashImageViewTimeLeft = 0;
    this.pictureFlashQuestionTimeLeft = 0;
    this.selectedAnswer = null;
    this.answerSubmitted = false; 
    this.lastAnswerCorrect = false; 
    this.pictureFlashCorrectAnswers = 0;
  }

  initializeEagleGame(): void {
    this.birds = [];
    this.targetBird = '';
    this.eagleScore = 0;
    this.eagleTimeLeft = 60; 
    this.eagleActive = false;
    this.eagleCompleted = false;
    this.eagleStreak = 0;
    this.eagleCorrectSelection = -1;
    this.eagleWrongSelection = -1;
    this.eagleTargetCount = 1;
    this.eagleTotalBirds = 12;
  }

  initializeColorMatchGame(): void {
    this.colorMatchActive = false;
    this.colorMatchCompleted = false;
    this.colorMatchScore = 0;
    this.colorMatchTimeLeft = 60; 
    this.colorMatchRound = 0;
    this.colorMatchStreak = 0;
    this.currentColor1 = '';
    this.currentColor2 = '';
    this.currentDisplayText = '';
    this.currentDisplayColor = '';
  }

  initializePetDetectiveGame(): void {
    this.petClues = [];
    this.possiblePets = [];
    this.correctPet = '';
    this.petDetectiveScore = 0;
    this.petDetectiveActive = false;
    this.petDetectiveCompleted = false;
    this.petDetectiveTimeLeft = 0;
  }

  initializeWordBubblesGame(): void {
    this.wordBubblesLetters = '';
    this.wordBubblesWords = [];
    this.userWordInput = '';
    this.wordBubblesScore = 0;
    this.wordBubblesTimeLeft = 120; 
    this.wordBubblesActive = false;
    this.wordBubblesCompleted = false;
    this.wordBubblesFound = [];
  }

  initializeSpeedMatchGame(): void {
    this.currentSpeedSymbol = '';
    this.previousSpeedSymbol = '';
    this.speedMatchScore = 0;
    this.speedMatchTimeLeft = 60;
    this.speedMatchActive = false;
    this.speedMatchCompleted = false;
    this.speedMatchRounds = 0;
  }

  initializeMigrationGame(): void {
    this.migrationBirds = [];
    this.migrationScore = 0;
    this.migrationTimeLeft = 60; 
    this.migrationActive = false;
    this.migrationCompleted = false;
  }

  private resetCurrentGame(): void {
    if (!this.activeTab || !this.currentLevel) return;
    const gameType = this.getCurrentGameType();
    if (!gameType) return;

    switch (gameType) {
      case 'flip_card': this.resetMemoryGame(); break;
      case 'picture_flash': this.resetPictureFlashGame(); break;
      case 'eagle_eye': this.resetEagleGame(); break;
      case 'color_match': this.resetColorMatchGame(); break;
      case 'pet_detective': this.resetPetDetectiveGame(); break;
      case 'word_bubbles': this.resetWordBubblesGame(); break;
      case 'speed_match': this.resetSpeedMatchGame(); break;
      case 'lost_in_migration': this.resetMigrationGame(); break;
    }

  }

  resetMemoryGame(): void {
    if (this.memoryGameTimer) clearInterval(this.memoryGameTimer);
    this.initializeMemoryGame();

    this.startMemoryGame();
  }
  setupMemoryGame(): void { 
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;
    const selectedEmojis = this.shuffleArray([...this.fruitEmojis]).slice(0, settings.pairs);
    const cardValues = this.shuffleArray([...selectedEmojis, ...selectedEmojis]);
    this.memoryCards = cardValues.map((value, index) => ({ id: index, value, flipped: false, matched: false }));
    this.memoryGameActive = true; 
  }
  startMemoryGame(): void { 
      this.setupMemoryGame();
  }
  flipCard(index: number): void {
    if (!this.memoryGameActive || this.memoryGameCompleted) return;
    const card = this.memoryCards[index];
    if (card.flipped || card.matched || this.flippedCards.length === 2) return;

    if (this.moveCount === 0 && this.flippedCards.length === 0) { 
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
      if (this.currentLevel && this.matchedPairs === this.currentLevel.settings.pairs) {
        this.endMemoryGame(true);
      }
    } else {
      setTimeout(() => {
        if(this.memoryGameActive){ 
            firstCard.flipped = false;
            secondCard.flipped = false;
            this.flippedCards = [];
        }
      }, 1000);
    }
  }
  startMemoryTimer(): void {
    if (this.memoryGameTimer) clearInterval(this.memoryGameTimer);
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
    this.memoryGameActive = false;
    this.memoryGameCompleted = true;
    this.calculateMemoryScore();

    if (this.activeTab && this.currentLevel && this.getCurrentGameType()){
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
            completed: success,
            details: { matched_pairs: this.matchedPairs, grid_size: this.currentLevel.settings.gridColumns, time_limit: this.currentLevel.settings.timeLimit }
        };
        this.saveGameResult(gameData);
    }
  }
  calculateMemoryScore(): void {
    if (!this.currentLevel) { this.memoryScore = 0; return; }
    const timeBonus = Math.max(0, (this.currentLevel.settings.timeLimit - this.memoryGameTime) * 5); 
    const movePenalty = Math.max(0, (this.moveCount - this.currentLevel.settings.pairs) * 10); 
    const baseScore = this.matchedPairs * 50;
    this.memoryScore = Math.floor(Math.max(0, baseScore + timeBonus - movePenalty) * this.currentLevel.difficulty);
  }

  resetPictureFlashGame(): void {
    if (this.pictureFlashImageViewTimer) clearInterval(this.pictureFlashImageViewTimer);
    if (this.pictureFlashQuestionTimer) clearInterval(this.pictureFlashQuestionTimer);
    this.initializePictureFlashGame();
    this.startPictureFlashGame();
  }
  startPictureFlashGame(): void {
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;

    this.currentPictureLevelData = this.pictureLevels.find(pl => pl.name.toLowerCase().includes(this.currentLevel!.name.toLowerCase())) || this.pictureLevels[0];
    if (!this.currentPictureLevelData || this.currentPictureLevelData.images.length === 0) {
        console.error("No images found for Picture Flash level:", this.currentLevel.name);
        this.endPictureFlashGame(false); 
        return;
    }

    this.currentPictureIndex = Math.floor(Math.random() * this.currentPictureLevelData.images.length);
    const imageData = this.currentPictureLevelData.images[this.currentPictureIndex];
    this.currentQuestions = this.shuffleArray([...imageData.questions]).slice(0, settings.questionsCount);
    
    this.pictureFlashActive = true;
    this.pictureFlashCompleted = false;
    this.pictureFlashCorrectAnswers = 0;
    this.currentQuestionIndex = 0;

    this.pictureFlashImageViewTimeLeft = settings.viewTime;
    this.pictureFlashQuestionTimeLeft = settings.questionTimeLimit || 90; 
    this.pictureShowing = true;
    this.startPictureFlashImageViewTimer();
  }
  startPictureFlashImageViewTimer(): void {
    if (this.pictureFlashImageViewTimer) clearInterval(this.pictureFlashImageViewTimer);
    this.pictureFlashImageViewTimer = setInterval(() => {
      this.pictureFlashImageViewTimeLeft--;
      if (this.pictureFlashImageViewTimeLeft <= 0) {
        this.pictureShowing = false;
        clearInterval(this.pictureFlashImageViewTimer);
        if (this.currentQuestions.length > 0 && this.pictureFlashActive) {
          this.startPictureFlashQuestionTimer();
        } else if (this.pictureFlashActive) { 
          this.endPictureFlashGame(this.currentQuestions.length === 0); 
        }
      }
    }, 1000);
  }
  startPictureFlashQuestionTimer(): void {
    if (this.pictureFlashQuestionTimer) clearInterval(this.pictureFlashQuestionTimer);
    this.pictureFlashQuestionTimer = setInterval(() => {
      this.pictureFlashQuestionTimeLeft--;
      if (this.pictureFlashQuestionTimeLeft <= 0 && this.pictureFlashActive) {
        this.endPictureFlashGame(false); 
      }
    }, 1000);
  }
  submitPictureAnswer(): void {
    if (!this.selectedAnswer || !this.pictureFlashActive || this.answerSubmitted) return;

    this.answerSubmitted = true;
    const currentQuestion = this.currentQuestions[this.currentQuestionIndex];
    this.lastAnswerCorrect = this.selectedAnswer === currentQuestion.correctAnswer;

    if (this.lastAnswerCorrect) {
      this.pictureFlashCorrectAnswers++;
      this.pictureFlashScore += 100 * (this.currentLevel?.difficulty || 1);
    }

    setTimeout(() => {
      if (!this.pictureFlashActive) return; 

      this.answerSubmitted = false;
      this.selectedAnswer = null;
      this.currentQuestionIndex++;

      if (this.currentQuestionIndex >= this.currentQuestions.length) {
        this.endPictureFlashGame(true); 
      }
    }, 1500);
  }
  endPictureFlashGame(successByAnsweringAll: boolean): void {
    if (!this.pictureFlashActive && !this.pictureFlashCompleted) return;

    if (this.pictureFlashImageViewTimer) clearInterval(this.pictureFlashImageViewTimer);
    if (this.pictureFlashQuestionTimer) clearInterval(this.pictureFlashQuestionTimer);

    this.pictureFlashActive = false;
    this.pictureFlashCompleted = true;

    let overallSuccess = successByAnsweringAll;
    if (!successByAnsweringAll && this.pictureFlashQuestionTimeLeft <= 0) {
      overallSuccess = false; 
    }
    
    if (overallSuccess && this.pictureFlashCorrectAnswers === this.currentQuestions.length) {
      this.pictureFlashScore += 200 * (this.currentLevel?.difficulty || 1);
    }
    if (this.activeTab && this.currentLevel && this.getCurrentGameType()){
        const gameData = {
            game_category: this.activeTab,
            game_type: this.getCurrentGameType(),
            level: this.currentLevel.name,
            difficulty: this.currentLevel.difficulty,
            score: this.pictureFlashScore,
            time_spent: (this.currentLevel.settings.viewTime - Math.max(0, this.pictureFlashImageViewTimeLeft)) +
                        (this.currentLevel.settings.questionTimeLimit - Math.max(0, this.pictureFlashQuestionTimeLeft)),
            correct_answers: this.pictureFlashCorrectAnswers,
            wrong_answers: this.currentQuestions.length - this.pictureFlashCorrectAnswers,
            completed: overallSuccess,
            details: {
                image_index: this.currentPictureIndex,
                questions_count: this.currentQuestions.length,
                view_time: this.currentLevel.settings.viewTime,
                question_time_limit: this.currentLevel.settings.questionTimeLimit
            }
        };
        this.saveGameResult(gameData);
    }
  }

  resetEagleGame(): void {
    if (this.eagleTimer) clearInterval(this.eagleTimer);
    this.initializeEagleGame();
    this.startEagleGame();
  }
  startEagleGame(): void {
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;

    this.eagleActive = true;
    this.eagleCompleted = false;
    this.eagleScore = 0;
    this.eagleStreak = 0;
    this.eagleTimeLeft = settings.timeLimit;
    this.eagleTargetCount = settings.targetCount || 1;
    this.eagleTotalBirds = settings.totalBirds || 12;
    this.birdTypes = settings.birdTypes || ['🐦', '🦅', '🦉', '🦆', '🦜', '🦚'];
    this.targetBird = this.birdTypes[Math.floor(Math.random() * this.birdTypes.length)];

    this.generateBirds();
    this.startEagleTimer();
  }
  generateBirds(): void { 
    this.birds = [];
    for (let i = 0; i < this.eagleTargetCount; i++) {
      this.birds.push({ type: this.targetBird, position: i, matched: false, isTarget: true });
    }
    const nonTargetBirdTypes = this.birdTypes.filter(b => b !== this.targetBird);
    if (nonTargetBirdTypes.length === 0) nonTargetBirdTypes.push(this.birdTypes[0] || '❓'); 

    for (let i = this.birds.length; i < this.eagleTotalBirds; i++) {
      this.birds.push({
        type: nonTargetBirdTypes[Math.floor(Math.random() * nonTargetBirdTypes.length)],
        position: i, matched: false, isTarget: false
      });
    }
    this.birds = this.shuffleArray(this.birds);
  }
  selectBird(index: number): void {
    if (!this.eagleActive || this.birds[index].matched) return;

    const selectedBird = this.birds[index];
    this.birds[index].matched = true;

    if (selectedBird.isTarget) {
      this.handleCorrectSelection(index);
    } else {
      this.handleWrongSelection(index);
    }

    const remainingTargets = this.birds.filter(b => b.isTarget && !b.matched).length;
    if (remainingTargets === 0) {
        this.eagleScore += 50 * (this.currentLevel?.difficulty || 1); 
        setTimeout(() => {
            this.targetBird = this.birdTypes[Math.floor(Math.random() * this.birdTypes.length)]; 
            this.generateBirds();
            this.eagleCorrectSelection = -1; 
        }, 500);

    }
  }
  private handleCorrectSelection(index: number): void {
    this.eagleCorrectSelection = index; this.eagleWrongSelection = -1;
    const baseScore = 10 * (this.currentLevel?.difficulty || 1);
    const streakBonus = Math.floor(this.eagleStreak / 3) * 5;
    this.eagleScore += baseScore + streakBonus;
    this.eagleStreak++;
    setTimeout(() => { this.eagleCorrectSelection = -1;}, 500);
  }
  private handleWrongSelection(index: number): void {
    this.eagleWrongSelection = index; this.eagleCorrectSelection = -1;
    this.eagleScore = Math.max(0, this.eagleScore - 5 * (this.currentLevel?.difficulty || 1) );
    this.eagleStreak = 0;

    setTimeout(() => { this.eagleWrongSelection = -1;}, 500);
  }
  startEagleTimer(): void {
    if (this.eagleTimer) clearInterval(this.eagleTimer);
    this.eagleTimer = setInterval(() => {
      this.eagleTimeLeft--;
      if (this.eagleTimeLeft <= 0 && this.eagleActive) {
        this.endEagleGame(false); 
      }
    }, 1000);
  }
  endEagleGame(success: boolean): void { 
    if (this.eagleTimer) clearInterval(this.eagleTimer);
    this.eagleActive = false;
    this.eagleCompleted = true;

    const actualSuccess = success; 

    const correctSelectionsCount = this.birds.filter(b => b.isTarget && b.matched).length;

    if (this.activeTab && this.currentLevel && this.getCurrentGameType()){
        const gameData = {
            game_category: this.activeTab,
            game_type: this.getCurrentGameType(),
            level: this.currentLevel.name,
            difficulty: this.currentLevel.difficulty,
            score: this.eagleScore,
            time_spent: (this.currentLevel.settings.timeLimit || 0) - Math.max(0, this.eagleTimeLeft),
            correct_answers: correctSelectionsCount, 
            wrong_answers: this.eagleStreak === 0 && this.eagleScore > 0 ? 1: 0, 
            completed: actualSuccess, 
            details: { streak: this.eagleStreak, target_count: this.eagleTargetCount, total_birds: this.eagleTotalBirds }
        };
        this.saveGameResult(gameData);
    }
  }

  resetColorMatchGame(): void {
    if (this.colorMatchTimer) clearInterval(this.colorMatchTimer);
    this.initializeColorMatchGame();
    this.startColorMatchGame();
  }
  startColorMatchGame(): void {
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;

    this.colorMatchActive = true;
    this.colorMatchCompleted = false;
    this.colorMatchScore = 0;
    this.colorMatchTimeLeft = settings.timeLimit;
    this.colorMatchRound = 0;
    this.colorMatchStreak = 0;
    this.currentMode = settings.mode;
    
    this.generateColorMatchChallenge();
    this.startColorMatchTimer();
  }
  generateColorMatchChallenge(): void { 
    this.colorMatchRound++;
    if (this.currentMode === 'word' || this.currentMode === 'color' || this.currentMode === 'word_or_color') {
        const wordIndex = Math.floor(Math.random() * this.colorWords.length);
        this.currentDisplayText = this.colorWords[wordIndex]; 
        const colorIndex = Math.floor(Math.random() * this.colors.length);
        this.currentDisplayColor = this.colors[colorIndex]; 
    } else if (this.currentMode === 'both') { 
        const isMatch = Math.random() > 0.5;
        const c1Index = Math.floor(Math.random() * this.colorOptions.length);
        this.currentColor1 = this.colorOptions[c1Index];
        if (isMatch) {
            this.currentColor2 = this.currentColor1;
        } else {
            let c2Index;
            do { c2Index = Math.floor(Math.random() * this.colorOptions.length); } while (c2Index === c1Index);
            this.currentColor2 = this.colorOptions[c2Index];
        }
    }
  }
  checkColorMatch(userAssertsMatch: boolean): void { 
    if (!this.colorMatchActive) return;
    let actualMatch = false;

    if (this.currentMode === 'word') { 
        actualMatch = this.currentDisplayText.toLowerCase() === this.currentDisplayColor;
    } else if (this.currentMode === 'color') { 

        actualMatch = this.currentDisplayText.toLowerCase() === this.currentDisplayColor;
    } else if (this.currentMode === 'word_or_color'){ 
         actualMatch = this.currentDisplayText.toLowerCase() === this.currentDisplayColor; 
    } else if (this.currentMode === 'both') { 
        actualMatch = this.currentColor1 === this.currentColor2;
    }

    if (userAssertsMatch === actualMatch) {
      this.colorMatchScore += 10 * (this.currentLevel?.difficulty || 1);
      this.colorMatchStreak++;
      if (this.colorMatchStreak % 5 === 0) this.colorMatchScore += 20; 
    } else {
      this.colorMatchScore = Math.max(0, this.colorMatchScore - 5 * (this.currentLevel?.difficulty || 1));
      this.colorMatchStreak = 0;
    }
    this.generateColorMatchChallenge();
  }
  startColorMatchTimer(): void {
    if (this.colorMatchTimer) clearInterval(this.colorMatchTimer);
    this.colorMatchTimer = setInterval(() => {
      this.colorMatchTimeLeft--;
      if (this.colorMatchTimeLeft <= 0 && this.colorMatchActive) {
        this.endColorMatchGame(false); 
      }
    }, 1000);
  }
  endColorMatchGame(success: boolean): void {
    if (this.colorMatchTimer) clearInterval(this.colorMatchTimer);
    this.colorMatchActive = false;
    this.colorMatchCompleted = true;
    if (this.activeTab && this.currentLevel && this.getCurrentGameType()){
        const gameData = {
            game_category: this.activeTab,
            game_type: this.getCurrentGameType(),
            level: this.currentLevel.name,
            difficulty: this.currentLevel.difficulty,
            score: this.colorMatchScore,
            time_spent: (this.currentLevel.settings.timeLimit || 0) - Math.max(0, this.colorMatchTimeLeft),
            completed: success, 
            details: { streak: this.colorMatchStreak, rounds: this.colorMatchRound, mode: this.currentMode }
        };
        this.saveGameResult(gameData);
    }
  }

  resetPetDetectiveGame(): void {
    if (this.petDetectiveTimer) clearInterval(this.petDetectiveTimer);
    this.initializePetDetectiveGame();
    this.startPetDetectiveGame();
  }
  startPetDetectiveGame(): void {
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;

    this.petDetectiveActive = true;
    this.petDetectiveCompleted = false;
    this.petDetectiveScore = 0;
    this.petDetectiveTimeLeft = settings.timeLimit || 90; 
    this.possiblePets = this.shuffleArray([...this.petOptions]).slice(0, settings.optionsCount);
    if (this.possiblePets.length > 0) {
      this.correctPet = this.possiblePets[Math.floor(Math.random() * this.possiblePets.length)];
    } else { 
      this.correctPet = this.petOptions[Math.floor(Math.random() * this.petOptions.length)];
      if (settings.optionsCount > 0) this.possiblePets = [this.correctPet]; 
    }
    this.generatePetClues(this.correctPet);
    this.startPetDetectiveTimer();
  }
  generatePetClues(correctPet: string): void { 
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;
    this.petClues = [];
    if (['🐶', '🐱', '🐹', '🐰'].includes(correctPet)) this.petClues.push("Often kept as a pet.");
    if (['🦊', '🐻', '🐼'].includes(correctPet)) this.petClues.push("Typically lives in the wild.");
    if (['🐶', '🦊'].includes(correctPet)) this.petClues.push("Is a canine.");
    if (['🐱'].includes(correctPet)) this.petClues.push("Is a feline.");
    if (['🐭', '🐹', '🐰'].includes(correctPet)) this.petClues.push("Is relatively small.");
    if (['🐻', '🐼'].includes(correctPet)) this.petClues.push("Is relatively large.");
    if (this.petClues.length < settings.clueCount) this.petClues.push("Has fur."); 

    this.petClues = this.shuffleArray(this.petClues).slice(0, settings.clueCount);
  }
  selectPetOption(pet: string): void { 
    if (!this.petDetectiveActive) return;
    const isCorrect = pet === this.correctPet;
    if (isCorrect) {
      this.petDetectiveScore = 100 * (this.currentLevel?.difficulty || 1);
    } else {
      this.petDetectiveScore = Math.max(0, this.petDetectiveScore - 20 * (this.currentLevel?.difficulty || 1)); // Penalty
    }
    this.endPetDetectiveGame(isCorrect, pet); 
  }
  startPetDetectiveTimer(): void {
    if (this.petDetectiveTimer) clearInterval(this.petDetectiveTimer);
    this.petDetectiveTimer = setInterval(() => {
      this.petDetectiveTimeLeft--;
      if (this.petDetectiveTimeLeft <= 0 && this.petDetectiveActive) {
        this.endPetDetectiveGame(false, null); 
      }
    }, 1000);
  }
  endPetDetectiveGame(success: boolean, selectedPet: string | null): void {
    if (this.petDetectiveTimer) clearInterval(this.petDetectiveTimer);
    this.petDetectiveActive = false;
    this.petDetectiveCompleted = true;
    
    if (this.activeTab && this.currentLevel && this.getCurrentGameType()){
        const gameData = {
            game_category: this.activeTab,
            game_type: this.getCurrentGameType(),
            level: this.currentLevel.name,
            difficulty: this.currentLevel.difficulty,
            score: this.petDetectiveScore,
            time_spent: (this.currentLevel.settings.timeLimit || 0) - Math.max(0, this.petDetectiveTimeLeft),
            completed: success, 
            correct_answers: success ? 1 : 0,
            wrong_answers: !success && selectedPet !== null ? 1 : 0,
            details: {
                correct_pet: this.correctPet, selected_pet: selectedPet,
                clues_count: this.currentLevel.settings.clueCount,
                timed_out: selectedPet === null && !success 
            }
        };
        this.saveGameResult(gameData);
    }
  }

  resetWordBubblesGame(): void {
    if (this.wordBubblesTimer) clearInterval(this.wordBubblesTimer);
    this.initializeWordBubblesGame();
    this.startWordBubblesGame();
  }
  startWordBubblesGame(): void {
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;

    this.wordBubblesActive = true;
    this.wordBubblesCompleted = false;
    this.wordBubblesScore = 0;
    this.wordBubblesTimeLeft = settings.timeLimit;
    this.wordBubblesFound = [];
    this.userWordInput = '';
    
    this.generateWordBubblesLettersAndWords();
    this.startWordBubblesTimer();
  }
  generateWordBubblesLettersAndWords(): void { 
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;
    const consonants = 'BCDFGHJKLMNPQRSTVWXYZ';
    const vowels = 'AEIOU';
    let letters = '';
    for (let i = 0; i < settings.letterCount - Math.min(2, Math.floor(settings.letterCount/3)) ; i++) { // Ensure some consonants
        letters += consonants.charAt(Math.floor(Math.random() * consonants.length));
    }
    for (let i = 0; i < Math.min(2, Math.floor(settings.letterCount/3)); i++) { 
        letters += vowels.charAt(Math.floor(Math.random() * vowels.length));
    }
    this.wordBubblesLetters = this.shuffleArray(letters.split('')).join('');
    
    const exampleWordsByLetterCount: Record<number, string[]> = {
        4: ["BAT", "CAT", "TAB", "ACT"],
        5: ["BRAIN", "TRAIN", "BRAT", "RAT"],
        6: ["STABLE", "TABLE", "LATE", "BATS", "SALE"]
    };
    this.wordBubblesWords = (exampleWordsByLetterCount[settings.letterCount] || ["WORD", "GAME"])
                            .slice(0, settings.minWords + Math.floor(Math.random()*2));
  }
  submitWord(): void { 
    if (!this.wordBubblesActive) return;
    const word = this.userWordInput.toUpperCase().trim();
    if (word.length < 3 || this.wordBubblesFound.includes(word) || !this.canFormWord(word, this.wordBubblesLetters)) {
      this.userWordInput = ''; 
      return;
    }

    if (this.wordBubblesWords.includes(word)) { 
        this.wordBubblesFound.push(word);
        this.wordBubblesScore += word.length * 10 * (this.currentLevel?.difficulty || 1);
        this.userWordInput = '';

        if (this.wordBubblesFound.length === this.wordBubblesWords.length) {
            this.endWordBubblesGame(true); 
        }
    } else {

      this.userWordInput = ''; 
    }
  }
  private canFormWord(word: string, letters: string): boolean {
    const availableLetters = [...letters];
    for (const char of word) {
      const index = availableLetters.indexOf(char);
      if (index === -1) return false;
      availableLetters.splice(index, 1);
    }
    return true;
  }
  startWordBubblesTimer(): void {
    if (this.wordBubblesTimer) clearInterval(this.wordBubblesTimer);
    this.wordBubblesTimer = setInterval(() => {
      this.wordBubblesTimeLeft--;
      if (this.wordBubblesTimeLeft <= 0 && this.wordBubblesActive) {
        this.endWordBubblesGame(false); 
      }
    }, 1000);
  }
  endWordBubblesGame(success: boolean): void {
    if (this.wordBubblesTimer) clearInterval(this.wordBubblesTimer);
    this.wordBubblesActive = false;
    this.wordBubblesCompleted = true;
    
    if (this.activeTab && this.currentLevel && this.getCurrentGameType()){
        const gameData = {
            game_category: this.activeTab,
            game_type: this.getCurrentGameType(),
            level: this.currentLevel.name,
            difficulty: this.currentLevel.difficulty,
            score: this.wordBubblesScore,
            time_spent: (this.currentLevel.settings.timeLimit || 0) - Math.max(0, this.wordBubblesTimeLeft),
            completed: success,
            details: {
                words_found: this.wordBubblesFound.length,
                total_target_words: this.wordBubblesWords.length, 
                letters: this.wordBubblesLetters
            }
        };
        this.saveGameResult(gameData);
    }
  }

  resetSpeedMatchGame(): void {
    if (this.speedMatchSymbolDisplayTimer) clearInterval(this.speedMatchSymbolDisplayTimer);
    if (this.speedMatchMainGameTimerId) clearInterval(this.speedMatchMainGameTimerId);
    this.initializeSpeedMatchGame();
    this.startSpeedMatchGame();
  }
  startSpeedMatchGame(): void {
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;

    this.speedMatchActive = true;
    this.speedMatchCompleted = false;
    this.speedMatchScore = 0;
    this.speedMatchTimeLeft = settings.timeLimit;
    this.speedMatchRounds = 0;
    this.previousSpeedSymbol = ''; 
    this.generateSpeedSymbol(); 

    this.startSpeedMatchSymbolChangeTimer(settings.symbolTime);
    this.startSpeedMatchMainGameTimer();
  }
  generateSpeedSymbol(): void { 
    this.previousSpeedSymbol = this.currentSpeedSymbol;
    this.currentSpeedSymbol = this.speedMatchSymbols[Math.floor(Math.random() * this.speedMatchSymbols.length)];
    this.speedMatchRounds++;
  }
  checkSpeedMatch(userAssertsMatch: boolean): void { 
    if (!this.speedMatchActive) return;
    const actualMatch = this.currentSpeedSymbol === this.previousSpeedSymbol;
    if (userAssertsMatch === actualMatch) {
      this.speedMatchScore += 10 * (this.currentLevel?.difficulty || 1);
    } else {
      this.speedMatchScore = Math.max(0, this.speedMatchScore - 5 * (this.currentLevel?.difficulty || 1));
    }

  }
  startSpeedMatchSymbolChangeTimer(symbolTime: number): void {
    if (this.speedMatchSymbolDisplayTimer) clearInterval(this.speedMatchSymbolDisplayTimer);
    this.speedMatchSymbolDisplayTimer = setInterval(() => {
      if (!this.speedMatchActive) {
        clearInterval(this.speedMatchSymbolDisplayTimer);
        return;
      }
      this.generateSpeedSymbol();
    }, symbolTime);
  }
  startSpeedMatchMainGameTimer(): void {
    if (this.speedMatchMainGameTimerId) clearInterval(this.speedMatchMainGameTimerId);
    this.speedMatchMainGameTimerId = setInterval(() => {
      this.speedMatchTimeLeft--;
      if (this.speedMatchTimeLeft <= 0 && this.speedMatchActive) {
        this.endSpeedMatchGame(false); 
      }
    }, 1000);
  }
  endSpeedMatchGame(success: boolean): void {
    if (this.speedMatchSymbolDisplayTimer) clearInterval(this.speedMatchSymbolDisplayTimer);
    if (this.speedMatchMainGameTimerId) clearInterval(this.speedMatchMainGameTimerId);
    this.speedMatchActive = false;
    this.speedMatchCompleted = true;

    if (this.activeTab && this.currentLevel && this.getCurrentGameType()){
        const gameData = {
            game_category: this.activeTab,
            game_type: this.getCurrentGameType(),
            level: this.currentLevel.name,
            difficulty: this.currentLevel.difficulty,
            score: this.speedMatchScore,
            time_spent: (this.currentLevel.settings.timeLimit || 0) - Math.max(0, this.speedMatchTimeLeft),
            completed: success, 
            details: {
                rounds: this.speedMatchRounds,
                symbol_time: this.currentLevel.settings.symbolTime
            }
        };
        this.saveGameResult(gameData);
    }
  }

  resetMigrationGame(): void {
    if (this.migrationTimer) clearInterval(this.migrationTimer);
    this.initializeMigrationGame();
    this.startMigrationGame();
  }
  startMigrationGame(): void {
    if (!this.currentLevel || !this.currentLevel.settings) return;
    const settings = this.currentLevel.settings;

    this.migrationActive = true;
    this.migrationCompleted = false;
    this.migrationScore = 0;
    this.migrationTimeLeft = settings.timeLimit;
    
    this.generateMigrationBirds();
    this.startMigrationTimer();
  }
  generateMigrationBirds(): void { 
    const birdCount = 5; 
    this.migrationBirds = Array.from({ length: birdCount }, (_, i) => ({
      direction: this.directions[Math.floor(Math.random() * this.directions.length)],
      isTarget: i === Math.floor(birdCount / 2) 
    }));
  }
  selectMigrationBirdDirection(index: number, selectedDirection: string): void { 
    if (!this.migrationActive || !this.migrationBirds[index].isTarget) return;

    if (this.migrationBirds[index].direction === selectedDirection) {
      this.migrationScore += 10 * (this.currentLevel?.difficulty || 1);
    } else {
      this.migrationScore = Math.max(0, this.migrationScore - 5 * (this.currentLevel?.difficulty || 1));
    }
    this.generateMigrationBirds(); 
  }
  startMigrationTimer(): void {
    if (this.migrationTimer) clearInterval(this.migrationTimer);
    this.migrationTimer = setInterval(() => {
      this.migrationTimeLeft--;
      if (this.migrationTimeLeft <= 0 && this.migrationActive) {
        this.endMigrationGame(false); 
      }
    }, 1000);
  }
  endMigrationGame(success: boolean): void {
    if (this.migrationTimer) clearInterval(this.migrationTimer);
    this.migrationActive = false;
    this.migrationCompleted = true;
    if (this.activeTab && this.currentLevel && this.getCurrentGameType()){
        const gameData = {
            game_category: this.activeTab,
            game_type: this.getCurrentGameType(),
            level: this.currentLevel.name,
            difficulty: this.currentLevel.difficulty,
            score: this.migrationScore,
            time_spent: (this.currentLevel.settings.timeLimit || 0) - Math.max(0, this.migrationTimeLeft),
            completed: success, 
            details: { speed: this.currentLevel.settings.speed }
        };
        this.saveGameResult(gameData);
    }
  }

  showLevelSelect(tab: GameTab, index: number): void {
    this.activeTab = tab;
    this.currentSubGame[tab] = index;
    const gameType = this.getGamesForTab(tab)[index]?.type;

    if (gameType) {
      this.currentLevels = this.gameLevels[gameType as SpecificGameType] || [];
      if (this.currentLevels.length === 0) {
        console.warn(`No levels defined for game type: ${gameType}`);
      }
      this.currentView = 'level_select';
    } else {
      console.error('Game type not found for tab and index.');
      this.currentView = 'categories'; 
    }
    this.initializeFloatingIcons();
  }

  selectLevel(level: GameLevel): void {
    if (!level?.settings) {
      console.error('Invalid level or level settings selected');
      return;
    }
    this.currentLevel = level;
    this.currentView = 'game';
    this.resetCurrentGame();
  }


  initializeFloatingIcons(): void {
    this.floatingIcons = [];
    const iconCount = 15;
    const currentIconsSet = this.activeTab ? this.iconCategories[this.activeTab] : ['bi-brain', 'bi-lightbulb', 'bi-cpu', 'bi-robot'];

    for (let i = 0; i < iconCount; i++) {
      this.floatingIcons.push({
        icon: currentIconsSet[Math.floor(Math.random() * currentIconsSet.length)],
        x: Math.random() * 100,
        y: Math.random() * 100,
        speed: 0.2 + Math.random() * 0.8,
        size: 1 + Math.random() * 2
      });
    }
    if (!this.activeTab) { 
      const allIcons = Object.values(this.iconCategories).flat();
      for (let i = 0; i < 5; i++) { 
        this.floatingIcons.push({
          icon: allIcons[Math.floor(Math.random() * allIcons.length)],
          x: Math.random() * 100, y: Math.random() * 100,
          speed: 0.2 + Math.random() * 0.8, size: 1 + Math.random() * 2
        });
      }
    }
    if(typeof requestAnimationFrame !== 'undefined') this.animateIcons(); 
  }

  animateIcons(): void {
    const animate = () => {
      if (this.currentView === 'intro' || this.currentView === 'categories' || this.currentView === 'level_select') {
        this.floatingIcons.forEach(icon => {
          icon.y -= icon.speed * 0.1; 
          icon.x += Math.sin(icon.y * 0.01) * 0.05; 
          if (icon.y < -5) { 
            icon.y = 105;
            icon.x = Math.random() * 100;
          }
        });
        this.floatingIcons = [...this.floatingIcons]; 
        requestAnimationFrame(animate);
      }
    };
    if(typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(animate);
  }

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
    if (this.pictureFlashImageViewTimer) clearInterval(this.pictureFlashImageViewTimer);
    if (this.pictureFlashQuestionTimer) clearInterval(this.pictureFlashQuestionTimer);
    if (this.eagleTimer) clearInterval(this.eagleTimer);
    if (this.colorMatchTimer) clearInterval(this.colorMatchTimer);
    if (this.petDetectiveTimer) clearInterval(this.petDetectiveTimer);
    if (this.wordBubblesTimer) clearInterval(this.wordBubblesTimer);
    if (this.speedMatchSymbolDisplayTimer) clearInterval(this.speedMatchSymbolDisplayTimer);
    if (this.speedMatchMainGameTimerId) clearInterval(this.speedMatchMainGameTimerId);
    if (this.migrationTimer) clearInterval(this.migrationTimer);
  }

  logGameState(): void {
    console.log('Current Game State:', {
      view: this.currentView,
      tab: this.activeTab,
      subGame: this.currentSubGame[this.activeTab!],
      level: this.currentLevel,
      gameType: this.getCurrentGameType(),
      memoryGameActive: this.memoryGameActive,
      pictureFlashActive: this.pictureFlashActive,
      eagleActive: this.eagleActive,
    });
  }

  checkImagePaths(): void { 
    console.log('Picture Flash Image Sets:', this.pictureLevels.map(levelSet => ({
        name: levelSet.name,
        images: levelSet.images.map(imgData => imgData.url)
    })));
  }



isNextLevelAvailable(gameType: SpecificGameType): boolean {
  if (!this.currentLevel || !this.gameLevels[gameType]) {
    return false;
  }
  const gameSpecificLevels = this.gameLevels[gameType];
  const currentIndex = gameSpecificLevels.findIndex(level => level.name === this.currentLevel!.name && level.difficulty === this.currentLevel!.difficulty);
  return currentIndex !== -1 && currentIndex < gameSpecificLevels.length - 1;
}

goToNextLevel(gameType: SpecificGameType): void {
  if (!this.currentLevel || !this.gameLevels[gameType]) {
    return;
  }
  const gameSpecificLevels = this.gameLevels[gameType];
  const currentIndex = gameSpecificLevels.findIndex(level => level.name === this.currentLevel!.name && level.difficulty === this.currentLevel!.difficulty);

  if (this.isNextLevelAvailable(gameType)) { 
    const nextLevel = gameSpecificLevels[currentIndex + 1];
    this.selectLevel(nextLevel);
  }
}
}