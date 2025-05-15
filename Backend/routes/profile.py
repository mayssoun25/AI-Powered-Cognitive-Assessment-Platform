from flask import Blueprint, request, jsonify
from models import Admin
from functools import wraps
import jwt
from config import Config

profile_bp = Blueprint('profile', __name__)

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'error': 'Token is missing'}), 401
        
        try:
            token = token.split(' ')[1]  # Bearer <token>
            data = jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=['HS256'])
            current_admin = Admin.get_by_id(data['admin_id'])
            if not current_admin:
                return jsonify({'error': 'Admin not found'}), 404
        except Exception as e:
            return jsonify({'error': 'Token is invalid'}), 401
        
        return f(current_admin, *args, **kwargs)
    return decorated

@profile_bp.route('/profile', methods=['GET'])
@token_required
def get_profile(current_admin):
    return jsonify({
        'name': current_admin['name'],
        'email': current_admin['email'],
        'dob': current_admin['dob'],
        'mobile': current_admin['mobile'],
        'address': current_admin['address']
    })

@profile_bp.route('/profile', methods=['PUT'])
@token_required
def update_profile(current_admin):
    data = request.get_json()
    Admin.update_profile(current_admin['_id'], data)
    return jsonify({'message': 'Profile updated successfully'})

@profile_bp.route('/change-password', methods=['POST'])
@token_required
def change_password(current_admin):
    data = request.get_json()
    old_password = data.get('old_password')
    new_password = data.get('new_password')
    
    if not old_password or not new_password:
        return jsonify({'error': 'Old and new password are required'}), 400
    
    if Admin.change_password(current_admin['_id'], old_password, new_password):
        return jsonify({'message': 'Password changed successfully'})
    else:
        return jsonify({'error': 'Old password is incorrect'}), 400