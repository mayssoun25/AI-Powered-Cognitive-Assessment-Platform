import os
from dotenv import load_dotenv

load_dotenv()  

class Config:

    
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-key-for-testing-only')
    BCRYPT_LOG_ROUNDS = 12
    
    MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017/cognitive_platform')
    
class Config:

    MAIL_SERVER = 'smtp.gmail.com'
    MAIL_PORT = 587
    MAIL_USE_TLS = True
    MAIL_USE_SSL = False
    MAIL_USERNAME = 'maysounhamdouni@gmail.com'
    MAIL_PASSWORD = 'jtog zmjk rwuv rlos'  
    MAIL_DEFAULT_SENDER = 'maysounhamdouni@gmail.com'
    FRONTEND_URL = 'http://localhost:4200'  
    

    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'dev-jwt-secret-key')
    JWT_ACCESS_TOKEN_EXPIRES = int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 3600))  

class Config:
    MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017/iqtest')
    SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key-here')


class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key-here')
    MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017/admin_dashboard')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'jwt-secret-key-here')
    

    DEFAULT_ADMIN_EMAIL = os.getenv('DEFAULT_ADMIN_EMAIL', 'maysounhamdouni@gmail.com')
    DEFAULT_ADMIN_PASSWORD = os.getenv('DEFAULT_ADMIN_PASSWORD', 'admin123')
