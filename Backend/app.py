from functools import wraps
from mailbox import Message
import os
import re
import secrets
import logging
from datetime import datetime, timedelta
from dotenv import load_dotenv
from flask import Flask, request, jsonify, send_from_directory
from flask_pymongo import PyMongo
from bson.objectid import ObjectId
from werkzeug.security import generate_password_hash, check_password_hash
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token,
    jwt_required, get_jwt_identity
)
from models import user
from utils import send_reset_email
from config import Config
import socket
from socket import SO_REUSEADDR, SOL_SOCKET
from bson import json_util
import json
from models.question import Question
from bson import ObjectId
from typing import Dict, List, Optional
import json
from enum import Enum
from bson import ObjectId
from datetime import datetime
import smtplib
from email.mime.text import MIMEText
import os
from dotenv import load_dotenv
from functools import wraps
from werkzeug.security import generate_password_hash, check_password_hash
from bson import ObjectId
import jwt
from datetime import datetime, timedelta

load_dotenv()

app = Flask(__name__)

app.config.from_object(Config)
app.config["MONGO_URI"] = os.getenv('MONGO_URI', 'mongodb://localhost:27017/projetpfe')
app.config["JWT_SECRET_KEY"] = os.getenv('JWT_SECRET_KEY', 'your-very-secure-secret-key')
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=24)

CORS(app, resources={
    r"/api/*": {
        "origins": ["*"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Authorization", "Content-Type"],
        "supports_credentials": True
    },
    r"/api/admin/*": {
        "origins": ["*"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Authorization", "Content-Type"],
        "supports_credentials": True
    }
})

mongo = PyMongo(app)



print("Collections in database:", mongo.db.list_collection_names())
print("Questions count:", mongo.db.questions.count_documents({}))

jwt = JWTManager(app)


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

@app.route('/')
def home():
    return jsonify({
        "message": "Welcome to the API",
        "endpoints": {
            "login": "/api/login (POST)",
            "signup": "/api/signup (POST)",
            "protected": "/api/protected (GET, requires JWT)"
        }
    })

@app.route('/favicon.ico')
def favicon():
    return send_from_directory('static', 'favicon.ico')

EMAIL_REGEX = re.compile(r'^[a-zA-Z0-9.+_-]+@[a-zA-Z0-9._-]+\.[a-zA-Z]+$')
PHONE_REGEX = re.compile(r'^\+?[\d\s-]{10,}$')
NAME_REGEX = re.compile(r'^[a-zA-Z\s]*$')
MIN_AGE = 13  

SPECIALIZATIONS = [
    'Health Professional',
    'Psychiatrist',
    'Psychologist',
    'Researcher',
    'Therapist',
    'Patient'
]

GENDERS = ['male', 'female']

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

reset_tokens = {}

def validate_birthday(birthday):
    """Validate birthday format (YYYY-MM-DD) and that user is at least 13 years old"""
    try:
        birth_date = datetime.strptime(birthday, '%Y-%m-%d')
        today = datetime.now()
        age = today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))
        return age >= 13
    except ValueError:
        return False
    
def init_default_game_data():
    """Initialize more complete game data (still in code but better organized)"""
    try:
        if mongo.db.game_categories.count_documents({}) == 0:
            game_categories = [
                {
                    "name": "Memory",
                    "description": "Improve your memory skills",
                    "icon": "🧠",
                    "tab": "memory",
                    "games": [
                        {
                            "name": "Flip Card Memory",
                            "type": "flip_card",
                            "description": "Match pairs of cards"
                        },
                        {
                            "name": "Picture Flash",
                            "type": "picture_flash",
                            "description": "Remember picture details"
                        }
                    ]
                },
            ]
            mongo.db.game_categories.insert_many(game_categories)

        if mongo.db.game_levels.count_documents({}) == 0:
            game_levels = [
                {
                    "name": "Easy",
                    "difficulty": 1,
                    "description": "4 pairs (4x4 grid)",
                    "settings": {
                        "pairs": 4,
                        "gridColumns": 4,
                        "timeLimit": 120
                    },
                    "game_type": "flip_card"
                },
                {
                    "name": "Medium",
                    "difficulty": 2,
                    "description": "8 pairs (4x4 grid)",
                    "settings": {
                        "pairs": 8,
                        "gridColumns": 4,
                        "timeLimit": 180
                    },
                    "game_type": "flip_card"
                },
                {
                    "name": "Beginner",
                    "difficulty": 1,
                    "description": "10s view time, 3 questions",
                    "settings": {
                        "viewTime": 10,
                        "questionsCount": 3
                    },
                    "game_type": "picture_flash"
                }
            ]
            mongo.db.game_levels.insert_many(game_levels)

        if mongo.db.picture_levels.count_documents({}) == 0:
            picture_levels = [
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
                                    "question": "Was there a lake in the image?",
                                    "options": ["Yes", "No"],
                                    "correctAnswer": "Yes"
                                }
                            ]
                        }
                    ]
                }
            ]
            mongo.db.picture_levels.insert_many(picture_levels)

    except Exception as e:
        logging.error(f"Game data initialization error: {str(e)}")

@app.route('/api/games/save-result', methods=['POST'])
@jwt_required()
def save_game_result():
    """Save game result with detailed analytics"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()

        required_fields = ['game_category', 'game_type', 'level', 'difficulty', 'score']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({
                "success": False,
                "error": "Missing required fields",
                "missing": missing_fields
            }), 400

        game_record = {
            "user_id": ObjectId(current_user_id),
            "game_category": data['game_category'],
            "game_type": data['game_type'],
            "level": data['level'],
            "difficulty": data['difficulty'],
            "score": data['score'],
            "time_spent": data.get('time_spent'),
            "moves": data.get('moves'),
            "correct_answers": data.get('correct_answers'),
            "wrong_answers": data.get('wrong_answers'),
            "completed": data.get('completed', True),
            "timestamp": datetime.utcnow(),
            "details": data.get('details', {})
        }

        result = mongo.db.game_records.insert_one(game_record)
        record_id = str(result.inserted_id)

        update_user_game_stats(current_user_id, game_record)

        return jsonify({
            "success": True,
            "message": "Game result saved successfully",
            "record_id": record_id
        }), 201

    except Exception as e:
        logging.error(f"Error saving game result: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

def update_user_game_stats(user_id, game_record):
    """Update user's game statistics"""
    try:
        mongo.db.user_stats.update_one(
            {"user_id": ObjectId(user_id)},
            {
                "$inc": {
                    "total_score": game_record['score'],
                    "games_played": 1,
                    f"stats.{game_record['game_category']}.games_played": 1,
                    f"stats.{game_record['game_category']}.total_score": game_record['score']
                },
                "$set": {
                    "last_played": datetime.utcnow(),
                    f"stats.{game_record['game_category']}.last_played": datetime.utcnow()
                }
            },
            upsert=True
        )

        best_score_key = f"best_scores.{game_record['game_type']}"
        mongo.db.user_stats.update_one(
            {
                "user_id": ObjectId(user_id),
                "$or": [
                    {best_score_key: {"$exists": False}},
                    {best_score_key: {"$lt": game_record['score']}}
                ]
            },
            {
                "$set": {
                    best_score_key: game_record['score'],
                    f"best_scores.{game_record['game_type']}_level": game_record['level'],
                    f"best_scores.{game_record['game_type']}_timestamp": datetime.utcnow()
                }
            }
        )

    except Exception as e:
        logging.error(f"Error updating user stats: {str(e)}")

@app.route('/api/games/user-stats', methods=['GET'])
@jwt_required()
def get_user_game_stats():
    """Get comprehensive game statistics for the current user"""
    try:
        current_user_id = get_jwt_identity()

        stats = mongo.db.user_stats.find_one({"user_id": ObjectId(current_user_id)})
        if not stats:
            return jsonify({
                "success": True,
                "stats": {
                    "total_score": 0,
                    "games_played": 0,
                    "best_scores": {},
                    "category_stats": {
                        cat.value: {
                            "games_played": 0,
                            "total_score": 0,
                            "average_score": 0
                        } for cat in GameCategory
                    }
                }
            })

        category_stats = {}
        for cat in GameCategory:
            cat_stats = stats.get('stats', {}).get(cat.value, {})
            games_played = cat_stats.get('games_played', 0)
            total_score = cat_stats.get('total_score', 0)
            
            category_stats[cat.value] = {
                "games_played": games_played,
                "total_score": total_score,
                "average_score": round(total_score / games_played, 2) if games_played > 0 else 0
            }

        print(f"Fetching stats for user: {current_user_id}") 

        recent_games = list(mongo.db.game_records.find(
            {"user_id": ObjectId(current_user_id)},
            sort=[("timestamp", -1)],
            limit=5
        ))

        response = {
            "success": True,
            "stats": {
                "total_score": stats.get('total_score', 0),
                "games_played": stats.get('games_played', 0),
                "best_scores": stats.get('best_scores', {}),
                "category_stats": category_stats,
                "recent_games": [
                    {
                        "game_type": game['game_type'],
                        "score": game['score'],
                        "level": game['level'],
                        "timestamp": game['timestamp'].isoformat()
                    } for game in recent_games
                ]
            }
        }

        return jsonify(response)

    except Exception as e:
        logging.error(f"Error getting user stats: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


print("Collections in database:", mongo.db.list_collection_names())
print("Game records count:", mongo.db.game_records.count_documents({}))

@app.route('/api/games/history', methods=['GET'])
@jwt_required()
def get_game_history():
    """Get paginated game history for the user"""
    try:
        current_user_id = get_jwt_identity()
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        skip = (page - 1) * per_page

        total = mongo.db.game_records.count_documents({"user_id": ObjectId(current_user_id)})

        games = list(mongo.db.game_records.find(
            {"user_id": ObjectId(current_user_id)},
            sort=[("timestamp", -1)],
            skip=skip,
            limit=per_page
        ))

        response = {
            "success": True,
            "games": [
                {
                    "id": str(game['_id']),
                    "game_type": game['game_type'],
                    "level": game['level'],
                    "score": game['score'],
                    "timestamp": game['timestamp'].isoformat(),
                    "details": game.get('details', {})
                } for game in games
            ],
            "pagination": {
                "page": page,
                "per_page": per_page,
                "total": total,
                "pages": (total + per_page - 1) // per_page
            }
        }

        return jsonify(response)

    except Exception as e:
        logging.error(f"Error getting game history: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/game-categories', methods=['GET'])
def get_game_categories():
    """Get all game categories"""
    try:
        categories = list(mongo.db.game_categories.find({}, {'_id': 0}))
        return jsonify({
            "success": True,
            "categories": categories
        })
    except Exception as e:
        logging.error(f"Error getting game categories: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/signup', methods=['POST'])
def signup():
    """User registration endpoint with comprehensive validation"""
    data = request.get_json()
    
    required_fields = [
        'firstName', 'lastName', 'email', 
        'password', 'phone', 'specialization',
        'birthday', 'gender'
    ]
    missing_fields = [field for field in required_fields if not data.get(field)]
    
    if missing_fields:
        return jsonify({
            'error': 'Missing required fields',
            'missing': missing_fields
        }), 400

    validations = [
        ('firstName', data['firstName'], NAME_REGEX, 'Invalid first name (2-50 letters only)'),
        ('lastName', data['lastName'], NAME_REGEX, 'Invalid last name (2-50 letters only)'),
        ('email', data['email'], EMAIL_REGEX, 'Invalid email format'),
        ('phone', data['phone'], PHONE_REGEX, 'Invalid phone number (10-15 digits)'),
    ]
    
    for field, value, pattern, error_msg in validations:
        if not pattern.match(str(value)):
            return jsonify({'error': error_msg}), 400

    if len(data['password']) < 8:
        return jsonify({
            'error': 'Password must be at least 8 characters'
        }), 400

    try:
        birth_date = datetime.strptime(data['birthday'], '%Y-%m-%d')
        age = (datetime.now() - birth_date).days // 365
        if age < MIN_AGE:
            return jsonify({
                'error': f'You must be at least {MIN_AGE} years old'
            }), 400
    except ValueError:
        return jsonify({'error': 'Invalid date format (YYYY-MM-DD required)'}), 400

    specialization = mongo.db.specializations.find_one(
        {"name": data['specialization'].strip()},
        {"_id": 0, "type": 1}
    )
    if not specialization:
        return jsonify({"error": "Invalid specialization"}), 400

    if data['gender'].lower() not in GENDERS:
        return jsonify({'error': 'Invalid gender value'}), 400

    if mongo.db.users.find_one({'email': data['email'].strip().lower()}):
        return jsonify({'error': 'Email already registered'}), 409

    user = {
        'firstName': data['firstName'].strip(),
        'lastName': data['lastName'].strip(),
        'email': data['email'].strip().lower(),
        'password': generate_password_hash(data['password']),
        'phone': data['phone'].strip(),
        'specialization': data['specialization'].strip(),
        'birthday': birth_date,
        'gender': data['gender'].lower(),
        'createdAt': datetime.utcnow(),
        'updatedAt': datetime.utcnow(),
        'accountStatus': 'pending',
        'emailVerified': False,
        'resetToken': None,
        'profileComplete': False,
        'lastLogin': None
    }

    result = mongo.db.users.insert_one(user)
    user_id = str(result.inserted_id)
    access_token = create_access_token(identity=user_id)

    is_professional = specialization.get('type') == 'professional'
    redirect_path = '/professional-profile' if is_professional else '/profile-settings2'

    response_data = {
        'message': 'User registered successfully. Please verify your email.',
        'user': {
            'id': user_id,
            'firstName': user['firstName'],
            'lastName': user['lastName'],
            'email': user['email'],
            'specialization': user['specialization'],
            'accountType': 'professional' if is_professional else 'patient'
        },
        'access_token': access_token,
        'redirect_to': redirect_path,
        'is_professional': is_professional
    }
    
    return jsonify(response_data), 201


def handle_errors(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        try:
            return f(*args, **kwargs)
        except Exception as e:
            logging.error(f"API Error: {str(e)}", exc_info=True)
            return jsonify({
                'error': 'An unexpected error occurred',
                'details': str(e) if app.debug else None
            }), 500
    return wrapper

@app.route('/api/signup/options', methods=['GET'])
def signup_options():
    try:
        print("\n=== MongoDB Debug ===")
        print("Available collections:", mongo.db.list_collection_names())
        
        collection_names = mongo.db.list_collection_names()
        collection_name = next((name for name in collection_names if name.lower() == 'specializations'), None)
        
        if not collection_name:
            return jsonify({"error": "Specializations collection not found"}), 500
            
        specs = list(mongo.db[collection_name].find({}, {'_id': 0}))
        print("Found specializations:", specs)
        
        return jsonify({
            "specializations": specs,
            "genders": ["male", "female", "other"],
            "requirements": {
                "minAge": 13,
                "password": {
                    "minLength": 8,
                    "requirements": [
                        "uppercase letter",
                        "number",
                        "special character"
                    ]
                }
            }
        })
        
    except Exception as e:
        print("Endpoint error:", str(e))
        return jsonify({"error": "Server error"}), 500                  


@app.route('/api/debug')
def debug():
    return jsonify({
        "db_connection": str(mongo.db.client),
        "collections": mongo.db.list_collection_names(),
        "specializations_count": mongo.db.specializations.count_documents({})
    })

@app.route('/api/login', methods=['POST'])
def login():
    """Simplified login without account status check"""
    try:
        data = request.get_json()
        
        if not data or 'email' not in data or 'password' not in data:
            return jsonify({"error": "Email and password are required"}), 400

        email = data['email'].strip().lower()
        password = data['password']

        user = mongo.db.users.find_one({"email": email})
        if not user:
            return jsonify({"error": "Invalid credentials"}), 401

        if not check_password_hash(user['password'], password):
            return jsonify({"error": "Invalid credentials"}), 401

        access_token = create_access_token(identity=str(user['_id']))
        
        return jsonify({
            "access_token": access_token,
            "user": {
                "id": str(user['_id']),
                "email": user['email'],
                "firstName": user.get('firstName', ''),
                "lastName": user.get('lastName', '')
            }
        }), 200

    except Exception as e:
        return jsonify({"error": "Login failed", "details": str(e)}), 500
    

@app.route('/api/verify-token', methods=['GET'])
@jwt_required()
def verify_token():
    current_user = get_jwt_identity()
    return jsonify({
        "success": True,
        "user_id": current_user,
        "message": "Token is valid"
    }), 200

@app.route('/api/auth/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh_token():
    current_user = get_jwt_identity()
    new_token = create_access_token(identity=current_user)
    return jsonify({
        "success": True,
        "access_token": new_token
    }), 200

@app.route('/api/forgot-password', methods=['POST'])
def forgot_password():
    """Request password reset"""
    try:
        data = request.get_json()
        email = data.get('email')
        
        if not email:
            return jsonify({"error": "Email is required"}), 400
        
        user = mongo.db.users.find_one({"email": email})
        if not user:
            logger.info(f"Password reset requested for non-existent email: {email}")
            return jsonify({"message": "If this email exists, a reset link has been sent"}), 200
        
        token = secrets.token_urlsafe(32)
        
        reset_tokens[token] = {
            'user_id': str(user['_id']),
            'expires': datetime.utcnow() + timedelta(hours=1)
        }
        
        logger.info(f"Password reset token for {email}: {token}")
        
        success, message = send_reset_email(email, token)
        if not success:
            logger.error(f"Failed to send reset email: {message}")
            return jsonify({"error": "Failed to send reset email"}), 500
        
        return jsonify({"message": "Password reset link sent"}), 200

    except Exception as e:
        logger.error(f"Forgot password error: {str(e)}")
        return jsonify({"error": "An unexpected error occurred"}), 500

@app.route('/api/reset-password', methods=['POST'])
def reset_password():
    """Process password reset"""
    try:
        data = request.get_json()
        token = data.get('token')
        new_password = data.get('new_password')
        
        if not token or not new_password:
            return jsonify({"error": "Token and new password are required"}), 400
        
        token_data = reset_tokens.get(token)
        if not token_data:
            logger.warning(f"Invalid reset token attempt: {token}")
            return jsonify({"error": "Invalid or expired token"}), 400
        
        if datetime.utcnow() > token_data['expires']:
            del reset_tokens[token]
            logger.warning(f"Expired reset token attempt: {token}")
            return jsonify({"error": "Token has expired"}), 400
        
        hashed_password = generate_password_hash(new_password)
        mongo.db.users.update_one(
            {"_id": ObjectId(token_data['user_id'])},
            {"$set": {"password": hashed_password}}
        )
        
        del reset_tokens[token]
        
        logger.info(f"Password reset successful for user: {token_data['user_id']}")
        return jsonify({"message": "Password updated successfully"}), 200

    except Exception as e:
        logger.error(f"Reset password error: {str(e)}")
        return jsonify({"error": "An unexpected error occurred"}), 500

@app.route('/api/protected', methods=['GET'])
@jwt_required()
def protected():
    """Example protected endpoint"""
    try:
        current_user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        if not user:
            return jsonify({"error": "User not found"}), 404
            
        return jsonify({
            "message": "Protected endpoint",
            "user": {
                "email": user['email'],
                "firstName": user.get('firstName'),
                "lastName": user.get('lastName')
            }
        }), 200
    except Exception as e:
        logger.error(f"Protected endpoint error: {str(e)}")
        return jsonify({"error": "Server error"}), 500

@app.route('/api/signup/options', methods=['GET'])
def get_signup_options():
    """Get available options for signup form"""
    return jsonify({
        'specializations': SPECIALIZATIONS,
        'genders': GENDERS
    }), 200


@app.route('/api/users/<user_id>', methods=['GET'])
@jwt_required()
def get_user_by_id(user_id):
    """Get user data by ID (protected route)"""
    try:
        current_user_id = get_jwt_identity()
        
        if not ObjectId.is_valid(user_id):
            return jsonify({"error": "Invalid user ID format"}), 400

        user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
        
        if not user:
            return jsonify({"error": "User not found"}), 404

        user_data = {
            "id": str(user['_id']),
            "firstName": user.get('firstName'),
            "lastName": user.get('lastName'),
            "email": user.get('email'),
            "phone": user.get('phone'),
            "specialization": user.get('specialization'),
            "gender": user.get('gender'),
            "accountStatus": user.get('accountStatus', 'active'),
            "createdAt": user.get('createdAt').isoformat() if user.get('createdAt') else None
        }
        if user.get('birthday'):
            user_data['birthday'] = user['birthday'].strftime('%Y-%m-%d')

        return jsonify(user_data), 200

    except Exception as e:
        logger.error(f"Error fetching user data: {str(e)}")
        return jsonify({
            "error": "An unexpected error occurred",
            "details": str(e) if app.debug else None
        }), 500

def init_specializations():
    if 'specializations' not in mongo.db.list_collection_names():
        mongo.db.create_collection('specializations')
        
        default_specializations = [
            {'name': 'Health Professional', 'type': 'professional'},
            {'name': 'Psychiatrist', 'type': 'professional'},
            {'name': 'Psychologist', 'type': 'professional'},
            {'name': 'Researcher', 'type': 'professional'},
            {'name': 'Therapist', 'type': 'professional'},
            {'name': 'Patient', 'type': 'patient'}
        ]
        mongo.db.specializations.insert_many(default_specializations)

init_specializations()

@app.route('/api/specializations', methods=['GET'])
def get_specializations():
    """Get all available specializations"""
    try:
        specs = list(mongo.db.specializations.find({}, {'_id': 0}))
        return jsonify(specs), 200
    except Exception as e:
        logger.error(f"Error getting specializations: {str(e)}")
        return jsonify({"error": "Failed to get specializations"}), 500

@app.route('/api/specializations', methods=['POST'])
@jwt_required()
def add_specialization():
    """Add a new specialization (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not user or not user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        if not data or 'name' not in data or 'type' not in data:
            return jsonify({"error": "Name and type are required"}), 400
            
        if mongo.db.specializations.find_one({"name": data['name']}):
            return jsonify({"error": "Specialization already exists"}), 409
            
        new_spec = {
            "name": data['name'],
            "type": data['type'],  
            "createdAt": datetime.utcnow(),
            "createdBy": current_user_id
        }
        
        mongo.db.specializations.insert_one(new_spec)
        return jsonify({"message": "Specialization added successfully"}), 201
        
    except Exception as e:
        logger.error(f"Error adding specialization: {str(e)}")
        return jsonify({"error": "Failed to add specialization"}), 500

@app.route('/api/users/<user_id>', methods=['PUT'])
@jwt_required()
def update_user(user_id):
    try:
        current_user_id = get_jwt_identity()
        
        if current_user_id != user_id:
            return jsonify({"error": "Unauthorized"}), 403

        data = request.get_json()
        
        if not data:
            return jsonify({"error": "No data provided"}), 400
        if 'birthday' in data:
            try:
                if isinstance(data['birthday'], str):
                    if 'T' in data['birthday']:  
                        data['birthday'] = datetime.fromisoformat(data['birthday'].replace('Z', ''))
                    else: 
                        data['birthday'] = datetime.strptime(data['birthday'], '%Y-%m-%d')
            except ValueError as e:
                return jsonify({
                    "error": "Invalid date format",
                    "details": str(e),
                    "received": data['birthday']
                }), 400

        allowed_fields = ['firstName', 'lastName', 'phone', 'birthday', 'gender']
        updates = {k: v for k, v in data.items() if k in allowed_fields}
        
        updates['updatedAt'] = datetime.utcnow()

        result = mongo.db.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": updates}
        )

        updated_user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
        if not updated_user:
            return jsonify({"error": "User not found"}), 404

        updated_user['_id'] = str(updated_user['_id'])
        if 'birthday' in updated_user and isinstance(updated_user['birthday'], datetime):
            updated_user['birthday'] = updated_user['birthday'].isoformat() + 'Z'
        if 'updatedAt' in updated_user and isinstance(updated_user['updatedAt'], datetime):
            updated_user['updatedAt'] = updated_user['updatedAt'].isoformat() + 'Z'

        return jsonify({
            "message": "User updated successfully",
            "user": updated_user
        }), 200

    except Exception as e:
        return jsonify({
            "error": "An unexpected error occurred",
            "details": str(e),
            "type": type(e).__name__
        }), 500

def paginate_questions(request, selection):
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    start = (page - 1) * per_page
    end = start + per_page
    
    questions = [question.format() for question in selection]
    current_questions = questions[start:end]
    
    return current_questions


class JSONEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, ObjectId):
            return str(o)
        if isinstance(o, datetime):
            return o.isoformat()
        return super().default(o)

app.json_encoder = JSONEncoder

def paginate_questions(request, questions):
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    start = (page - 1) * per_page
    end = start + per_page
    
    paginated_questions = questions[start:end]
    return paginated_questions

app.config["MONGO_URI"] = "mongodb://localhost:27017/iqtest"
mongo = PyMongo(app)

@app.route('/api/iq-test/results', methods=['GET'])
@jwt_required()
def get_iq_test_results():
    """Get aggregated IQ test results for the user"""
    try:
        current_user_id = get_jwt_identity()
        print(f"Current user ID: {current_user_id}") 

        pipeline = [
            {"$match": {"user_id": ObjectId(current_user_id), "type": "iq_test"}},
            {"$group": {
                "_id": "$test_type",
                "average_score": {"$avg": "$score"},
                "count": {"$sum": 1},
                "last_taken": {"$max": "$timestamp"}
            }}
        ]
        
        results = list(mongo.db.test_results.aggregate(pipeline))
        
        formatted_results = []
        for result in results:
            formatted_results.append({
                "test_type": result["_id"],
                "average_score": round(result["average_score"], 1),
                "count": result["count"],
                "last_taken": result["last_taken"].isoformat() + 'Z' if result["last_taken"] else None
            })
        
        return jsonify({
            "success": True,
            "results": formatted_results
        }), 200

    except Exception as e:
        logging.error(f"Error getting IQ test results: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/iq-test/history', methods=['GET'])
@jwt_required()
def get_iq_test_history():
    """Get paginated IQ test history for the user"""
    try:
        current_user_id = get_jwt_identity()
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        skip = (page - 1) * per_page

        total = mongo.db.test_results.count_documents({
            "user_id": ObjectId(current_user_id),
            "type": "iq_test"
        })

        tests = list(mongo.db.test_results.find(
            {
                "user_id": ObjectId(current_user_id),
                "type": "iq_test"
            },
            sort=[("timestamp", -1)],
            skip=skip,
            limit=per_page
        ))

        formatted_tests = []
        for test in tests:
            formatted_tests.append({
                "id": str(test["_id"]),
                "test_type": test["test_type"],
                "score": test["score"],
                "timestamp": test["timestamp"].isoformat() + 'Z',
                "details": test.get("details", {})
            })

        return jsonify({
            "success": True,
            "tests": formatted_tests,
            "pagination": {
                "page": page,
                "per_page": per_page,
                "total": total,
                "pages": (total + per_page - 1) // per_page
            }
        })

    except Exception as e:
        logging.error(f"Error getting IQ test history: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/iq-test/save-result', methods=['POST'])
@jwt_required()
def save_iq_test_result():
    """Save IQ test result with detailed analytics"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()

        required_fields = ['test_type', 'score']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({
                "success": False,
                "error": "Missing required fields",
                "missing": missing_fields
            }), 400

        test_record = {
            "user_id": ObjectId(current_user_id),
            "type": "iq_test",
            "test_type": data['test_type'],
            "score": data['score'],
            "timestamp": datetime.utcnow(),
            "details": data.get('details', {})
        }

        result = mongo.db.test_results.insert_one(test_record)
        record_id = str(result.inserted_id)

        return jsonify({
            "success": True,
            "message": "IQ test result saved successfully",
            "record_id": record_id
        }), 201

    except Exception as e:
        logging.error(f"Error saving IQ test result: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


@app.route('/api/questions', methods=['GET'])
def get_questions():
    """Get questions by category with proper initialization"""
    try:
        test_type = request.args.get('type')
        logger.info(f"Fetching questions for category: {test_type}")
        
        if not test_type:
            return jsonify({
                'success': False,
                'message': 'Test type parameter is required',
                'valid_types': ['logical', 'numerical', 'memory']
            }), 400
        
        category_count = mongo.db.questions.count_documents({"category": test_type})
        if category_count < 16:
            Question.initialize_sample_questions()
            category_count = mongo.db.questions.count_documents({"category": test_type})
            if category_count < 16:
                return jsonify({
                    'success': False,
                    'message': f'Not enough questions available for category: {test_type}',
                    'available': category_count,
                    'required': 16
                }), 404
        
        pipeline = [
            {"$match": {"category": test_type}},
            {"$sample": {"size": 16}}
        ]
        
        questions = list(mongo.db.questions.aggregate(pipeline))
        
        formatted_questions = []
        for q in questions:
            q['_id'] = str(q['_id'])
            if 'correctAnswer' in q:
                q['correct_answer'] = q.pop('correctAnswer')
            if 'memorizationContent' in q:
                q['memorization_content'] = q.pop('memorizationContent')
            formatted_questions.append(q)
        
        return jsonify({
            'success': True,
            'category': test_type,
            'count': len(formatted_questions),
            'questions': formatted_questions
        })
        
    except Exception as e:
        logger.error(f"Error fetching questions: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500
    

@app.route('/force-init-questions', methods=['GET'])
def force_init_questions():
    from models.question import Question
    mongo.db.questions.delete_many({})
    success = Question.initialize_sample_questions(force=True)
    
    counts = {
        'total': mongo.db.questions.count_documents({}),
        'logical': mongo.db.questions.count_documents({"category": "logical"}),
        'numerical': mongo.db.questions.count_documents({"category": "numerical"}),
        'memory': mongo.db.questions.count_documents({"category": "memory"})
    }
    
    return jsonify({
        'success': success,
        'message': 'Questions reinitialized',
        'counts': counts
    })

@app.route('/api/questions', methods=['POST'])
@jwt_required()
def create_question():
    """Create a new question (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not user or not user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        
        required_fields = ['question', 'options', 'correct_answer', 'difficulty', 'category']
        missing_fields = [field for field in required_fields if field not in data or not data[field]]
        
        if missing_fields:
            return jsonify({
                'success': False,
                'error': 'Missing required fields',
                'missing': missing_fields
            }), 400
            
        if data['correct_answer'] not in data['options']:
            return jsonify({
                'success': False,
                'error': 'Correct answer must be one of the options'
            }), 400
            
        question_data = {
            'question': data['question'],
            'options': data['options'],
            'correct_answer': data['correct_answer'],
            'difficulty': data['difficulty'],
            'category': data['category'],
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        
        if 'memorization_content' in data:
            question_data['memorization_content'] = data['memorization_content']
        if 'explanation' in data:
            question_data['explanation'] = data['explanation']
            
        result = mongo.db.questions.insert_one(question_data)
        
        return jsonify({
            'success': True,
            'message': 'Question created successfully',
            'question_id': str(result.inserted_id)
        }), 201
        
    except Exception as e:
        logger.error(f"Error creating question: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/questions/debug', methods=['GET'])
def debug_questions():
    """Debug endpoint to check question counts"""
    counts = {
        'total': mongo.db.questions.count_documents({}),
        'logical': mongo.db.questions.count_documents({"category": "logical"}),
        'numerical': mongo.db.questions.count_documents({"category": "numerical"}),
        'memory': mongo.db.questions.count_documents({"category": "memory"})
    }
    return jsonify({
        'success': True,
        'counts': counts,
        'collections': mongo.db.list_collection_names()
    })

def init_specializations():
    """Initialize specializations collection if it doesn't exist"""
    if 'specializations' not in mongo.db.list_collection_names():
        mongo.db.create_collection('specializations')
        
        default_specializations = [
            {'name': 'Health Professional', 'type': 'professional'},
            {'name': 'Psychiatrist', 'type': 'professional'},
            {'name': 'Psychologist', 'type': 'professional'},
            {'name': 'Researcher', 'type': 'professional'},
            {'name': 'Therapist', 'type': 'professional'},
            {'name': 'Patient', 'type': 'patient'}
        ]
        mongo.db.specializations.insert_many(default_specializations)


@app.route('/api/games/categories', methods=['GET'])
def get_all_game_categories():
    """Get all game categories with their games"""
    try:
        categories = list(mongo.db.game_categories.find({}))
        
        formatted_categories = []
        for category in categories:
            category['_id'] = str(category['_id'])
            formatted_categories.append(category)
        
        return jsonify({
            "success": True,
            "categories": formatted_categories
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/games/categories', methods=['POST'])
@jwt_required()
def create_game_category():
    """Create a new game category (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not user or not user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        
        required_fields = ['name', 'description', 'icon', 'tab']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({
                "error": "Missing required fields",
                "missing": missing_fields
            }), 400
            
        if data['tab'] not in [cat.value for cat in GameCategory]:
            return jsonify({
                "error": "Invalid game category tab",
                "valid_tabs": [cat.value for cat in GameCategory]
            }), 400
            
        if mongo.db.game_categories.find_one({"tab": data['tab']}):
            return jsonify({
                "error": "Game category with this tab already exists"
            }), 409
            
        category = {
            "name": data['name'],
            "description": data['description'],
            "icon": data['icon'],
            "tab": data['tab'],
            "games": data.get('games', []),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        result = mongo.db.game_categories.insert_one(category)
        
        return jsonify({
            "success": True,
            "message": "Game category created successfully",
            "category_id": str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/games/categories/<tab>', methods=['PUT'])
@jwt_required()
def update_game_category(tab):
    """Update a game category (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not user or not user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        
        if not data:
            return jsonify({"error": "No data provided"}), 400
            
        updates = {
            "name": data.get('name'),
            "description": data.get('description'),
            "icon": data.get('icon'),
            "updated_at": datetime.utcnow()
        }
        
        updates = {k: v for k, v in updates.items() if v is not None}
        
        result = mongo.db.game_categories.update_one(
            {"tab": tab},
            {"$set": updates}
        )
        
        if result.modified_count == 0:
            return jsonify({
                "success": False,
                "error": "Category not found or no changes made"
            }), 404
            
        return jsonify({
            "success": True,
            "message": "Category updated successfully"
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/games/categories/<tab>/games', methods=['POST'])
@jwt_required()
def add_game_to_category(tab):
    """Add a game to a category (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not user or not user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        
        required_fields = ['name', 'type', 'description']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({
                "error": "Missing required fields",
                "missing": missing_fields
            }), 400
            
        if data['type'] not in [t.value for t in SpecificGameType]:
            return jsonify({
                "error": "Invalid game type",
                "valid_types": [t.value for t in SpecificGameType]
            }), 400
            
        category = mongo.db.game_categories.find_one({"tab": tab})
        if not category:
            return jsonify({"error": "Category not found"}), 404
            
        if any(game['type'] == data['type'] for game in category.get('games', [])):
            return jsonify({
                "error": "Game with this type already exists in category"
            }), 409
            
        game = {
            "name": data['name'],
            "type": data['type'],
            "description": data['description']
        }
        
        result = mongo.db.game_categories.update_one(
            {"tab": tab},
            {"$push": {"games": game}, "$set": {"updated_at": datetime.utcnow()}}
        )
        
        return jsonify({
            "success": True,
            "message": "Game added to category successfully"
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/games/levels', methods=['GET'])
def get_game_levels():
    """Get levels for a specific game type"""
    try:
        game_type = request.args.get('game_type')
        
        if not game_type:
            return jsonify({
                "error": "game_type parameter is required",
                "valid_types": [t.value for t in SpecificGameType]
            }), 400
            
        levels = list(mongo.db.game_levels.find({"game_type": game_type}))
        
        formatted_levels = []
        for level in levels:
            level['_id'] = str(level['_id'])
            formatted_levels.append(level)
        
        return jsonify({
            "success": True,
            "levels": formatted_levels
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/games/levels', methods=['POST'])
@jwt_required()
def create_game_level():
    """Create a new game level (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not user or not user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        
        required_fields = ['name', 'difficulty', 'description', 'settings', 'game_type']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({
                "error": "Missing required fields",
                "missing": missing_fields
            }), 400
            
        if data['game_type'] not in [t.value for t in SpecificGameType]:
            return jsonify({
                "error": "Invalid game type",
                "valid_types": [t.value for t in SpecificGameType]
            }), 400
            
        level = {
            "name": data['name'],
            "difficulty": data['difficulty'],
            "description": data['description'],
            "settings": data['settings'],
            "game_type": data['game_type'],
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        result = mongo.db.game_levels.insert_one(level)
        
        return jsonify({
            "success": True,
            "message": "Game level created successfully",
            "level_id": str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/games/picture-levels', methods=['GET' , 'OPTIONS'])
def get_picture_levels():
    """Get all picture levels"""
    try:
        levels = list(mongo.db.picture_levels.find({}))
        
        formatted_levels = []
        for level in levels:
            level['_id'] = str(level['_id'])
            formatted_levels.append(level)
        
        return jsonify({
            "success": True,
            "levels": formatted_levels
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/games/picture-levels', methods=['POST'])
@jwt_required()
def create_picture_level():
    """Create a new picture level (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not user or not user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        
        required_fields = ['name', 'viewTime', 'questionsCount', 'scoreMultiplier']
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({
                "error": "Missing required fields",
                "missing": missing_fields
            }), 400
            
        level = {
            "name": data['name'],
            "viewTime": data['viewTime'],
            "questionsCount": data['questionsCount'],
            "scoreMultiplier": data['scoreMultiplier'],
            "images": data.get('images', []),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        result = mongo.db.picture_levels.insert_one(level)
        
        return jsonify({
            "success": True,
            "message": "Picture level created successfully",
            "level_id": str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/professionals/<professional_id>', methods=['GET'])
@jwt_required(optional=True)
def get_professional(professional_id):
    """Get professional profile data"""
    try:
        if not ObjectId.is_valid(professional_id):
            return jsonify({"error": "Invalid professional ID format"}), 400

        professional = mongo.db.users.find_one(
            {
                "_id": ObjectId(professional_id),
                "specialization": {
                    "$in": ["Health Professional", "Psychiatrist", "Psychologist", "Researcher", "Therapist"]
                }
            },
            {
                "password": 0,
                "resetToken": 0,
                "emailVerified": 0
            }
        )

        if not professional:
            return jsonify({"error": "Professional not found"}), 404

        professional['_id'] = str(professional['_id'])
        if 'birthday' in professional:
            professional['birthday'] = professional['birthday'].isoformat()
        if 'createdAt' in professional:
            professional['createdAt'] = professional['createdAt'].isoformat()
        if 'updatedAt' in professional:
            professional['updatedAt'] = professional['updatedAt'].isoformat()

        return jsonify(professional), 200

    except Exception as e:
        logger.error(f"Error fetching professional: {str(e)}")
        return jsonify({"error": "An unexpected error occurred"}), 500
    
@app.route('/api/admin/users', methods=['GET'])
@jwt_required()
def get_all_users():
    """Get paginated list of all users (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        current_user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not current_user or not current_user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 10))
        skip = (page - 1) * per_page
        
        users = list(mongo.db.users.find(
            {},
            {"password": 0, "resetToken": 0}  
        ).skip(skip).limit(per_page))
        
        for user in users:
            user['_id'] = str(user['_id'])
            if 'birthday' in user:
                user['birthday'] = user['birthday'].isoformat()
            if 'createdAt' in user:
                user['createdAt'] = user['createdAt'].isoformat()
            if 'updatedAt' in user:
                user['updatedAt'] = user['updatedAt'].isoformat()
            
        total_users = mongo.db.users.count_documents({})
        
        return jsonify({
            "users": users,
            "total": total_users,
            "page": page,
            "per_page": per_page,
            "total_pages": (total_users + per_page - 1) // per_page
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/users/<user_id>', methods=['DELETE'])
@jwt_required()
def admin_delete_user(user_id):
    """Delete a user (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        current_user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not current_user or not current_user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
        if not user:
            return jsonify({"error": "User not found"}), 404
            
        result = mongo.db.users.delete_one({"_id": ObjectId(user_id)})
        
        if result.deleted_count == 1:
            send_email(
                user['email'],
                "Your Account Has Been Deleted",
                f"Dear {user.get('firstName', 'User')},\n\nYour account has been deleted by an administrator."
            )
            
            mongo.db.game_records.delete_many({"user_id": ObjectId(user_id)})
            mongo.db.reports.delete_many({"$or": [
                {"reported_user_id": ObjectId(user_id)},
                {"reporter_id": ObjectId(user_id)}
            ]})
            
            return jsonify({"message": "User deleted successfully"}), 200
        else:
            return jsonify({"error": "Failed to delete user"}), 500
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/users/<user_id>/report', methods=['POST'])
@jwt_required()
def report_user(user_id):
    """Report a user"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        if not data or 'reason' not in data:
            return jsonify({"error": "Reason for report is required"}), 400
            
        if current_user_id == user_id:
            return jsonify({"error": "You cannot report yourself"}), 400
            
        reported_user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
        if not reported_user:
            return jsonify({"error": "User not found"}), 404
            
        report = {
            "reported_user_id": ObjectId(user_id),
            "reporter_id": ObjectId(current_user_id),
            "reason": data['reason'],
            "status": "pending",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        result = mongo.db.reports.insert_one(report)
        
        send_email(
            reported_user['email'],
            "You Have Been Reported",
            f"Dear {reported_user.get('firstName', 'User')},\n\nYou have been reported for the following reason:\n\n{data['reason']}\n\nPlease review your behavior."
        )
        
        admin_email = os.getenv("ADMIN_EMAIL")
        if admin_email:
            send_email(
                admin_email,
                f"New User Report: {reported_user.get('firstName', 'User')}",
                f"A new report has been submitted:\n\nReporter ID: {current_user_id}\nReported User: {user_id}\nReason: {data['reason']}"
            )
        
        return jsonify({
            "message": "User reported successfully",
            "report_id": str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/reports', methods=['GET'])
@jwt_required()
def get_reports():
    """Get all reports (admin only)"""
    try:
        current_user_id = get_jwt_identity()
        current_user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not current_user or not current_user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('per_page', 10))
        status = request.args.get('status', 'pending')
        skip = (page - 1) * per_page
        
        query = {}
        if status != 'all':
            query['status'] = status
            
        reports = list(mongo.db.reports.find(
            query,
            sort=[("created_at", -1)]
        ).skip(skip).limit(per_page))
        
        for report in reports:
            report['_id'] = str(report['_id'])
            report['reported_user_id'] = str(report['reported_user_id'])
            report['reporter_id'] = str(report['reporter_id'])
            
            reported_user = mongo.db.users.find_one(
                {"_id": ObjectId(report['reported_user_id'])},
                {"firstName": 1, "lastName": 1, "email": 1}
            )
            if reported_user:
                report['reported_user'] = {
                    "name": f"{reported_user.get('firstName', '')} {reported_user.get('lastName', '')}",
                    "email": reported_user.get('email')
                }
                
            reporter = mongo.db.users.find_one(
                {"_id": ObjectId(report['reporter_id'])},
                {"firstName": 1, "lastName": 1, "email": 1}
            )
            if reporter:
                report['reporter'] = {
                    "name": f"{reporter.get('firstName', '')} {reporter.get('lastName', '')}",
                    "email": reporter.get('email')
                }
            
        total_reports = mongo.db.reports.count_documents(query)
        
        return jsonify({
            "reports": reports,
            "total": total_reports,
            "page": page,
            "per_page": per_page,
            "total_pages": (total_reports + per_page - 1) // per_page
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

def send_email(to_email, subject, body):
    """Helper function to send emails using your existing .env configuration"""
    try:
        if app.config['ENV'] == 'development' and not os.getenv("MAIL_SERVER"):
            print(f"Would send email to {to_email}: {subject}")
            print(f"Email body:\n{body}")
            return True
            
        msg = MIMEText(body)
        msg['Subject'] = subject
        msg['From'] = os.getenv("EMAIL_USER", "maysounhamdouni@gmail.com")
        msg['To'] = to_email
        
        with smtplib.SMTP_SSL(
            os.getenv("MAIL_SERVER", "smtp.gmail.com"),
            int(os.getenv("MAIL_PORT", 465))
        ) as server:
            server.login(
                os.getenv("EMAIL_USER", "maysounhamdouni@gmail.com"),
                os.getenv("EMAIL_PASSWORD")
            )
            server.sendmail(msg['From'], [to_email], msg.as_string())
            
        return True
        
    except Exception as e:
        print(f"Failed to send email: {str(e)}")
        logger.error(f"Email sending failed: {str(e)}")
        return False
@app.route('/api/admin/profile', methods=['GET', 'PUT'])
@jwt_required()
def admin_profile():
    try:
        current_user_id = get_jwt_identity()
        
        if not ObjectId.is_valid(current_user_id):
            return jsonify({"error": "Invalid admin ID format"}), 400

        # Handle GET request
        if request.method == 'GET':
            admin = mongo.db.admins.find_one({"_id": ObjectId(current_user_id)})
            if not admin:
                return jsonify({"error": "Admin not found"}), 404
                
            admin_data = {
                "id": str(admin['_id']),
                "name": admin.get('name', ''),
                "email": admin.get('email', ''),
                "dob": admin.get('dob', '').isoformat() if admin.get('dob') else None,
                "mobile": admin.get('mobile', ''),
                "address": admin.get('address', '')
            }
            return jsonify(admin_data), 200
            
        # Handle PUT request
        elif request.method == 'PUT':
            data = request.get_json()
            update_data = {
                "name": data.get('name'),
                "dob": datetime.fromisoformat(data['dob']) if data.get('dob') else None,
                "mobile": data.get('mobile'),
                "address": data.get('address'),
                "updated_at": datetime.utcnow()
            }
            
            # Remove None values
            update_data = {k: v for k, v in update_data.items() if v is not None}
            
            result = mongo.db.admins.update_one(
                {"_id": ObjectId(current_user_id)},
                {"$set": update_data}
            )
            
            if result.modified_count == 0:
                return jsonify({"message": "No changes made"}), 200
                
            return jsonify({"message": "Profile updated successfully"}), 200
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/change-password', methods=['POST'])
@jwt_required()
def admin_change_password():
    """Change admin password with proper validation"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['current_password', 'new_password']
        missing_fields = [field for field in required_fields if field not in data]
        if missing_fields:
            return jsonify({
                "success": False,
                "error": f"Missing required fields: {', '.join(missing_fields)}"
            }), 400
            
        # Validate password length
        if len(data['new_password']) < 8:
            return jsonify({
                "success": False,
                "error": "Password must be at least 8 characters"
            }), 400
            
        # Find admin
        admin = mongo.db.admins.find_one({"_id": ObjectId(current_user_id)})
        if not admin:
            return jsonify({
                "success": False,
                "error": "Admin not found"
            }), 404
            
        # Verify current password
        if not check_password_hash(admin['password'], data['current_password']):
            return jsonify({
                "success": False,
                "error": "Current password is incorrect"
            }), 401
            
        # Update password
        hashed_password = generate_password_hash(data['new_password'])
        result = mongo.db.admins.update_one(
            {"_id": ObjectId(current_user_id)},
            {
                "$set": {
                    "password": hashed_password,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        if result.modified_count == 1:
            return jsonify({
                "success": True,
                "message": "Password updated successfully"
            }), 200
        else:
            return jsonify({
                "success": False,
                "error": "Failed to update password"
            }), 500
            
    except Exception as e:
        logger.error(f"Password change error: {str(e)}")
        return jsonify({
            "success": False,
            "error": "An unexpected error occurred"
        }), 500
    
def init_admin_account():
    """Initialize the default admin account if it doesn't exist"""
    try:
        # Create admins collection if it doesn't exist
        if 'admins' not in mongo.db.list_collection_names():
            mongo.db.create_collection('admins')
            print("Created 'admins' collection")

        admin_email = os.getenv('DEFAULT_ADMIN_EMAIL', 'admin@example.com')
        admin_password = os.getenv('DEFAULT_ADMIN_PASSWORD', 'admin123')
        
        if not mongo.db.admins.find_one({"email": admin_email}):
            mongo.db.admins.insert_one({
                "name": "Admin",
                "email": admin_email,
                "password": generate_password_hash(admin_password),
                "dob": datetime(1990, 1, 1),
                "mobile": "000-000-0000",
                "address": "Admin Address",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            })
            print(f"Default admin account created with email: {admin_email}")
        else:
            print("Admin account already exists")
    except Exception as e:
        print(f"Error initializing admin account: {str(e)}")


@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    print("Admin login endpoint hit!")  
    data = request.get_json()
    print("Received data:", data)  
    if request.method == 'OPTIONS':
        response = jsonify({'status': 'preflight'})
        response.headers.add('Access-Control-Allow-Origin', 'http://localhost:4200')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'POST,OPTIONS')
        return response
    
    if not data or 'email' not in data or 'password' not in data:
        print("Missing email or password")  
        return jsonify({"error": "Email and password required"}), 400

    admin = mongo.db.admins.find_one({"email": data['email']})
    if not admin:
        print("Admin not found") 
        return jsonify({"error": "Invalid credentials"}), 401

    if not check_password_hash(admin['password'], data['password']):
        print("Password mismatch")  
        return jsonify({"error": "Invalid credentials"}), 401

    access_token = create_access_token(identity=str(admin['_id']))
    print("Login successful, token generated")  
    
    return jsonify({
        "access_token": access_token,
        "admin": {
            "id": str(admin['_id']),
            "name": admin.get('name'),
            "email": admin.get('email')
        }
    }), 200
print("Admin exists:", bool(mongo.db.admins.find_one({"email": "maysounhamdouni@gmail.com"})))
print("Collections:", mongo.db.list_collection_names())


@app.route('/api/admin/logout', methods=['POST'])
@jwt_required()
def admin_logout():
    """Admin logout endpoint"""
    try:
        return jsonify({"message": "Logged out successfully"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/debug', methods=['GET'])
def admin_debug():
    """Debug endpoint to check admin collection"""
    try:
        admin_count = mongo.db.admins.count_documents({})
        admins = list(mongo.db.admins.find({}, {'password': 0}).limit(5))
        
        for admin in admins:
            admin['_id'] = str(admin['_id'])
            if 'dob' in admin and isinstance(admin['dob'], datetime):
                admin['dob'] = admin['dob'].isoformat()
        
        return jsonify({
            "admin_count": admin_count,
            "sample_admins": admins,
            "collections": mongo.db.list_collection_names()
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/admin/check', methods=['GET'])
def check_admin_collection():
    """Temporary endpoint to verify admin collection"""
    try:
        collections = mongo.db.list_collection_names()
        admin_exists = 'admins' in collections
        admin_count = mongo.db.admins.count_documents({}) if admin_exists else 0
        
        return jsonify({
            "admin_collection_exists": admin_exists,
            "admin_count": admin_count,
            "collections": collections
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', 'http://localhost:4200')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

@app.before_request
def initialize_data():
    """Initialize application data"""
    try:
        init_specializations()
        
        Question.initialize_sample_questions()
        
        init_default_game_data() 
        init_admin_account()
        
        mongo.db.users.create_index("email", unique=True)
        mongo.db.game_records.create_index([("user_id", 1)])
        mongo.db.game_records.create_index([("game_type", 1)])
        mongo.db.game_records.create_index([("timestamp", -1)])
        mongo.db.questions.create_index([("category", 1)])
        mongo.db.questions.create_index([("difficulty", 1)])
        mongo.db.questions.create_index([("created_at", -1)])
        mongo.db.game_categories.create_index([("tab", 1)], unique=True)
        mongo.db.game_levels.create_index([("game_type", 1)])
        mongo.db.game_levels.create_index([("difficulty", 1)])
        mongo.db.picture_levels.create_index([("name", 1)], unique=True)

        
        logger.info("Application initialization completed successfully")
    except Exception as e:
        logger.error(f"Initialization error: {str(e)}")

@app.before_request
def initialize_data():
    """Initialize application data"""
    try:
        init_specializations()
        
        Question.initialize_sample_questions()
        
        mongo.db.users.create_index("email", unique=True)
        mongo.db.game_records.create_index([("user_id", 1)])
        mongo.db.game_records.create_index([("game_type", 1)])
        mongo.db.game_records.create_index([("timestamp", -1)])
        mongo.db.questions.create_index([("category", 1)])
        mongo.db.questions.create_index([("difficulty", 1)])
        mongo.db.questions.create_index([("created_at", -1)])

        if 'reports' not in mongo.db.list_collection_names():
            mongo.db.create_collection('reports')
            
        mongo.db.reports.create_index([("reported_user_id", 1)])
        mongo.db.reports.create_index([("reporter_id", 1)])
        mongo.db.reports.create_index([("status", 1)])
        mongo.db.reports.create_index([("created_at", -1)])
        logger.info("Application initialization completed successfully")
    
    except Exception as e:
        logger.error(f"Initialization error: {str(e)}")

if __name__ == '__main__':
    app.run(debug=True)
    app.run(host='0.0.0.0', port=5000, debug=True)  