import uuid
from bson.objectid import ObjectId
from datetime import datetime

def create_user(email, hashed_password):
    return {
        "email": email,
        "password": hashed_password,
        "reset_token": None
    }

def generate_reset_token():
    return str(uuid.uuid4())

class Question:
    mongo = None  # Will be set by app.py
    
    def __init__(self, question, options, correctAnswer, difficulty, category, 
                 memorizationContent=None, explanation=None):
        self.question = question
        self.options = options
        self.correctAnswer = correctAnswer
        self.difficulty = difficulty
        self.category = category
        self.memorizationContent = memorizationContent
        self.explanation = explanation
        self.created_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
    
    def save(self):
        question_data = {
            'question': self.question,
            'options': self.options,
            'correctAnswer': self.correctAnswer,
            'difficulty': self.difficulty,
            'category': self.category,
            'memorizationContent': self.memorizationContent,
            'explanation': self.explanation,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }
        result = self.mongo.db.questions.insert_one(question_data)
        return result.inserted_id
    
    def to_dict(self):
        return {
            'id': str(self.id),
            'question': self.question,
            'options': self.options,
            'correctAnswer': self.correctAnswer,
            'difficulty': self.difficulty,
            'category': self.category,
            'memorizationContent': self.memorizationContent,
            'explanation': self.explanation,
            'createdAt': self.created_at.isoformat(),
            'updatedAt': self.updated_at.isoformat()
        }
    
    @classmethod
    def find(cls, query=None):
        if query is None:
            query = {}
        return cls.mongo.db.questions.find(query)
    
    @classmethod
    def find_by_id(cls, question_id):
        return cls.mongo.db.questions.find_one({'_id': ObjectId(question_id)})
    
    @classmethod
    def update(cls, question_id, update_data):
        update_data['updated_at'] = datetime.utcnow()
        return cls.mongo.db.questions.find_one_and_update(
            {'_id': ObjectId(question_id)},
            {'$set': update_data},
            return_document=True
        )
    
    @classmethod
    def delete(cls, question_id):
        return cls.mongo.db.questions.delete_one({'_id': ObjectId(question_id)})