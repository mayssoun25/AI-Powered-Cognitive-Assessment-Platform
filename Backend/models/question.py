from datetime import datetime, timezone
from pymongo import MongoClient, errors
import os
import time
from dotenv import load_dotenv
from bson import ObjectId

load_dotenv()

# Connect to MongoDB
client = MongoClient(os.getenv('MONGO_URI', 'mongodb://localhost:27017/'))
db = client['iqtest']
questions_collection = db.questions

class Question:
    @staticmethod
    def create(data):
        """Create a new question"""
        data['created_at'] = datetime.utcnow()
        data['updated_at'] = datetime.utcnow()
        result = questions_collection.insert_one(data)
        return str(result.inserted_id)

    @staticmethod
    def find_by_category(category, limit=16):
        """Find questions by category with optional limit"""
        return list(questions_collection.find({"category": category}).limit(limit))

    @staticmethod
    def find(query=None):
        """Find questions matching query"""
        if query is None:
            query = {}
        return list(questions_collection.find(query))
    
    @staticmethod
    def find_by_id(question_id):
        return questions_collection.find_one({'_id': ObjectId(question_id)})

    def save(self):
        result = questions_collection.insert_one(self.__dict__)
        return result.inserted_id

    @staticmethod
    def update(question_id, data):
        """Update a question"""
        data['updated_at'] = datetime.utcnow()
        return questions_collection.update_one(
            {'_id': ObjectId(question_id)},
            {'$set': data}
        )
    
    @staticmethod
    def delete(question_id):
        """Delete a question"""
        return questions_collection.delete_one({'_id': ObjectId(question_id)})
    
    @staticmethod
    def initialize_sample_questions(force=False):
      """Initialize the database with sample questions"""
      if not force and questions_collection.count_documents({}) > 0:
        print("Questions already exist in database")
        return False

      if force:
        questions_collection.delete_many({})
        print("Existing questions cleared")


        
        sample_questions = [
            # Logical questions
            {
                "category": "logical",
                "question": "If all cats are animals, and all animals are mammals, are all cats mammals?",
                "options": ["Yes", "No"],
                "correct_answer": "Yes",
                "difficulty": "easy",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

            },
        {
          "category": "logical",  
          "question": "Which word does not belong: apple, banana, orange, carrot?",
          "options": ["apple", "banana", "orange", "carrot"],
          "correct_answer": "carrot",
          "difficulty": "easy",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
          "category": "logical",
          "question": "If today is Monday, what day will it be in 3 days?",
          "options": ["Tuesday", "Wednesday", "Thursday", "Friday"],
          "correct_answer": "Thursday",
          "difficulty": "easy",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
          "category": "logical",
          "question": "Which is the odd one out: square, circle, triangle, chair?",
          "options": ["square", "circle", "triangle", "chair"],
          "correct_answer": "chair",
          "difficulty": "easy",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "Which word does not belong: Apple, Banana, Carrot, Dog?",
          "options": ["Apple", "Banana", "carrot", "Dog"],
          "correct_answer": "Dog",
          "difficulty": "medium",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "Complete the analogy: Book is to reading as fork is to ___",
          "options": ["Eating", "Writing", "Cooking", "Cutting"],
          "correct_answer": "Eating",
          "difficulty": "medium",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "If some doctors are scientists and all scientists are researchers, then some doctors must be researchers.",
          "options": ["True", "False", "Uncertain"],
          "correct_answer": "True",
          "difficulty": "medium",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "What comes next: 2, 4, 6, 8, ___?",
          "options": ["9", "10", "12", "14"],
          "correct_answer":"10",
          "difficulty": "medium",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },

        {
            "category": "logical",
          "question": "What is the next letter in the sequence: A, E, I, M, Q, __?",
          "options": ["U", "V", "W"],
          "correct_answer": "U",
          "difficulty": "hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "If in a code, ""COMPUTER"" is ""PMOCRETU"", how is ""KEYBOARD"" written?",
          "options": ["YEKROADB", "YEKDROAB", "YEKDRAOB", "YEKDRABO"],
          "correct_answer": "YEKDRAOB",
          "difficulty": "hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "Three friends have ages that are consecutive prime numbers. The sum is 41. What is the oldest age?",
          "options": ["11", "13", "17", "19"],
          "correct_answer": "17",
          "difficulty": "hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "If all Bloops are Razzies and all Razzies are Lazzies, are all Bloops definitely Lazzies?",
          "options": ["Yes", "No", "Maybe"],
          "correct_answer": "Yes",
          "difficulty": "hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "In a room of 23 people, what is the probability two people share the same birthday?",
          "options": ["10%", "50%", "75%", "90%"],
          "correct_answer": "50%",
          "difficulty": "very hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "If 3 workers can build 3 fences in 3 hours, how many fences can 6 workers build in 6 hours?",
          "options": ["6", "9", "12", "18"],
          "correct_answer": "12",
          "difficulty": "very hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "What is the next number in the sequence: 2, 3, 5, 7, 11, 13, 17, 19, 23, __?",
          "options": ["25", "27", "29", "31"],
          "correct_answer": "29",
          "difficulty": "very hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "logical",
          "question": "A man builds a house rectangular all sides face south. A bear walks by. What color is the bear?",
          "options": ["Black", "White", "Brown", "No bear"],
          "correct_answer": "White",
          "difficulty": "very hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
            # Numerical questions
            {
                "category": "numerical",
                "question": "What is 7 × 8?",
                "options": ["48", "56", "64"],
                "correct_answer": "56",
                "difficulty": "easy",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

            },
        {
            "category": "numerical",
          "question": "What is 15 + 27?",
          "options": ["32", "42", "52"],
          "correct_answer": "42",
          "difficulty": "easy",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "What is 100 ÷ 4?",
          "options": ["20", "25", "30"],
          "correct_answer": "25",
          "difficulty": "easy",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "What is 12 × 5?",
          "options": ["50", "60", "70"],
          "correct_answer": "60",
          "difficulty": "easy",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
          "category": "numerical",
          "question": "What is the next number: 2, 4, 8, 16, ___?",
          "options": ["24", "32", "64"],
          "correct_answer": "32",
          "difficulty": "medium",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "What is 3/4 as a percentage?",
          "options": ["25%", "50%", "75%"],
          "correct_answer": "75%",
          "difficulty": "medium",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
           "category": "numerical",
          "question": "What is 15% of 200?",
          "options": ["15", "30", "45"],
          "correct_answer": "30",
          "difficulty": "medium",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "Solve: 5² + 3³ = ?",
          "options": ["25", "34", "52"],
          "correct_answer": "52",
          "difficulty": "medium",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "If 3x + 7 = 22, what is x?",
          "options": ["3", "5", "7"],
          "correct_answer": "5",
          "difficulty": "hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "What is the square root of 144?",
          "options": ["10", "12", "14"],
          "correct_answer": "12",
          "difficulty": "hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
            "question": "What is the average of 12, 15, 18, and 23?",
          "options": ["15", "17", "19"],
          "correct_answer": "17",
          "difficulty": "hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "What is 7! (7 factorial)?",
          "options": ["5040", "720", "40320"],
          "correct_answer": "5040",
          "difficulty": "hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "What is the sum of the first 50 odd numbers?",
          "options": ["1250", "2500", "5000"],
          "correct_answer": "2500",
          "difficulty": "very hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "What is the next prime number after 37?",
          "options": ["39", "41", "43"],
          "correct_answer": "41",
          "difficulty": "very hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "What is the value of π rounded to 4 decimal places?",
          "options": ["3.1415", "3.1416", "3.1429"],
          "correct_answer": "3.1416",
          "difficulty": "very hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "numerical",
          "question": "What is the area of a circle with radius 5?",
          "options": ["25π", "50π", "100π"],
          "correct_answer": "25π",
          "difficulty": "very hard",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        
      
    },
            # Memory questions
            {
                "category": "memory",
                "question": "Which color was not shown?",
                "options": ["Red", "Yellow", "Blue", "Green"],
                "correct_answer": "Yellow",
                "difficulty": "easy",
                "memorization_content": "Red, Blue, Green",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

            },

        {
           "category": "memory",
          "question": "What was the sequence of numbers?",
          "options": ["1-3-5", "2-4-6", "3-5-7"],
          "correct_answer": "2-4-6",
          "difficulty": "easy",
          "memorization_content": "2, 4, 6",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "Which animal was not mentioned?",
          "options": ["Dog", "Cat", "Bird", "Fish"],
          "correct_answer": "Fish",
          "difficulty": "easy",
          "memorization_content": "Dog, Cat, Bird",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "What was the order of shapes?",
          "options": ["Circle, Square, Triangle", "Square, Triangle, Circle", "Triangle, Circle, Square"],
          "correct_answer": "Square, Triangle, Circle",
          "difficulty": "easy",
          "memorization_content": "Square, Triangle, Circle",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "What was the middle number?",
          "options": ["5", "9", "2"],
          "correct_answer": "9",
          "difficulty": "medium",
          "memorization_content": "5-9-2",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "Which word was third in the sequence?",
          "options": ["Apple", "Banana", "Orange", "Grape"],
          "correct_answer": "Orange",
          "difficulty": "medium",
          "memorization_content": "Apple, Banana, Orange, Grape",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "What was the 4-digit number?",
          "options": ["1357", "2468", "3579"],
          "correct_answer": "2468",
          "difficulty": "medium",
          "memorization_content": "2-4-6-8",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "Which direction was not mentioned?",
          "options": ["North", "East", "South", "West"],
          "correct_answer": "West",
          "difficulty": "medium",
          "memorization_content": "North, East, South",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "Which symbol was second?",
          "options": ["▲", "▼", "◀", "▶"],
          "correct_answer": "▼",
          "difficulty": "hard",
          "memorization_content": "▲ ▼ ◀ ▶",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "What was the sequence of letters?",
          "options": ["A-C-E-G", "B-D-F-H", "C-E-G-I"],
          "correct_answer": "A-C-E-G",
          "difficulty": "hard",
          "memorization_content": "A, C, E, G",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "Which month was not in the list?",
          "options": ["January", "March", "May", "July"],
          "correct_answer": "July",
          "difficulty": "hard",
          "memorization_content": "January, March, May",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)
        },
        {
            "category": 'memory',
          "question": "What was the order of operations?",
          "options": ["Add, Subtract, Multiply", "Multiply, Add, Subtract", "Subtract, Multiply, Add"],
          "correct_answer": "Add, Subtract, Multiply",
          "difficulty": "hard",
          "memorization_content": "Add, Subtract, Multiply",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": 'memory',
          "question": "What was the 5-digit number?",
          "options": ["74925", "74295", "74952"],
          "correct_answer": "74925",
          "difficulty": "very hard",
          "memorization_content": "7-4-9-2-5",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": 'memory',
          "question": "Which chemical element was not listed?",
          "options": ["H", "He", "Li", "Be"],
          "correct_answer": "Be",
          "difficulty": "very hard",
          "memorization_content": "H, He, Li",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "What was the sequence of mathematical constants?",
          "options": ["π, e, φ", "e, φ, π", "φ, π, e"],
          "correct_answer": "π, e, φ",
          "difficulty": "very hard",
          "memorization_content": "pi, e, phi",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        },
        {
            "category": "memory",
          "question": "Which programming language was not mentioned?",
          "options": ["Python", "Java", "C++", "Ruby"],
          "correct_answer": "Ruby",
          "difficulty": "very hard",
          "memorization_content": "Python, Java, C++",
                "created_at": datetime.now(timezone.utc),
                "updated_at": datetime.now(timezone.utc)

        }
      
        ]
            
                    # Insert all sample questions
        try:
            result = questions_collection.insert_many(sample_questions)
            print(f"Inserted {len(result.inserted_ids)} sample questions")
            
            # Create indexes
            questions_collection.create_index("category")
            questions_collection.create_index("difficulty")
            questions_collection.create_index("created_at")
            questions_collection.create_index("updated_at")
            
            return True
        except Exception as e:
            print(f"Error initializing questions: {str(e)}")
            return False

# Initialize when running directly
if __name__ == "__main__":
    print("Initializing sample questions...")
    Question.initialize_sample_questions(force=True)