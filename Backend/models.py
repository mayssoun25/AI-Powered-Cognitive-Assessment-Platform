import uuid

def create_user(email, hashed_password):
    return {
        "email": email,
        "password": hashed_password,
        "reset_token": None
    }

def generate_reset_token():
    return str(uuid.uuid4())