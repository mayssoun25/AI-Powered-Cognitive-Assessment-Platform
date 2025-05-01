export type Difficulty = 'easy' | 'medium' | 'hard' | 'very hard';
export type TestCategory = 'logical' | 'numerical' | 'memory';

export interface IQQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  difficulty: Difficulty;
  memorizationContent?: string;
  explanation?: string;
}

export interface IQTestLevel {
  level1: IQQuestion[];
  level2: IQQuestion[];
  level3: IQQuestion[];
  level4: IQQuestion[];
}

export interface IQTestCategory {
  logical: IQTestLevel;
  numerical: IQTestLevel;
  memory: IQTestLevel;
}