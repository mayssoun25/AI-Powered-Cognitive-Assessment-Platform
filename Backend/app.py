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
from utils import send_reset_email
from config import Config
import socket
from socket import SO_REUSEADDR, SOL_SOCKET
from models.game import GameRecord
from bson import json_util
import json
from models.question import Question
# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)

# Configuration
app.config.from_object(Config)
app.config["MONGO_URI"] = os.getenv('MONGO_URI', 'mongodb://localhost:27017/projetpfe')
app.config["JWT_SECRET_KEY"] = os.getenv('JWT_SECRET_KEY', 'your-very-secure-secret-key')
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=24)

# Initialize extensions
CORS(app, resources={
    r"/api/*": {
        "origins": ["*"],
        
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Authorization", "Content-Type"],
        "supports_credentials": True
    },
     r"/questions": {"origins": "http://localhost:4200"}  # Specific for questions

})

# Initialize MongoDB first
mongo = PyMongo(app)

print("Collections in database:", mongo.db.list_collection_names())
print("Questions count:", mongo.db.questions.count_documents({}))

jwt = JWTManager(app)

# Now initialize GameRecord with mongo.db
game_model = GameRecord(mongo.db)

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

# Add favicon route to prevent 404 errors
@app.route('/favicon.ico')
def favicon():
    return send_from_directory('static', 'favicon.ico')

# Validation patterns
EMAIL_REGEX = re.compile(r'^[a-zA-Z0-9.+_-]+@[a-zA-Z0-9._-]+\.[a-zA-Z]+$')
PHONE_REGEX = re.compile(r'^\+?[\d\s-]{10,}$')
NAME_REGEX = re.compile(r'^[a-zA-Z\s]*$')

# Constants
SPECIALIZATIONS = [
    'Health Professional',
    'Psychiatrist',
    'Psychologist',
    'Researcher',
    'Therapist',
    'Patient'
]

GENDERS = ['male', 'female']

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Password reset token storage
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

@app.route('/api/signup', methods=['POST'])
def signup():
    """User registration endpoint with dynamic specialization validation"""
    try:
        data = request.get_json()
        
        required_fields = ['firstName', 'lastName', 'email', 'password', 'phone', 'specialization', 'birthday', 'gender']
        missing_fields = [field for field in required_fields if field not in data or not data[field]]
        
        if missing_fields:
            return jsonify({
                'error': 'Missing required fields',
                'missing': missing_fields
            }), 400

        # Validate field formats
        validations = [
            ('firstName', data['firstName'], NAME_REGEX, 'Invalid first name format'),
            ('lastName', data['lastName'], NAME_REGEX, 'Invalid last name format'),
            ('email', data['email'], EMAIL_REGEX, 'Invalid email format'),
            ('phone', data['phone'], PHONE_REGEX, 'Invalid phone number format'),
        ]
        
        for field, value, pattern, error_msg in validations:
            if not pattern.match(value):
                return jsonify({'error': error_msg}), 400
        
        # Validate birthday
        if not validate_birthday(data['birthday']):
            return jsonify({
                'error': 'Invalid birthday or you must be at least 13 years old'
            }), 400
        
        # Validate specialization and gender
        if 'specialization' not in data:
            return jsonify({"error": "Specialization is required"}), 400
            
        specialization = mongo.db.specializations.find_one({"name": data['specialization']})
        if not specialization:
            return jsonify({"error": "Invalid specialization"}), 400
        
        if data['gender'].lower() not in GENDERS:
            return jsonify({'error': 'Invalid gender value'}), 400

        # Check if email already exists
        if mongo.db.users.find_one({'email': data['email']}):
            return jsonify({'error': 'Email already registered'}), 409

        # Hash password
        hashed_password = generate_password_hash(data['password'])

        # Create user document
        user = {
            'firstName': data['firstName'].strip(),
            'lastName': data['lastName'].strip(),
            'email': data['email'].strip().lower(),
            'password': hashed_password,
            'phone': data['phone'].strip(),
            'specialization': data['specialization'],
            'birthday': datetime.strptime(data['birthday'], '%Y-%m-%d'),
            'gender': data['gender'].lower(),
            'createdAt': datetime.utcnow(),
            'updatedAt': datetime.utcnow(),
            'accountStatus': 'active',
            'reset_token': None
        }

        # Insert user
        result = mongo.db.users.insert_one(user)
        user['_id'] = str(result.inserted_id)
        
        # Generate JWT token
        access_token = create_access_token(identity=user['_id'])

        # Determine redirect path based on specialization type
        is_patient = specialization['type'] == 'patient'
        redirect_path = '/profile-settings2' if is_patient else '/professional-profile'
        
        # Prepare response
        response_data = {
            'message': 'User registered successfully',
            'user': {
                'id': user['_id'],
                'firstName': user['firstName'],
                'lastName': user['lastName'],
                'email': user['email'],
                'specialization': user['specialization']
            },
            'access_token': access_token,
            "redirect_to": redirect_path,
            "is_professional": not is_patient
        }
        
        return jsonify(response_data), 201

    except Exception as e:
        logger.error(f"Signup error: {str(e)}")
        return jsonify({
            'error': 'An unexpected error occurred',
            'details': str(e) if app.debug else None
        }), 500

@app.route('/api/login', methods=['POST'])
def login():
    """Enhanced user login endpoint"""
    try:
        data = request.get_json()
        
        # Validate input
        if not data:
            return jsonify({"error": "Request body is required"}), 400
        if 'email' not in data or 'password' not in data:
            return jsonify({"error": "Email and password are required"}), 400

        email = data['email'].strip().lower()
        password = data['password']

        # Debug logging
        logger.info(f"Login attempt for email: {email}")

        user = mongo.db.users.find_one({"email": email})
        if not user:
            logger.warning(f"User not found for email: {email}")
            return jsonify({"error": "Invalid email or password"}), 401

        # Debug logging
        logger.info(f"User found: {user['_id']}")

        if not check_password_hash(user['password'], password):
            logger.warning(f"Invalid password for user: {user['_id']}")
            return jsonify({"error": "Invalid email or password"}), 401

        # Additional account status check
        if user.get('accountStatus') == 'inactive':
            logger.warning(f"Inactive account login attempt: {user['_id']}")
            return jsonify({"error": "Account is inactive"}), 403

        access_token = create_access_token(identity=str(user['_id']))

        user_data = {
            "id": str(user['_id']),
            "firstName": user.get('firstName', ''),
            "lastName": user.get('lastName', ''),
            "email": user.get('email', ''),
            "specialization": user.get('specialization', 'patient'),
            "accountStatus": user.get('accountStatus', 'active')
        }

        logger.info(f"Successful login for user: {user['_id']}")

        return jsonify({
            "message": "Login successful",
            "access_token": access_token,
            "user": user_data
        }), 200

    except Exception as e:
        logger.error(f"Login error: {str(e)}", exc_info=True)
        return jsonify({"error": "An unexpected error occurred"}), 500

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
            # For security, don't reveal if email doesn't exist
            logger.info(f"Password reset requested for non-existent email: {email}")
            return jsonify({"message": "If this email exists, a reset link has been sent"}), 200
        
        # Generate secure token
        token = secrets.token_urlsafe(32)
        
        # Store token with expiration (1 hour)
        reset_tokens[token] = {
            'user_id': str(user['_id']),
            'expires': datetime.utcnow() + timedelta(hours=1)
        }
        
        # Debugging - print token to console
        logger.info(f"Password reset token for {email}: {token}")
        
        # Send email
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
        
        # Verify token exists and isn't expired
        token_data = reset_tokens.get(token)
        if not token_data:
            logger.warning(f"Invalid reset token attempt: {token}")
            return jsonify({"error": "Invalid or expired token"}), 400
        
        if datetime.utcnow() > token_data['expires']:
            del reset_tokens[token]
            logger.warning(f"Expired reset token attempt: {token}")
            return jsonify({"error": "Token has expired"}), 400
        
        # Update password
        hashed_password = generate_password_hash(new_password)
        mongo.db.users.update_one(
            {"_id": ObjectId(token_data['user_id'])},
            {"$set": {"password": hashed_password}}
        )
        
        # Delete used token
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

@app.route('/api/games/record', methods=['POST'])
@jwt_required()
def record_game():
    """Record a game play session with enhanced data structure"""
    try:
        current_user = get_jwt_identity()
        data = request.get_json()
        
        if not data:
            return jsonify({"error": "No data provided"}), 400
            
        # Define required fields based on game category
        required_fields = ['game_type', 'score']
        
        # Additional fields for specific game types
        if data.get('game_type') in ['flip_card', 'picture_flash', 'eagle_eye', 'color_match',
                                    'pet_detective', 'word_bubbles', 'speed_match', 'lost_in_migration']:
            required_fields.extend(['category', 'difficulty', 'time_spent'])
        
        missing_fields = [field for field in required_fields if field not in data]
        
        if missing_fields:
            return jsonify({
                "error": "Missing required fields",
                "missing": missing_fields
            }), 400
        
        # Validate and convert score
        try:
            data['score'] = float(data['score'])
        except ValueError:
            return jsonify({"error": "Score must be a number"}), 400
            
        # Add additional metadata
        data['user_id'] = current_user
        data['timestamp'] = datetime.utcnow()
        
        # For cognitive games
        if data['game_type'] in ['flip_card', 'picture_flash', 'eagle_eye', 'color_match',
                                'pet_detective', 'word_bubbles', 'speed_match', 'lost_in_migration']:
            data['category'] = data.get('category', 'cognitive')
            data['metadata'] = {
                'difficulty': data.get('difficulty', 1),
                'level': data.get('level', 'easy'),
                'time_spent': data.get('time_spent', 0),
                'moves': data.get('moves', 0),
                'streak': data.get('streak', 0)
            }
        
        # Insert the record
        record_id = mongo.db.game_records.insert_one(data).inserted_id
        
        return jsonify({
            "status": "success",
            "message": "Game recorded",
            "record_id": str(record_id),
            "game_type": data['game_type'],
            "category": data.get('category', 'unknown'),
            "score": data['score'],
            "timestamp": data['timestamp'].isoformat()
        }), 201
        
    except Exception as e:
        logger.error(f"Game record error: {str(e)}", exc_info=True)
        return jsonify({
            "status": "error",
            "error": "Failed to record game",
            "details": str(e) if app.debug else None
        }), 500


@app.route('/api/games/history/<game_type>', methods=['GET'])
@jwt_required()
def get_game_history(game_type):
    """Get user's game history with enhanced filtering"""
    try:
        current_user = get_jwt_identity()
        
        # Pagination
        limit = min(int(request.args.get('limit', 10)), 50)
        page = max(int(request.args.get('page', 1)), 1)
        skip = (page - 1) * limit
        
        # Additional filters
        difficulty = request.args.get('difficulty')
        time_range = request.args.get('time_range')  # e.g., '7d', '30d', 'all'
        
        # Base query
        query = {
            "user_id": current_user,
            "game_type": game_type
        }
        
        # Add difficulty filter if provided
        if difficulty:
            if game_type in ['flip_card', 'picture_flash', 'eagle_eye', 'color_match',
                           'pet_detective', 'word_bubbles', 'speed_match', 'lost_in_migration']:
                query['metadata.difficulty'] = int(difficulty)
        
        # Add time range filter if provided
        if time_range and time_range != 'all':
            try:
                days = int(time_range[:-1])
                time_filter = datetime.utcnow() - timedelta(days=days)
                query['timestamp'] = {'$gte': time_filter}
            except:
                pass
        
        # Get records with projection to exclude sensitive fields
        records = list(mongo.db.game_records.find(
            query,
            {"_id": 0, "user_id": 0}
        ).sort("timestamp", -1).skip(skip).limit(limit))
        
        # Convert datetime and add additional processing
        for record in records:
            record['timestamp'] = record['timestamp'].isoformat()
            
            # Calculate performance rating for cognitive games
            if record.get('category') == 'cognitive':
                base_score = record['score']
                difficulty_factor = record['metadata'].get('difficulty', 1)
                record['performance'] = min(100, base_score / (10 * difficulty_factor))
        
        return jsonify({
            "status": "success",
            "game_type": game_type,
            "category": records[0].get('category', 'unknown') if records else 'unknown',
            "count": len(records),
            "total": mongo.db.game_records.count_documents(query),
            "page": page,
            "results": records
        }), 200
        
    except Exception as e:
        logger.error(f"History fetch error: {str(e)}")
        return jsonify({
            "status": "error",
            "error": "Failed to get history",
            "details": str(e) if app.debug else None
        }), 500



@app.route('/api/users/<user_id>', methods=['GET'])
@jwt_required()
def get_user_by_id(user_id):
    """Get user data by ID (protected route)"""
    try:
        # Verify the requesting user has permission (optional)
        current_user_id = get_jwt_identity()
        
        # Validate the user_id format
        if not ObjectId.is_valid(user_id):
            return jsonify({"error": "Invalid user ID format"}), 400

        # Find the user in the database
        user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
        
        if not user:
            return jsonify({"error": "User not found"}), 404

        # Prepare the response data (excluding sensitive information)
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

        # Optionally include birthday if needed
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
        
        # Insert default specializations
        default_specializations = [
            {'name': 'Health Professional', 'type': 'professional'},
            {'name': 'Psychiatrist', 'type': 'professional'},
            {'name': 'Psychologist', 'type': 'professional'},
            {'name': 'Researcher', 'type': 'professional'},
            {'name': 'Therapist', 'type': 'professional'},
            {'name': 'Patient', 'type': 'patient'}
        ]
        mongo.db.specializations.insert_many(default_specializations)

# Call this during app initialization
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
        
        # Check if user is admin (you need to add admin role to your user model)
        if not user or not user.get('is_admin', False):
            return jsonify({"error": "Unauthorized"}), 403
            
        data = request.get_json()
        if not data or 'name' not in data or 'type' not in data:
            return jsonify({"error": "Name and type are required"}), 400
            
        # Check if specialization already exists
        if mongo.db.specializations.find_one({"name": data['name']}):
            return jsonify({"error": "Specialization already exists"}), 409
            
        new_spec = {
            "name": data['name'],
            "type": data['type'],  # 'professional' or 'patient'
            "createdAt": datetime.utcnow(),
            "createdBy": current_user_id
        }
        
        mongo.db.specializations.insert_one(new_spec)
        return jsonify({"message": "Specialization added successfully"}), 201
        
    except Exception as e:
        logger.error(f"Error adding specialization: {str(e)}")
        return jsonify({"error": "Failed to add specialization"}), 500

# In your app.py backend file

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

        # Handle date conversion safely
        if 'birthday' in data:
            try:
                # Parse the date string (handling both ISO and other formats)
                if isinstance(data['birthday'], str):
                    if 'T' in data['birthday']:  # ISO format
                        data['birthday'] = datetime.fromisoformat(data['birthday'].replace('Z', ''))
                    else:  # Simple date format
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

        # Return the updated user with proper serialization
        updated_user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
        if not updated_user:
            return jsonify({"error": "User not found"}), 404

        # Convert ObjectId and datetime objects to strings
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


# Helper function for pagination
def paginate_questions(request, questions):
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    start = (page - 1) * per_page
    end = start + per_page
    
    paginated_questions = questions[start:end]
    return paginated_questions

app.config["MONGO_URI"] = "mongodb://localhost:27017/iqtest"
mongo = PyMongo(app)
# Routes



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
        
        # Verify we have enough questions
        category_count = mongo.db.questions.count_documents({"category": test_type})
        if category_count < 16:
            # Attempt to initialize questions if needed
            Question.initialize_sample_questions()
            category_count = mongo.db.questions.count_documents({"category": test_type})
            if category_count < 16:
                return jsonify({
                    'success': False,
                    'message': f'Not enough questions available for category: {test_type}',
                    'available': category_count,
                    'required': 16
                }), 404
        
        # Get random 16 questions from the category
        pipeline = [
            {"$match": {"category": test_type}},
            {"$sample": {"size": 16}}
        ]
        
        questions = list(mongo.db.questions.aggregate(pipeline))
        
        # Convert ObjectId to string and standardize field names
        formatted_questions = []
        for q in questions:
            q['_id'] = str(q['_id'])
            # Standardize field names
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
    # Clear existing questions
    mongo.db.questions.delete_many({})
    # Initialize fresh questions
    success = Question.initialize_sample_questions(force=True)
    
    # Verify counts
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
        
        # Check if user is admin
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
            
        # Prepare question data
        question_data = {
            'question': data['question'],
            'options': data['options'],
            'correct_answer': data['correct_answer'],
            'difficulty': data['difficulty'],
            'category': data['category'],
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        
        # Optional fields
        if 'memorization_content' in data:
            question_data['memorization_content'] = data['memorization_content']
        if 'explanation' in data:
            question_data['explanation'] = data['explanation']
            
        # Insert question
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
        
        # Insert default specializations
        default_specializations = [
            {'name': 'Health Professional', 'type': 'professional'},
            {'name': 'Psychiatrist', 'type': 'professional'},
            {'name': 'Psychologist', 'type': 'professional'},
            {'name': 'Researcher', 'type': 'professional'},
            {'name': 'Therapist', 'type': 'professional'},
            {'name': 'Patient', 'type': 'patient'}
        ]
        mongo.db.specializations.insert_many(default_specializations)

# Initialize data when app starts
@app.before_request
def initialize_data():
    """Initialize application data"""
    try:
        # Initialize specializations
        init_specializations()
        
        # Initialize sample questions
        Question.initialize_sample_questions()
        
        # Create indexes
        mongo.db.users.create_index("email", unique=True)
        mongo.db.game_records.create_index([("user_id", 1)])
        mongo.db.game_records.create_index([("game_type", 1)])
        mongo.db.game_records.create_index([("timestamp", -1)])
        mongo.db.questions.create_index([("category", 1)])
        mongo.db.questions.create_index([("difficulty", 1)])
        mongo.db.questions.create_index([("created_at", -1)])
        
        logger.info("Application initialization completed successfully")
    except Exception as e:
        logger.error(f"Initialization error: {str(e)}")

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)  