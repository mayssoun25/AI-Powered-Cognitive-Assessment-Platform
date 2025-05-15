from flask import Blueprint, request, jsonify
from models import Admin
from config import Config
import jwt
from datetime import datetime, timedelta

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    
    admin = Admin.authenticate(email, password)
    if not admin:
        return jsonify({'error': 'Invalid credentials'}), 401
    
    token = Admin.generate_token(admin['_id'])
    return jsonify({
        'token': token,
        'admin': {
            'id': str(admin['_id']),
            'name': admin['name'],
            'email': admin['email'],
            'dob': admin['dob'],
            'mobile': admin['mobile'],
            'address': admin['address']
        }
    })

@auth_bp.route('/logout', methods=['POST'])
def logout():

    return jsonify({'message': 'Logged out successfully'})