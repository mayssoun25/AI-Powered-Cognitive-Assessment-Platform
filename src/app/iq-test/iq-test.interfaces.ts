export type Difficulty = 'easy' | 'medium' | 'hard' | 'very hard';
export type TestCategory = 'logical' | 'numerical' | 'memory';

export interface APIQuestion {
  _id: string;
  category: TestCategory;
  question: string;
  options: string[];
  correct_answer: string;  
  difficulty: Difficulty;
  test_type: TestCategory; 
  memorization_content?: string; 
  explanation?: string;
  created_at?: string;
  updated_at?: string;
}

export interface IQQuestion {
  question: string;
  options: string[];
  correct_answer: string;
  difficulty: Difficulty;
  memorization_content?: string;
  explanation?: string;
  testType?: TestCategory;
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