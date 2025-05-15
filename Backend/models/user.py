from datetime import datetime
from flask_bcrypt import Bcrypt
from pymongo import MongoClient
from bson.objectid import ObjectId
from config import Config
import re
from flask import current_app
from bson.objectid import ObjectId

bcrypt = Bcrypt()

class User:
    def __init__(self):
        self.client = MongoClient(Config.MONGO_URI)
        self.db = self.client.get_database()
        self.users = self.db.users
    
    def create_user(self, user_data):
        """Create a new user in the database"""
        # Check if user already exists by email or phone
        if self.users.find_one({'$or': [
            {'email': user_data['email']},
            {'phone': user_data['phone']}
        ]}):
            return None, 'Email or phone number already registered'
        
        # Prepare user document
        user_doc = {
            'firstName': user_data['firstName'],
            'lastName': user_data['lastName'],
            'email': user_data['email'],
            'phone': user_data['phone'],
            'specialization': user_data['specialization'],
            'birthday': user_data['birthday'],
            'gender': user_data['gender'],
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow(),
            'is_active': True,
            'roles': ['user'],  # Default role
            'cognitive_profile': {}  # Placeholder for cognitive data
        }
        
        # Insert into database
        result = self.users.insert_one(user_doc)
        user_doc['_id'] = str(result.inserted_id)
        
        return user_doc, None
    
    def get_user_by_email(self, email):
        """Retrieve a user by email"""
        user = self.users.find_one({'email': email})
        if user:
            user['_id'] = str(user['_id'])
        return user
    
    def get_user_by_phone(self, phone):
        """Retrieve a user by phone number"""
        user = self.users.find_one({'phone': phone})
        if user:
            user['_id'] = str(user['_id'])
        return user
    def get_all_users():
        users = current_app.mongo.db.users.find()
        return [{**u, "_id": str(u["_id"])} for u in users]

def delete_user_by_id(user_id):
    return current_app.mongo.db.users.delete_one({"_id": ObjectId(user_id)})

def report_user(user_id, reason):
    return current_app.mongo.db.reports.insert_one({
        "user_id": ObjectId(user_id),
        "reason": reason
    })