import uuid
from bson.objectid import ObjectId
from flask_pymongo import PyMongo
from werkzeug.security import generate_password_hash, check_password_hash
import jwt
from datetime import datetime, timedelta
from config import Config

def create_user(email, hashed_password):
    return {
        "email": email,
        "password": hashed_password,
        "reset_token": None,
        "created_at": datetime.utcnow(),
        "last_login": None
    }

def generate_reset_token():
    return str(uuid.uuid4())

class DatabaseModel:
    mongo = None  

class Question(DatabaseModel):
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

class User(DatabaseModel):
    @classmethod
    def find_by_email(cls, email):
        return cls.mongo.db.users.find_one({'email': email})
    
    @classmethod
    def update_user(cls, email, update_data):
        return cls.mongo.db.users.find_one_and_update(
            {'email': email},
            {'$set': update_data},
            return_document=True
        )
    
    @classmethod
    def create_user(cls, user_data):
        user_data['created_at'] = datetime.utcnow()
        result = cls.mongo.db.users.insert_one(user_data)
        return cls.find_by_id(result.inserted_id)
    
    @classmethod
    def find_by_id(cls, user_id):
        return cls.mongo.db.users.find_one({'_id': ObjectId(user_id)})

class GameSession(DatabaseModel):
    @classmethod
    def create(cls, session_data):
        session_data['date_played'] = datetime.utcnow()
        result = cls.mongo.db.game_sessions.insert_one(session_data)
        return cls.find_by_id(result.inserted_id)
    
    @classmethod
    def find_by_user(cls, user_id, limit=10):
        return list(cls.mongo.db.game_sessions.find(
            {'user_id': ObjectId(user_id)}
        ).sort('date_played', -1).limit(limit))
    
    @classmethod
    def aggregate_user_stats(cls, user_id):
        pipeline = [
            {'$match': {'user_id': ObjectId(user_id)}},
            {'$group': {
                '_id': '$game_category',
                'total_score': {'$sum': '$score'},
                'games_played': {'$sum': 1},
                'average_score': {'$avg': '$score'},
                'last_played': {'$max': '$date_played'}
            }}
        ]
        return list(cls.mongo.db.game_sessions.aggregate(pipeline))
    
    @classmethod
    def find_by_id(cls, session_id):
        return cls.mongo.db.game_sessions.find_one({'_id': ObjectId(session_id)})

class UserStats(DatabaseModel):
    @classmethod
    def find_or_create(cls, user_id):
        stats = cls.mongo.db.user_stats.find_one({'user_id': ObjectId(user_id)})
        if not stats:
            stats = {
                'user_id': ObjectId(user_id),
                'total_score': 0,
                'games_played': 0,
                'average_score': 0,
                'best_scores': {},
                'last_played': None
            }
            result = cls.mongo.db.user_stats.insert_one(stats)
            stats['_id'] = result.inserted_id
        return stats
    
    @classmethod
    def update_stats(cls, user_id, game_session):
        stats = cls.find_or_create(user_id)
        
        # Calculate new values
        new_games_played = stats['games_played'] + 1
        new_total_score = stats['total_score'] + game_session['score']
        new_average = new_total_score / new_games_played
        
        # Update best scores
        game_type = game_session['game_type']
        current_best = stats['best_scores'].get(game_type, 0)
        new_best = max(current_best, game_session['score'])
        
        update_data = {
            'total_score': new_total_score,
            'games_played': new_games_played,
            'average_score': new_average,
            'last_played': game_session['date_played'],
            f'best_scores.{game_type}': new_best
        }
        
        cls.mongo.db.user_stats.update_one(
            {'_id': stats['_id']},
            {'$set': update_data}
        )
        
        return cls.mongo.db.user_stats.find_one({'_id': stats['_id']})
    
class Admin:
    @staticmethod
    def initialize_default_admin():
        """Create default admin account if it doesn't exist"""
        if not mongo.db.admins.find_one({'email': Config.DEFAULT_ADMIN_EMAIL}): # type: ignore
            mongo.db.admins.insert_one({ # type: ignore
                'name': 'Admin',
                'email': Config.DEFAULT_ADMIN_EMAIL,
                'password': generate_password_hash(Config.DEFAULT_ADMIN_PASSWORD),
                'dob': '1970-01-01',
                'mobile': '000-000-0000',
                'address': 'Admin Address',
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            })

    @staticmethod
    def authenticate(email, password):
        admin = mongo.db.admins.find_one({'email': email}) # type: ignore
        if admin and check_password_hash(admin['password'], password):
            return admin
        return None

    @staticmethod
    def get_by_id(admin_id):
        return mongo.db.admins.find_one({'_id': admin_id}) # type: ignore

    @staticmethod
    def update_profile(admin_id, data):
        update_data = {
            'name': data.get('name'),
            'dob': data.get('dob'),
            'mobile': data.get('mobile'),
            'address': data.get('address'),
            'updated_at': datetime.utcnow()
        }
        return mongo.db.admins.update_one( # type: ignore
            {'_id': admin_id},
            {'$set': update_data}
        )

    @staticmethod
    def change_password(admin_id, old_password, new_password):
        admin = mongo.db.admins.find_one({'_id': admin_id}) # type: ignore
        if admin and check_password_hash(admin['password'], old_password):
            mongo.db.admins.update_one( # type: ignore
                {'_id': admin_id},
                {'$set': {
                    'password': generate_password_hash(new_password),
                    'updated_at': datetime.utcnow()
                }}
            )
            return True
        return False

    @staticmethod
    def generate_token(admin_id):
        payload = {
            'admin_id': str(admin_id),
            'exp': datetime.utcnow() + timedelta(days=1)
        }
        return jwt.encode(payload, Config.JWT_SECRET_KEY, algorithm='HS256')