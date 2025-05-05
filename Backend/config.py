import os
from dotenv import load_dotenv

load_dotenv()  # Load environment variables from .env file

class Config:
    # Security Warning: Never hardcode credentials in your source code!
    # Always use environment variables for sensitive information
    
    # Application Configuration
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-key-for-testing-only')
    BCRYPT_LOG_ROUNDS = 12
    
    # Database Configuration
    MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017/cognitive_platform')
    
class Config:
    # Email configuration
    MAIL_SERVER = 'smtp.gmail.com'
    MAIL_PORT = 587
    MAIL_USE_TLS = True
    MAIL_USE_SSL = False
    MAIL_USERNAME = 'maysounhamdouni@gmail.com'
    MAIL_PASSWORD = 'jtog zmjk rwuv rlos'  # Use App Password if 2FA is enabled
    MAIL_DEFAULT_SENDER = 'maysounhamdouni@gmail.com'
    FRONTEND_URL = 'http://localhost:4200'  # Your frontend URL
    
    # JWT Configuration
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'dev-jwt-secret-key')
    JWT_ACCESS_TOKEN_EXPIRES = int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 3600))  # 1 hour

class Config:
    MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017/iqtest')
    SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key-here')
