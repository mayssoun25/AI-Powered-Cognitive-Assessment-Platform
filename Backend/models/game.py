from typing import TypedDict, List, Dict, Literal, Optional
from enum import Enum
import json
import os
from pathlib import Path

# ==================== TYPE DEFINITIONS ====================
class GameCategory(str, Enum):
    MEMORY = 'memory'
    ATTENTION = 'attention'
    PROBLEM_SOLVING = 'problem_solving'
    SPEED = 'speed'

class SpecificGameType(str, Enum):
    FLIP_CARD = 'flip_card'
    PICTURE_FLASH = 'picture_flash'
    EAGLE_EYE = 'eagle_eye'
    COLOR_MATCH = 'color_match'
    PET_DETECTIVE = 'pet_detective'
    WORD_BUBBLES = 'word_bubbles'
    SPEED_MATCH = 'speed_match'
    LOST_IN_MIGRATION = 'lost_in_migration'

class GameTab(str, Enum):
    MEMORY = 'memory'
    ATTENTION = 'attention'
    PROBLEM_SOLVING = 'problem_solving'
    SPEED = 'speed'

class GameInfo(TypedDict):
    name: str
    type: SpecificGameType
    description: str

class GameLevelSettings(TypedDict):
    # Common settings
    difficulty: int
    timeLimit: Optional[int]
    # Game-specific settings
    pairs: Optional[int]  # flip_card
    gridColumns: Optional[int]  # flip_card
    viewTime: Optional[int]  # picture_flash
    questionsCount: Optional[int]  # picture_flash
    targetCount: Optional[int]  # eagle_eye
    totalBirds: Optional[int]  # eagle_eye
    mode: Optional[str]  # color_match
    clueCount: Optional[int]  # pet_detective
    optionsCount: Optional[int]  # pet_detective
    letterCount: Optional[int]  # word_bubbles
    minWords: Optional[int]  # word_bubbles
    symbolTime: Optional[int]  # speed_match
    speed: Optional[float]  # lost_in_migration

class GameLevel(TypedDict):
    name: str
    difficulty: int
    description: str
    settings: GameLevelSettings

class PictureQuestion(TypedDict):
    question: str
    options: List[str]
    correctAnswer: str

class ImageData(TypedDict):
    url: str
    questions: List[PictureQuestion]

class PictureLevel(TypedDict):
    name: str
    viewTime: int
    questionsCount: int
    scoreMultiplier: int
    images: List[ImageData]

class GameCategoryInfo(TypedDict):
    name: str
    description: str
    icon: str
    tab: GameTab
    games: List[GameInfo]

# ==================== GAME DATA MODEL ====================
class CognitiveGamesModel:
    def __init__(self, data_dir: str = 'game_data'):
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(exist_ok=True)
        
        # Initialize file paths
        self.categories_file = self.data_dir / 'categories.json'
        self.levels_file = self.data_dir / 'levels.json'
        self.picture_levels_file = self.data_dir / 'picture_levels.json'
        
        # Initialize data
        self.game_categories = self._load_or_initialize(self.categories_file, self._default_categories)
        self.game_levels = self._load_or_initialize(self.levels_file, self._default_levels)
        self.picture_levels = self._load_or_initialize(self.picture_levels_file, self._default_picture_levels)

    def _load_or_initialize(self, file_path: Path, default_factory):
        if file_path.exists():
            with open(file_path, 'r', encoding='utf-8') as f:
                return json.load(f)
        else:
            data = default_factory()
            self._save_data(file_path, data)
            return data

    def _save_data(self, file_path: Path, data):
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

    @property
    def _default_categories(self) -> List[GameCategoryInfo]:
        return [
            {
                "name": "Memory",
                "description": "Improve your memory skills with these games",
                "icon": "🧠",
                "tab": GameCategory.MEMORY.value,
                "games": [
                    {
                        "name": "Flip Card Memory",
                        "type": SpecificGameType.FLIP_CARD.value,
                        "description": "Match pairs of cards to test your memory"
                    },
                    {
                        "name": "Picture Flash",
                        "type": SpecificGameType.PICTURE_FLASH.value,
                        "description": "Remember details from flashed pictures"
                    }
                ]
            },
            {
                "name": "Attention",
                "description": "Enhance your focus and attention",
                "icon": "👀",
                "tab": GameCategory.ATTENTION.value,
                "games": [
                    {
                        "name": "Eagle Eye",
                        "type": SpecificGameType.EAGLE_EYE.value,
                        "description": "Identify matching birds quickly"
                    },
                    {
                        "name": "Color Challenge",
                        "type": SpecificGameType.COLOR_MATCH.value,
                        "description": "Advanced color recognition and reaction game"
                    }
                ]
            },
            {
                "name": "Problem Solving",
                "description": "Challenge your problem-solving abilities",
                "icon": "🧩",
                "tab": GameCategory.PROBLEM_SOLVING.value,
                "games": [
                    {
                        "name": "Pet Detective",
                        "type": SpecificGameType.PET_DETECTIVE.value,
                        "description": "Use clues to identify the correct pet"
                    },
                    {
                        "name": "Word Bubbles",
                        "type": SpecificGameType.WORD_BUBBLES.value,
                        "description": "Form words from given letters"
                    }
                ]
            },
            {
                "name": "Speed",
                "description": "Test and improve your reaction time",
                "icon": "⚡",
                "tab": GameCategory.SPEED.value,
                "games": [
                    {
                        "name": "Speed Match",
                        "type": SpecificGameType.SPEED_MATCH.value,
                        "description": "Quickly match symbols"
                    },
                    {
                        "name": "Lost in Migration",
                        "type": SpecificGameType.LOST_IN_MIGRATION.value,
                        "description": "Identify bird directions quickly"
                    }
                ]
            }
        ]

    @property
    def _default_levels(self) -> Dict[str, List[GameLevel]]:
        return {
            SpecificGameType.FLIP_CARD.value: [
                {
                    "name": "Easy",
                    "difficulty": 1,
                    "description": "4 pairs (4x4 grid)",
                    "settings": {
                        "pairs": 4,
                        "gridColumns": 4,
                        "timeLimit": 120
                    }
                },
                {
                    "name": "Medium",
                    "difficulty": 2,
                    "description": "8 pairs (4x4 grid)",
                    "settings": {
                        "pairs": 8,
                        "gridColumns": 4,
                        "timeLimit": 180
                    }
                },
                {
                    "name": "Hard",
                    "difficulty": 3,
                    "description": "12 pairs (6x6 grid)",
                    "settings": {
                        "pairs": 12,
                        "gridColumns": 6,
                        "timeLimit": 240
                    }
                },
                {
                    "name": "Expert",
                    "difficulty": 4,
                    "description": "16 pairs (8x8 grid)",
                    "settings": {
                        "pairs": 16,
                        "gridColumns": 8,
                        "timeLimit": 300
                    }
                }
            ],
            SpecificGameType.PICTURE_FLASH.value: [
                {
                    "name": "Easy",
                    "difficulty": 1,
                    "description": "10s view time, 3 questions",
                    "settings": {
                        "viewTime": 10,
                        "questionsCount": 3
                    }
                },
                {
                    "name": "Medium",
                    "difficulty": 2,
                    "description": "7s view time, 4 questions",
                    "settings": {
                        "viewTime": 7,
                        "questionsCount": 4
                    }
                },
                {
                    "name": "Hard",
                    "difficulty": 3,
                    "description": "5s view time, 5 questions",
                    "settings": {
                        "viewTime": 5,
                        "questionsCount": 5
                    }
                }
            ],
            SpecificGameType.EAGLE_EYE.value: [
                {
                    "name": "Beginner",
                    "difficulty": 1,
                    "description": "1 target bird",
                    "settings": {
                        "targetCount": 1,
                        "totalBirds": 12,
                        "timeLimit": 60
                    }
                },
                {
                    "name": "Intermediate",
                    "difficulty": 2,
                    "description": "1-2 target birds",
                    "settings": {
                        "targetCount": 2,
                        "totalBirds": 16,
                        "timeLimit": 60
                    }
                },
                {
                    "name": "Advanced",
                    "difficulty": 3,
                    "description": "1-3 target birds",
                    "settings": {
                        "targetCount": 3,
                        "totalBirds": 20,
                        "timeLimit": 60
                    }
                },
                {
                    "name": "Expert",
                    "difficulty": 4,
                    "description": "2-4 target birds",
                    "settings": {
                        "targetCount": 4,
                        "totalBirds": 24,
                        "timeLimit": 60
                    }
                }
            ],
            SpecificGameType.COLOR_MATCH.value: [
                {
                    "name": "Level 1",
                    "difficulty": 1,
                    "description": "Word matching only",
                    "settings": {
                        "mode": "word",
                        "timeLimit": 40
                    }
                },
                {
                    "name": "Level 2",
                    "difficulty": 2,
                    "description": "Color matching only",
                    "settings": {
                        "mode": "color",
                        "timeLimit": 35
                    }
                },
                {
                    "name": "Level 3",
                    "difficulty": 3,
                    "description": "Word or color matching",
                    "settings": {
                        "mode": "word_or_color",
                        "timeLimit": 30
                    }
                },
                {
                    "name": "Level 4",
                    "difficulty": 4,
                    "description": "Match or no-match",
                    "settings": {
                        "mode": "both",
                        "timeLimit": 30
                    }
                }
            ],
            SpecificGameType.PET_DETECTIVE.value: [
                {
                    "name": "Easy",
                    "difficulty": 1,
                    "description": "3 clues, 5 options",
                    "settings": {
                        "clueCount": 3,
                        "optionsCount": 5
                    }
                },
                {
                    "name": "Medium",
                    "difficulty": 2,
                    "description": "2 clues, 6 options",
                    "settings": {
                        "clueCount": 2,
                        "optionsCount": 6
                    }
                },
                {
                    "name": "Hard",
                    "difficulty": 3,
                    "description": "1 clue, 8 options",
                    "settings": {
                        "clueCount": 1,
                        "optionsCount": 8
                    }
                }
            ],
            SpecificGameType.WORD_BUBBLES.value: [
                {
                    "name": "Easy",
                    "difficulty": 1,
                    "description": "4 letters, 2-3 words",
                    "settings": {
                        "letterCount": 4,
                        "minWords": 2,
                        "timeLimit": 120
                    }
                },
                {
                    "name": "Medium",
                    "difficulty": 2,
                    "description": "5 letters, 3-4 words",
                    "settings": {
                        "letterCount": 5,
                        "minWords": 3,
                        "timeLimit": 120
                    }
                },
                {
                    "name": "Hard",
                    "difficulty": 3,
                    "description": "6 letters, 4-5 words",
                    "settings": {
                        "letterCount": 6,
                        "minWords": 4,
                        "timeLimit": 120
                    }
                }
            ],
            SpecificGameType.SPEED_MATCH.value: [
                {
                    "name": "Slow",
                    "difficulty": 1,
                    "description": "3s per symbol",
                    "settings": {
                        "symbolTime": 3000,
                        "timeLimit": 60
                    }
                },
                {
                    "name": "Medium",
                    "difficulty": 2,
                    "description": "2s per symbol",
                    "settings": {
                        "symbolTime": 2000,
                        "timeLimit": 60
                    }
                },
                {
                    "name": "Fast",
                    "difficulty": 3,
                    "description": "1s per symbol",
                    "settings": {
                        "symbolTime": 1000,
                        "timeLimit": 60
                    }
                },
                {
                    "name": "Lightning",
                    "difficulty": 4,
                    "description": "0.5s per symbol",
                    "settings": {
                        "symbolTime": 500,
                        "timeLimit": 60
                    }
                }
            ],
            SpecificGameType.LOST_IN_MIGRATION.value: [
                {
                    "name": "Easy",
                    "difficulty": 1,
                    "description": "Slow speed",
                    "settings": {
                        "speed": 1,
                        "timeLimit": 60
                    }
                },
                {
                    "name": "Medium",
                    "difficulty": 2,
                    "description": "Medium speed",
                    "settings": {
                        "speed": 1.5,
                        "timeLimit": 60
                    }
                },
                {
                    "name": "Hard",
                    "difficulty": 3,
                    "description": "Fast speed",
                    "settings": {
                        "speed": 2,
                        "timeLimit": 60
                    }
                },
                {
                    "name": "Expert",
                    "difficulty": 4,
                    "description": "Very fast speed",
                    "settings": {
                        "speed": 3,
                        "timeLimit": 60
                    }
                }
            ]
        }

    @property
    def _default_picture_levels(self) -> List[PictureLevel]:
        return [
            {
                "name": "Easy",
                "viewTime": 10,
                "questionsCount": 3,
                "scoreMultiplier": 1,
                "images": [
                    {
                        "url": "assets/memory-game/easy/mountains-lake.jpg",
                        "questions": [
                            {
                                "question": "Was there any mountains?",
                                "options": ["Yes", "No"],
                                "correctAnswer": "Yes"
                            },
                            {
                                "question": "Is there snow visible on the mountain?",
                                "options": ["Yes", "No"],
                                "correctAnswer": "No"
                            },
                            {
                                "question": "What body of water is in the foreground?",
                                "options": ["Lake", "River", "Ocean", "Pond"],
                                "correctAnswer": "Lake"
                            },
                            {
                                "question": "Are there any man-made structures visible?",
                                "options": ["Yes", "No"],
                                "correctAnswer": "No"
                            }
                        ]
                    },
                    {
                        "url": "assets/memory-game/easy/tropical-beach.jpg",
                        "questions": [
                            {
                                "question": "What is the primary color of the water?",
                                "options": ["Blue", "Green", "Gray", "Brown"],
                                "correctAnswer": "Blue"
                            },
                            {
                                "question": "Are there any boats visible on the water?",
                                "options": ["Yes", "No"],
                                "correctAnswer": "No"
                            },
                            {
                                "question": "Was there any trees?",
                                "options": ["Yes", "No"],
                                "correctAnswer": "Yes"
                            },
                            {
                                "question": "Is the sun setting or rising?",
                                "options": ["Setting", "Rising", "Neither", "Cannot tell"],
                                "correctAnswer": "Setting"
                            }
                        ]
                    }
                ]
            },
            {
                "name": "Medium",
                "viewTime": 7,
                "questionsCount": 4,
                "scoreMultiplier": 1.5,
                "images": [
                    {
                        "url": "assets/memory-game/medium/Flowers.jpg",
                        "questions": [
                            {
                                "question": "What is the dominant flower color in the painting?",
                                "options": ["Blue", "Red", "Yellow", "Purple"],
                                "correctAnswer": "Red"
                            },
                            {
                                "question": "Is there fog visible in the scene?",
                                "options": ["Yes", "No"],
                                "correctAnswer": "Yes"
                            },
                            {
                                "question": "The flowers most resemble",
                                "options": ["Poppies", "Roses", "Tulips", "Abstract shapes"],
                                "correctAnswer": "Tulips"
                            },
                            {
                                "question": "Some flowers appear",
                                "options": ["Freshly bloomed", "Starting to wilt", "Fully dried", "Impossible to tell"],
                                "correctAnswer": "Freshly bloomed"
                            }
                        ]
                    },
                    {
                        "url": "assets/memory-game/medium/house.jpg",
                        "questions": [
                            {
                                "question": "What is the primary color of the sofa?",
                                "options": ["Blue", "Beige", "Green", "Patterned"],
                                "correctAnswer": "Blue"
                            },
                            {
                                "question": "What type of trees are reflecting in the water?",
                                "options": ["Pine", "Oak", "Maple", "Birch"],
                                "correctAnswer": "Pine"
                            },
                            {
                                "question": "How many cushions are on the main seating?",
                                "options": ["2", "3", "5", "None"],
                                "correctAnswer": "3"
                            },
                            {
                                "question": "This living room style is best described as:",
                                "options": ["Industrial", "Modern Scandinavian", "Traditional", "Bohemian"],
                                "correctAnswer": "Traditional"
                            }
                        ]
                    }
                ]
            },
            {
                "name": "Hard",
                "viewTime": 5,
                "questionsCount": 5,
                "scoreMultiplier": 2,
                "images": [
                    {
                        "url": "assets/memory-game/hard/street.jpeg",
                        "questions": [
                            {
                                "question": "What is the dominant color of the building facades?",
                                "options": ["Red brick", "Gray concrete", "Yellow stucco", "Glass panels"],
                                "correctAnswer": "Yellow stucco"
                            },
                            {
                                "question": "Where is the crosswalk located?",
                                "options": ["Near the center of the image", "Far left side", "Not visible", "Next to a traffic light"],
                                "correctAnswer": "Next to a traffic light"
                            },
                            {
                                "question": "The tallest building is positioned:",
                                "options": ["On the left edge", "In the background", "Directly center", "No tall buildings"],
                                "correctAnswer": "On the left edge"
                            },
                            {
                                "question": "This street is likely in:",
                                "options": ["A rural area", "A downtown district", "A residential suburb", "An industrial zone"],
                                "correctAnswer": "A downtown district"
                            },
                            {
                                "question": "The time of day appears to be:",
                                "options": ["Sunrise", "Midday", "Night", "Dusk"],
                                "correctAnswer": "Midday"
                            }
                        ]
                    },
                    {
                        "url": "assets/memory-game/hard/train-station.jpg",
                        "questions": [
                            {
                                "question": "How many train platforms are visible?",
                                "options": ["1", "2", "+4", "None"],
                                "correctAnswer": "2"
                            },
                            {
                                "question": "How many people are using phones?",
                                "options": ["None", "1", "Most passengers", "Can't see"],
                                "correctAnswer": "1"
                            },
                            {
                                "question": "The station building is:",
                                "options": ["Small wooden structure", "Modern glass tower", "Underground", "Repurposed warehouse"],
                                "correctAnswer": "Repurposed warehouse"
                            },
                            {
                                "question": "What is the color of the traffic light?",
                                "options": ["Green", "Red", "Orange", "Can't tell"],
                                "correctAnswer": "Red"
                            },
                            {
                                "question": "Is there a clock visible?",
                                "options": ["Yes", "No"],
                                "correctAnswer": "No"
                            }
                        ]
                    }
                ]
            }
        ]

    # ==================== CRUD OPERATIONS ====================
    # Categories operations
    def get_all_categories(self) -> List[GameCategoryInfo]:
        return self.game_categories

    def get_category_by_tab(self, tab: str) -> Optional[GameCategoryInfo]:
        return next((c for c in self.game_categories if c['tab'] == tab), None)

    def add_category(self, category: GameCategoryInfo):
        if any(c['tab'] == category['tab'] for c in self.game_categories):
            raise ValueError(f"Category with tab '{category['tab']}' already exists")
        self.game_categories.append(category)
        self._save_data(self.categories_file, self.game_categories)

    def update_category(self, tab: str, updated_category: GameCategoryInfo):
        for i, category in enumerate(self.game_categories):
            if category['tab'] == tab:
                self.game_categories[i] = updated_category
                self._save_data(self.categories_file, self.game_categories)
                return
        raise ValueError(f"Category with tab '{tab}' not found")

    def delete_category(self, tab: str):
        self.game_categories = [c for c in self.game_categories if c['tab'] != tab]
        self._save_data(self.categories_file, self.game_categories)

    # Game operations within categories
    def add_game_to_category(self, tab: str, game: GameInfo):
        for category in self.game_categories:
            if category['tab'] == tab:
                if any(g['type'] == game['type'] for g in category['games']):
                    raise ValueError(f"Game with type '{game['type']}' already exists in category '{tab}'")
                category['games'].append(game)
                self._save_data(self.categories_file, self.game_categories)
                return
        raise ValueError(f"Category with tab '{tab}' not found")

    def update_game_in_category(self, tab: str, game_type: str, updated_game: GameInfo):
        for category in self.game_categories:
            if category['tab'] == tab:
                for i, game in enumerate(category['games']):
                    if game['type'] == game_type:
                        category['games'][i] = updated_game
                        self._save_data(self.categories_file, self.game_categories)
                        return
                raise ValueError(f"Game with type '{game_type}' not found in category '{tab}'")
        raise ValueError(f"Category with tab '{tab}' not found")

    def delete_game_from_category(self, tab: str, game_type: str):
        for category in self.game_categories:
            if category['tab'] == tab:
                category['games'] = [g for g in category['games'] if g['type'] != game_type]
                self._save_data(self.categories_file, self.game_categories)
                return
        raise ValueError(f"Category with tab '{tab}' not found")

    # Levels operations
    def get_levels_for_game(self, game_type: str) -> List[GameLevel]:
        return self.game_levels.get(game_type, [])

    def add_level_to_game(self, game_type: str, level: GameLevel):
        if game_type not in self.game_levels:
            self.game_levels[game_type] = []
        self.game_levels[game_type].append(level)
        self._save_data(self.levels_file, self.game_levels)

    def update_level_in_game(self, game_type: str, level_name: str, updated_level: GameLevel):
        if game_type not in self.game_levels:
            raise ValueError(f"Game type '{game_type}' not found")
        
        for i, level in enumerate(self.game_levels[game_type]):
            if level['name'] == level_name:
                self.game_levels[game_type][i] = updated_level
                self._save_data(self.levels_file, self.game_levels)
                return
        
        raise ValueError(f"Level with name '{level_name}' not found in game '{game_type}'")

    def delete_level_from_game(self, game_type: str, level_name: str):
        if game_type in self.game_levels:
            self.game_levels[game_type] = [
                l for l in self.game_levels[game_type] if l['name'] != level_name
            ]
            self._save_data(self.levels_file, self.game_levels)

    # Picture levels operations
    def get_picture_levels(self) -> List[PictureLevel]:
        return self.picture_levels

    def add_picture_level(self, level: PictureLevel):
        if any(l['name'] == level['name'] for l in self.picture_levels):
            raise ValueError(f"Picture level with name '{level['name']}' already exists")
        self.picture_levels.append(level)
        self._save_data(self.picture_levels_file, self.picture_levels)

    def update_picture_level(self, level_name: str, updated_level: PictureLevel):
        for i, level in enumerate(self.picture_levels):
            if level['name'] == level_name:
                self.picture_levels[i] = updated_level
                self._save_data(self.picture_levels_file, self.picture_levels)
                return
        raise ValueError(f"Picture level with name '{level_name}' not found")

    def delete_picture_level(self, level_name: str):
        self.picture_levels = [l for l in self.picture_levels if l['name'] != level_name]
        self._save_data(self.picture_levels_file, self.picture_levels)

    # Image operations within picture levels
    def add_image_to_picture_level(self, level_name: str, image_data: ImageData):
        for level in self.picture_levels:
            if level['name'] == level_name:
                level['images'].append(image_data)
                self._save_data(self.picture_levels_file, self.picture_levels)
                return
        raise ValueError(f"Picture level with name '{level_name}' not found")

    def update_image_in_picture_level(self, level_name: str, image_url: str, updated_image: ImageData):
        for level in self.picture_levels:
            if level['name'] == level_name:
                for i, image in enumerate(level['images']):
                    if image['url'] == image_url:
                        level['images'][i] = updated_image
                        self._save_data(self.picture_levels_file, self.picture_levels)
                        return
                raise ValueError(f"Image with URL '{image_url}' not found in level '{level_name}'")
        raise ValueError(f"Picture level with name '{level_name}' not found")

    def delete_image_from_picture_level(self, level_name: str, image_url: str):
        for level in self.picture_levels:
            if level['name'] == level_name:
                level['images'] = [img for img in level['images'] if img['url'] != image_url]
                self._save_data(self.picture_levels_file, self.picture_levels)
                return
        raise ValueError(f"Picture level with name '{level_name}' not found")

    # Question operations within images
    def add_question_to_image(self, level_name: str, image_url: str, question: PictureQuestion):
        for level in self.picture_levels:
            if level['name'] == level_name:
                for image in level['images']:
                    if image['url'] == image_url:
                        image['questions'].append(question)
                        self._save_data(self.picture_levels_file, self.picture_levels)
                        return
                raise ValueError(f"Image with URL '{image_url}' not found in level '{level_name}'")
        raise ValueError(f"Picture level with name '{level_name}' not found")

    def update_question_in_image(self, level_name: str, image_url: str, question_text: str, updated_question: PictureQuestion):
        for level in self.picture_levels:
            if level['name'] == level_name:
                for image in level['images']:
                    if image['url'] == image_url:
                        for i, question in enumerate(image['questions']):
                            if question['question'] == question_text:
                                image['questions'][i] = updated_question
                                self._save_data(self.picture_levels_file, self.picture_levels)
                                return
                        raise ValueError(f"Question with text '{question_text}' not found in image '{image_url}'")
                raise ValueError(f"Image with URL '{image_url}' not found in level '{level_name}'")
        raise ValueError(f"Picture level with name '{level_name}' not found")

    def delete_question_from_image(self, level_name: str, image_url: str, question_text: str):
        for level in self.picture_levels:
            if level['name'] == level_name:
                for image in level['images']:
                    if image['url'] == image_url:
                        image['questions'] = [
                            q for q in image['questions'] 
                            if q['question'] != question_text
                        ]
                        self._save_data(self.picture_levels_file, self.picture_levels)
                        return
                raise ValueError(f"Image with URL '{image_url}' not found in level '{level_name}'")
        raise ValueError(f"Picture level with name '{level_name}' not found")

# ==================== EXAMPLE USAGE ====================
if __name__ == "__main__":
    # Initialize the game model
    game_model = CognitiveGamesModel()
    
    # Example: Get all categories
    categories = game_model.get_all_categories()
    print("Available categories:", [c['name'] for c in categories])
    
    # Example: Add a new game to a category
    new_game = {
        "name": "Memory Matrix",
        "type": "memory_matrix",
        "description": "Remember patterns in a grid"
    }
    try:
        game_model.add_game_to_category("memory", new_game)
        print("Added new game to Memory category")
    except ValueError as e:
        print(f"Error adding game: {e}")
    
    # Example: Add a new level to an existing game
    new_level = {
        "name": "Ultimate",
        "difficulty": 5,
        "description": "20 pairs (10x10 grid)",
        "settings": {
            "pairs": 20,
            "gridColumns": 10,
            "timeLimit": 360
        }
    }
    game_model.add_level_to_game("flip_card", new_level)
    print("Added new level to Flip Card game")
    
    # Example: Add a new picture level
    new_picture_level = {
        "name": "Ultra Hard",
        "viewTime": 3,
        "questionsCount": 6,
        "scoreMultiplier": 3,
        "images": []
    }
    game_model.add_picture_level(new_picture_level)
    print("Added new picture level")