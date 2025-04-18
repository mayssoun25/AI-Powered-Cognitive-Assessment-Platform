# config.py
import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'secret-key'
    MAIL_SERVER = 'smtp.gmail.com'
    MAIL_PORT = 465
    MAIL_USERNAME = 'maysounhamdouni@gmail.com'
    MAIL_PASSWORD = 'jtog zmjk rwuv rlos'
    MAIL_USE_SSL = True