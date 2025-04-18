import os
import re
import uuid
import logging
from datetime import datetime, timedelta
from dotenv import load_dotenv
from flask import Flask, request, jsonify, render_template
from flask_pymongo import PyMongo
from bson.objectid import ObjectId
from werkzeug.security import generate_password_hash, check_password_hash
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token,
    jwt_required, get_jwt_identity
)
from utils import send_reset_email

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)

# Configuration
app.config["MONGO_URI"] = os.getenv('MONGO_URI', 'mongodb://localhost:27017/projetpfe')
app.config["JWT_SECRET_KEY"] = os.getenv('JWT_SECRET_KEY', 'your-very-secure-secret-key')
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=1)

# Initialize extensions
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:4200"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    }
})
mongo = PyMongo(app)
jwt = JWTManager(app)

# Constants
SPECIALIZATIONS = [
    'Health Professional',
    'Psychiatrist',
    'Psychologist',
    'Researcher',
    'Therapist',
    'Patient'
]

GENDERS = ['male', 'female', 'other']

# Configure logging
logging.basicConfig(level=logging.INFO)
app.logger = logging.getLogger(__name__)

# Helper functions
def validate_login_request(data):
    """Validate the structure and types of login request data"""
    if not isinstance(data, dict):
        return False
    if 'email' not in data or 'password' not in data:
        return False
    if not isinstance(data['email'], str) or not isinstance(data['password'], str):
        return False
    if not data['email'].strip() or not data['password'].strip():
        return False
    return True

# Routes
@app.route('/projetpfe', methods=['GET'])
def get_projetpfe():
    return jsonify({
        'message': 'Welcome to ProjetPFE API',
        'endpoints': {
            'signup': '/api/signup',
            'login': '/api/login',
            'signup_options': '/api/signup/options',
            'protected': '/api/protected',
            'forgot_password': '/forgot-password',
            'reset_password': '/reset-password'
        }
    })

@app.route('/api/signup', methods=['POST'])
def signup():
    try:
        data = request.get_json()
        
        required_fields = ['firstName', 'lastName', 'email', 'password', 'phone', 'specialization', 'birthday', 'gender']
        missing_fields = [field for field in required_fields if field not in data or not data[field]]
        
        if missing_fields:
            return jsonify({
                'error': 'Missing required fields',
                'missing': missing_fields
            }), 400

        first_name = data['firstName'].strip()
        last_name = data['lastName'].strip()
        email = data['email'].strip().lower()
        password = data['password']
        phone = data['phone'].strip()
        specialization = data['specialization']
        birthday = data['birthday'].strip()
        gender = data['gender']

        if not re.match(r'^[^@]+@[^@]+\.[^@]+$', email):
            return jsonify({'error': 'Invalid email format'}), 400

        if mongo.db.users.find_one({'email': email}):
            return jsonify({'error': 'Email already registered'}), 409

        if specialization not in SPECIALIZATIONS:
            return jsonify({'error': 'Invalid specialization'}), 400
        if gender not in GENDERS:
            return jsonify({'error': 'Invalid gender selection'}), 400
        if not re.match(r'^\+?[\d\s-]{10,}$', phone):
            return jsonify({'error': 'Invalid phone number format'}), 400

        try:
            birthday_date = datetime.strptime(birthday, '%Y-%m-%d')
            if birthday_date > datetime.now():
                return jsonify({'error': 'Birthday cannot be in the future'}), 400
        except ValueError:
            return jsonify({'error': 'Invalid birthday format. Use YYYY-MM-DD'}), 400

        hashed_password = generate_password_hash(password)

        user = {
            'firstName': first_name,
            'lastName': last_name,
            'email': email,
            'password': hashed_password,
            'phone': phone,
            'specialization': specialization,
            'birthday': birthday_date,
            'gender': gender,
            'createdAt': datetime.utcnow(),
            'updatedAt': datetime.utcnow(),
            'accountStatus': 'active',
            'reset_token': None
        }

        result = mongo.db.users.insert_one(user)
        user['_id'] = str(result.inserted_id)
        
        response_data = {
            'message': 'User registered successfully',
            'user': {
                'firstName': user['firstName'],
                'lastName': user['lastName'],
                'email': user['email'],
                'specialization': user['specialization']
            }
        }
        
        return jsonify(response_data), 201

    except Exception as e:
        app.logger.error(f"Signup error: {str(e)}")
        return jsonify({
            'error': 'An unexpected error occurred',
            'details': str(e) if app.debug else None
        }), 500

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({"error": "No data provided"}), 400
            
        if not validate_login_request(data):
            return jsonify({
                "error": "Invalid request format",
                "details": "Requires email and password strings"
            }), 400

        email = data['email'].strip().lower()
        password = data['password']

        if not mongo.db:
            app.logger.error("Database connection failed")
            return jsonify({"error": "Database connection failed"}), 500

        user = mongo.db.users.find_one({"email": email})
        if not user:
            return jsonify({"error": "Invalid email or password"}), 401

        if not isinstance(user.get('password'), str):
            app.logger.error(f"Invalid password hash for user {email}")
            return jsonify({"error": "Invalid user data"}), 500

        if not check_password_hash(user['password'], password):
            return jsonify({"error": "Invalid email or password"}), 401

        try:
            access_token = create_access_token(identity=str(user['_id']))
        except Exception as token_error:
            app.logger.error(f"Token creation failed: {str(token_error)}")
            return jsonify({
                "error": "Token creation failed",
                "details": str(token_error) if app.debug else None
            }), 500

        user_data = {
            "id": str(user['_id']),
            "firstName": user.get('firstName'),
            "lastName": user.get('lastName'),
            "email": user.get('email'),
            "specialization": user.get('specialization')
        }

        app.logger.info(f"User {email} logged in successfully")
        return jsonify({
            "message": "Login successful",
            "access_token": access_token,
            "user": user_data
        }), 200

    except Exception as e:
        app.logger.error(f"Login error: {str(e)}")
        return jsonify({"error": str(e)}), 500
    
@app.route('/api/protected', methods=['GET'])
@jwt_required()
def protected():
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
        app.logger.error(f"Protected endpoint error: {str(e)}")
        return jsonify({"error": "Server error"}), 500

@app.route('/api/signup/options', methods=['GET'])
def get_signup_options():
    return jsonify({
        'specializations': SPECIALIZATIONS,
        'genders': GENDERS
    }), 200

@app.route('/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json()
    email = data.get('email')
    user = mongo.db.users.find_one({"email": email})

    if not user:
        return jsonify({"message": "Email not found"}), 404

    token = str(uuid.uuid4())
    mongo.db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"reset_token": token}}
    )

    send_reset_email(email, token)
    return jsonify({"message": "Password reset link has been sent to your email"}), 200

@app.route('/reset-password', methods=['GET', 'POST'])
def reset_password():
    token = request.args.get('token')
    user = mongo.db.users.find_one({"reset_token": token})

    if not user:
        return "Invalid or expired reset link", 400

    if request.method == 'POST':
        new_password = request.form['password']
        hashed_password = generate_password_hash(new_password)

        mongo.db.users.update_one(
            {"_id": user["_id"]},
            {
                "$set": {"password": hashed_password},
                "$unset": {"reset_token": ""}
            }
        )
        return "Password has been reset successfully"

    return render_template('reset_password.html')

if __name__ == '__main__':
    with app.app_context():
        mongo.db.users.create_index("email", unique=True)
        app.logger.info("Database indexes created")
    
    app.run(host='0.0.0.0', port=5000, debug=True)