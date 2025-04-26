from datetime import datetime
from pymongo import MongoClient
from config import Config

class GameRecord:
    def __init__(self, db):
        self.games = db.game_records  # Use the passed database instance
    
    def record_game_play(self, user_id, game_data):
        """Record a game play session"""
        record = {
            'user_id': user_id,
            'game_type': game_data['game_type'],
            'score': game_data['score'],
            'timestamp': datetime.utcnow(),
            'metrics': {
                'duration': game_data.get('duration', 0),
                'difficulty': game_data.get('difficulty', 'medium'),
                'category': game_data.get('category', 'general')
            }
        }
        return self.games.insert_one(record).inserted_id