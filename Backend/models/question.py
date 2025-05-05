from datetime import datetime
from pymongo import MongoClient
import os

# Connect to MongoDB
client = MongoClient(os.getenv('MONGO_URI', 'mongodb://localhost:27017/'))
db = client['iqtest']
questions_collection = db.questions

class Question:
    @staticmethod
    def create(data):
        """Create a new question"""
        data['createdAt'] = datetime.utcnow()
        data['updatedAt'] = datetime.utcnow()
        result = questions_collection.insert_one(data)
        return str(result.inserted_id)
    
    @staticmethod
    def find_all(query=None):
        """Find all questions"""
        if query is None:
            query = {}
        return list(questions_collection.find(query))
    
    @staticmethod
    def find_by_id(question_id):
        """Find a single question by ID"""
        from bson import ObjectId
        return questions_collection.find_one({'_id': ObjectId(question_id)})
    
    @staticmethod
    def update(question_id, data):
        """Update a question"""
        from bson import ObjectId
        data['updatedAt'] = datetime.utcnow()
        return questions_collection.update_one(
            {'_id': ObjectId(question_id)},
            {'$set': data}
        )
    
    @staticmethod
    def delete(question_id):
        """Delete a question"""
        from bson import ObjectId
        return questions_collection.delete_one({'_id': ObjectId(question_id)})