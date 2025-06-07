from functools import wraps
from http.client import InvalidURL
from mailbox import Message
import os
from pydoc import pager
import re
import secrets
import logging
from datetime import datetime, time, timedelta
import traceback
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
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
import requests
from typing import List, Dict
from apscheduler.schedulers.background import BackgroundScheduler

load_dotenv()
app = Flask(__name__)

app.config.from_object(Config)
app.config["MONGO_URI"] = "mongodb://localhost:27017/iqtest" 
app.config["JWT_SECRET_KEY"] = "your-very-secure-secret-key" 
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=24)
app.config['DEEPSEEK_API_URL'] = os.getenv('DEEPSEEK_API_URL', 'https://api.deepseek.com/v1/chat/completions')
app.config['DEEPSEEK_API_KEY'] = os.getenv('DEEPSEEK_API_KEY', 'sk-9d9c06befd294254aedceb365a227dda')
mongo = PyMongo(app) 
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:4200"],  
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Authorization", "Content-Type"],
        "supports_credentials": True,
        "max_age": 86400
    }

})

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

DEEPSEEK_API_URL = "https://api.deepseek.com"  
DEEPSEEK_API_KEY = os.getenv('DEEPSEEK_API_KEY')


@app.route('/api/recommendations', methods=['GET'])
@jwt_required()
def get_recommendations():
    """Get personalized exercise recommendations based on user history"""
    try:
        current_user_id = get_jwt_identity()
        game_history = list(mongo.db.game_records.find(
            {"user_id": ObjectId(current_user_id)},
            sort=[("timestamp", -1)] 
        ))
        user_stats = mongo.db.user_stats.find_one({"user_id": ObjectId(current_user_id)})
        if not game_history:
            return jsonify({
                "success": True,
                "recommendations": get_default_recommendations(),
                "message": "No game history found"
            })
        performance_metrics = calculate_performance_metrics(game_history)     
        recommendations = generate_recommendations(performance_metrics, user_stats)
        return jsonify({
            "success": True,
            "recommendations": recommendations,
            "message": "Personalized recommendations generated"
        })
    except Exception as e:
        logging.error(f"Error generating recommendations: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e),
            "recommendations": get_default_recommendations()
        }), 500

def calculate_performance_metrics(game_history):
    """Calculate detailed performance metrics from game history"""
    metrics = {
        'categories': {},
        'game_types': {},
        'trends': {}
    }
    for game in game_history:
        category = game['game_category']
        game_type = game['game_type']
        if category not in metrics['categories']:
            metrics['categories'][category] = {
                'total_score': 0,
                'count': 0,
                'last_played': None
            }
        metrics['categories'][category]['total_score'] += game['score']
        metrics['categories'][category]['count'] += 1
        metrics['categories'][category]['last_played'] = game['timestamp']
        if game_type not in metrics['game_types']:
            metrics['game_types'][game_type] = {
                'scores': [],
                'times': []
            }
        metrics['game_types'][game_type]['scores'].append(game['score'])
        if 'time_spent' in game:
            metrics['game_types'][game_type]['times'].append(game['time_spent'])
    for category, data in metrics['categories'].items():
        data['average_score'] = data['total_score'] / data['count']
    for game_type, data in metrics['game_types'].items():
        data['average_score'] = sum(data['scores']) / len(data['scores'])
        if data['times']:
            data['average_time'] = sum(data['times']) / len(data['times'])
    return metrics

def prepare_recommendation_data(user_stats: Dict, game_history: List[Dict]) -> Dict:
    """Prepare user data for recommendation analysis"""
    performance_by_category = {}
    for cat in GameCategory:
        cat_stats = user_stats.get('stats', {}).get(cat.value, {})
        games_played = cat_stats.get('games_played', 0)
        total_score = cat_stats.get('total_score', 0)
        performance_by_category[cat.value] = {
            "games_played": games_played,
            "average_score": round(total_score / games_played, 2) if games_played > 0 else 0,
            "last_played": cat_stats.get('last_played', None)
        }
    recent_performance = []
    for game in game_history[:5]: 
        recent_performance.append({
            "game_type": game['game_type'],
            "score": game['score'],
            "level": game['level'],
            "timestamp": game['timestamp']
        })
    return {
        "user_id": str(user_stats['user_id']),
        "performance_by_category": performance_by_category,
        "best_scores": user_stats.get('best_scores', {}),
        "recent_performance": recent_performance,
        "total_games_played": user_stats.get('games_played', 0)
    }

def generate_ai_recommendations(user_data: Dict) -> List[Dict]:
    """Generate recommendations using DeepSeek API"""
    try:
        prompt = f"""
        Analyze this user's cognitive training data and provide personalized recommendations:
        User Performance Summary:
        - Total games played: {user_data['total_games_played']}
        - Recent games: {len(user_data['recent_performance'])} in last session
        Performance by Category:
        {json.dumps(user_data['performance_by_category'], indent=2)}
        Best Scores:
        {json.dumps(user_data['best_scores'], indent=2)}
        Please recommend:
        1. Which cognitive categories to focus on (memory, attention, etc.)
        2. Specific game types that would be most beneficial
        3. Suggested difficulty levels based on current performance
        4. Any areas that need improvement
        5.and don't forget to use emoji to make it more friendly
        Return your response in JSON format with:
        - recommended_categories (list)
        - recommended_games (list of objects with game_type and reason)
        - suggested_difficulty_levels (object by category)
        - improvement_areas (list)
        """
        headers = {
            "Authorization": f"Bearer sk-9d9c06befd294254aedceb365a227dda",
            "Content-Type": "application/json"
        }
        payload = {
            "model": "deepseek-chat",  
            "messages": [
                {"role": "system", "content": "You are a helpful cognitive training assistant."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.7,
            "max_tokens": 1000
        }
        response = requests.post(DEEPSEEK_API_URL, headers=headers, json=payload)
        response.raise_for_status()
        ai_response = response.json()
        recommendations = json.loads(ai_response['choices'][0]['message']['content'])
        return recommendations
    except Exception as e:
        logging.error(f"AI recommendation error: {str(e)}")
        return get_default_recommendations()

def generate_recommendations(metrics, user_stats=None):
    """Generate recommendations based on performance metrics"""
    recommendations = {
        'recommended_categories': [],
        'recommended_games': [],
        'suggested_difficulty': {},
        'improvement_areas': []
    }
    if metrics['categories']:
        sorted_categories = sorted(
            metrics['categories'].items(),
            key=lambda x: x[1]['average_score']
        )
        recommendations['recommended_categories'] = [cat[0] for cat in sorted_categories[:2]]
    category_to_games = {
        "memory": ["flip_card", "picture_flash"],
        "attention": ["eagle_eye", "color_match"],
        "problem_solving": ["word_bubbles", "pet_detective"],
        "speed": ["speed_match", "lost_in_migration"]
    }
    for category in recommendations['recommended_categories']:
        if category in category_to_games:
            recommendations['recommended_games'].append({
                'game_type': category_to_games[category][0],
                'reason': f"Improve your {category.replace('_', ' ')} skills"
            })
    for category, data in metrics['categories'].items():
        avg_score = data['average_score']
        if avg_score < 50:
            recommendations['suggested_difficulty'][category] = 'easy'
        elif avg_score < 80:
            recommendations['suggested_difficulty'][category] = 'medium'
        else:
            recommendations['suggested_difficulty'][category] = 'hard'   
    return recommendations

def get_default_recommendations() -> Dict:
    """Fallback recommendations when personalized ones can't be generated"""
    return {
        "recommended_categories": ["memory", "attention"],
        "recommended_games": [
            {"game_type": "flip_card", "reason": "Good for basic memory training"},
            {"game_type": "eagle_eye", "reason": "Improves visual attention"}
        ],
        "suggested_difficulty_levels": {
            "memory": "medium",
            "attention": "easy"
        },
        "improvement_areas": ["problem_solving", "speed"]
    }

@app.route('/api/recommendations/feedback', methods=['POST'])
@jwt_required()
def log_recommendation_feedback():
    """Log which recommendations the user followed"""
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        if not data or 'selected_recommendations' not in data:
            return jsonify({"error": "Missing selected recommendations"}), 400 
        feedback = {
            "user_id": ObjectId(current_user_id),
            "timestamp": datetime.utcnow(),
            "recommendations_shown": data.get('recommendations_shown', []),
            "selected_recommendations": data['selected_recommendations'],
            "feedback_rating": data.get('feedback_rating'),
            "comments": data.get('comments')
        }
        mongo.db.recommendation_feedback.insert_one(feedback)
        return jsonify({
            "success": True,
            "message": "Recommendation feedback logged"
        }) 
    except Exception as e:
        logging.error(f"Error logging recommendation feedback: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

def init_scheduler():
    """Initialize the background scheduler for recommendations"""
    scheduler = BackgroundScheduler()
    scheduler.add_job(
        func=send_scheduled_recommendations,
        trigger='cron',
        hour=18, 
        minute=0
    )
    scheduler.start()

def send_scheduled_recommendations():
    """Send recommendations to inactive users"""
    try:
        three_days_ago = datetime.utcnow() - timedelta(days=3)   
        inactive_users = mongo.db.user_stats.find({
            "last_played": {"$lt": three_days_ago}
        })
        for user in inactive_users:
            user_id = user['user_id']
            user_data = mongo.db.users.find_one({"_id": ObjectId(user_id)})
            if not user_data or not user_data.get('email'):
                continue 
            recommendations = generate_ai_recommendations(user)
            subject = "We miss you! Here are some game recommendations"
            body = f"""
            Hi {user_data.get('firstName', 'there')},
            We noticed you haven't played in a while. Here are some personalized recommendations:
            Recommended Games:
            {', '.join([g['game_type'] for g in recommendations.get('recommended_games', [])])}
            Suggested Focus Areas:
            {', '.join(recommendations.get('recommended_categories', []))}
            Login now to keep improving your cognitive skills!
            """
            send_email(user_data['email'], subject, body)
    except Exception as e:
        logging.error(f"Error sending scheduled recommendations: {str(e)}")

init_scheduler()

@app.route('/api/users/generate-report', methods=['GET'])
@jwt_required()
def generate_user_report():
    """Generate a comprehensive AI report for the user"""
    try:
        current_user_id = get_jwt_identity()
        try:
            user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
            if not user:
                return jsonify({"error": "User not found"}), 404
        except Exception as e:
            logging.error(f"User lookup error: {str(e)}")
            return jsonify({"error": "User lookup failed"}), 500
        report_data = {
            "user_profile": {
                "age": "N/A",
                "gender": "N/A",
                "specialization": "N/A",
                "joined": "N/A"
            },
            "performance": {
                "total_games": 0,
                "categories": {},
                "average_score": 0,
                "improvement": {}
            },
            "tests": {
                "average_iq": 0,
                "recent_tests": []
            },
            "strengths_weaknesses": {
                "strengths": [],
                "weaknesses": []
            }
        }
        try:
            if user.get('birthday'):
                report_data["user_profile"]["age"] = calculate_age(user['birthday'])
            report_data["user_profile"].update({
                "gender": user.get('gender', 'N/A'),
                "specialization": user.get('specialization', 'N/A'),
                "joined": user.get('created_at').strftime("%Y-%m-%d") if user.get('created_at') else "N/A"
            })
        except Exception as e:
            logging.error(f"Profile processing error: {str(e)}")
        try:
            thirty_days_ago = datetime.utcnow() - timedelta(days=30)
            game_history = list(mongo.db.game_records.find(
                {"user_id": ObjectId(current_user_id), "timestamp": {"$gte": thirty_days_ago}},
                sort=[("timestamp", -1)]
            ))
            if game_history:
                report_data["performance"] = {
                    "total_games": len(game_history),
                    "categories": calculate_category_stats(game_history),
                    "average_score": calculate_average_score(game_history),
                    "improvement": calculate_performance_trends(game_history)
                }
        except Exception as e:
            logging.error(f"Game data processing error: {str(e)}")
        try:
            test_results = list(mongo.db.test_results.find(
                {"user_id": ObjectId(current_user_id)},
                sort=[("timestamp", -1)]
            ))
            if test_results:
                report_data["tests"] = {
                    "average_iq": calculate_average_test_score(test_results),
                    "recent_tests": [{
                        "date": t['timestamp'].strftime("%Y-%m-%d"),
                        "type": t['test_type'],
                        "score": t['score']
                    } for t in test_results[:3]]
                }
        except Exception as e:
            logging.error(f"Test data processing error: {str(e)}")
        try:
            report_data["strengths_weaknesses"] = identify_strengths_weaknesses(
                game_history if 'game_history' in locals() else [],
                test_results if 'test_results' in locals() else []
            )
        except Exception as e:
            logging.error(f"Strengths/weaknesses analysis error: {str(e)}")
        try:
            report_content = {
                "sections": {
                    "header": {
                        "title": "Cognitive Performance Report",
                        "subtitle": "Personalized Analysis",
                        "generated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
                    },
                    "user_profile": report_data["user_profile"],
                    "performance": report_data["performance"],
                    "test_results": report_data["tests"],
                    "strengths_weaknesses": report_data["strengths_weaknesses"],
                    "action_plan": generate_action_plan(report_data["performance"], report_data["tests"]),
                    "disclaimer": "Local analysis - Enable AI for enhanced insights"
                }
            }
            report_source = "fallback"
            if app.config.get('DEEPSEEK_API_KEY') and app.config.get('DEEPSEEK_API_URL'):
                try:
                    ai_content = generate_ai_report(report_data)
                    report_content["sections"]["ai_analysis"] = ai_content
                    report_source = "ai"
                except Exception as ai_error:
                    logging.warning(f"AI generation failed: {str(ai_error)}")
                    report_content.update(generate_fallback_report(report_data))
            else:
                report_content.update(generate_fallback_report(report_data))
            try:
                report_record = {
                    "user_id": ObjectId(current_user_id),
                    "report_date": datetime.utcnow(),
                    "content": report_content,
                    "source": report_source,
                    "version": "2.2"
                }
                mongo.db.user_reports.insert_one(report_record)
            except Exception as db_error:
                logging.error(f"Database save error: {str(db_error)}")
            return jsonify({
                "success": True,
                "report": {
                    "content": report_content,
                    "type": report_source,
                    "formatted": True
                },
                "metrics": report_data
            })
        except Exception as e:
            logging.error(f"Report assembly error: {str(e)}")
            return jsonify({
                "success": False,
                "error": "Report generation failed",
                "details": str(e)
            }), 500

    except Exception as e:
        logging.error(f"Unexpected error: {str(e)}")
        return jsonify({
            "success": False,
            "error": "Internal server error",
            "details": str(e)
        }), 500

def calculate_average_score(game_history):
    """Calculate average score from game history"""
    if not game_history:
        return 0
    return sum(game['score'] for game in game_history) / len(game_history)

def generate_action_plan(performance_data, test_data):
    """Generate recommended action items"""
    actions = []
    if performance_data.get('average_score', 0) < 70:
        actions.append("Spend 15 minutes daily on weak areas")
    if performance_data.get('total_games', 0) < 10:
        actions.append("Complete 3-5 training sessions weekly")
    if test_data.get('average_iq', 0) < 100:
        actions.append("Focus on memory and problem-solving exercises")
    actions.extend([
        "Track and note improvements weekly",
        "Combine different exercise types"
    ])
    return {"recommendations": actions}

def calculate_age(birthdate):
    """Calculate age from birthdate"""
    if not birthdate:
        return "N/A"
    today = datetime.utcnow()
    return today.year - birthdate.year - ((today.month, today.day) < (birthdate.month, birthdate.day))

def calculate_category_stats(game_history):
    """Calculate performance statistics by game category"""
    categories = {}
    for game in game_history:
        category = game.get('game_category', 'unknown')
        if category not in categories:
            categories[category] = {
                'games_played': 0,
                'total_score': 0,
                'best_score': 0,
                'average_time': 0,
                'times': []
            }
        categories[category]['games_played'] += 1
        categories[category]['total_score'] += game.get('score', 0)
        if game.get('score', 0) > categories[category]['best_score']:
            categories[category]['best_score'] = game.get('score', 0)
        if 'time_spent' in game:
            categories[category]['times'].append(game['time_spent'])
    for category, stats in categories.items():
        stats['average_score'] = stats['total_score'] / stats['games_played'] if stats['games_played'] > 0 else 0
        if stats['times']:
            stats['average_time'] = sum(stats['times']) / len(stats['times'])
    return categories

def calculate_performance_trends(game_history):
    """Calculate performance trends over time"""
    if not game_history:
        return {}  
    weekly_data = {}
    for game in game_history:
        week = game['timestamp'].isocalendar()[1]
        if week not in weekly_data:
            weekly_data[week] = {
                'games_played': 0,
                'total_score': 0,
                'categories': set()
            }
        weekly_data[week]['games_played'] += 1
        weekly_data[week]['total_score'] += game.get('score', 0)
        weekly_data[week]['categories'].add(game.get('game_category', 'unknown'))
    trends = []
    for week, data in weekly_data.items():
        trends.append({
            'week': week,
            'average_score': data['total_score'] / data['games_played'] if data['games_played'] > 0 else 0,
            'games_played': data['games_played'],
            'categories_played': len(data['categories'])
        })
    return sorted(trends, key=lambda x: x['week'])

def calculate_average_test_score(test_results):
    """Calculate average test score"""
    if not test_results:
        return 0
    return sum(test.get('score', 0) for test in test_results) / len(test_results)

def identify_strengths_weaknesses(game_history, test_results):
    """Identify user strengths and weaknesses"""
    strengths = []
    weaknesses = []
    if game_history:
        category_stats = calculate_category_stats(game_history)
        if category_stats:
            best_category = max(category_stats.items(), key=lambda x: x[1]['average_score'])
            worst_category = min(category_stats.items(), key=lambda x: x[1]['average_score'])
            strengths.append({
                'category': best_category[0],
                'average_score': best_category[1]['average_score'],
                'games_played': best_category[1]['games_played']
            })
            weaknesses.append({
                'category': worst_category[0],
                'average_score': worst_category[1]['average_score'],
                'games_played': worst_category[1]['games_played']
            })
    if test_results:
        avg_test_score = calculate_average_test_score(test_results)
        if avg_test_score > 100: 
            strengths.append({
                'type': 'cognitive_tests',
                'average_score': avg_test_score,
                'count': len(test_results)
            })
        else:
            weaknesses.append({
                'type': 'cognitive_tests',
                'average_score': avg_test_score,
                'count': len(test_results)
            })
    return {
        'strengths': strengths,
        'weaknesses': weaknesses
    }

def generate_ai_report(report_data):
    """Generate report using DeepSeek API"""
    try:
        if not app.config.get('DEEPSEEK_API_KEY') or not app.config.get('DEEPSEEK_API_URL'):
            raise ValueError("DeepSeek API configuration missing")
        headers = {
            "Authorization": f"Bearer {app.config['DEEPSEEK_API_KEY']}",
            "Content-Type": "application/json",
            "Accept": "application/json"
        }
        payload = {
            "model": "deepseek-chat",
            "messages": [
                {
                    "role": "system",
                    "content": "You are a cognitive performance analyst. Generate detailed, professional reports."
                },
                {
                    "role": "user",
                    "content": build_ai_prompt(report_data)
                }
            ],
            "temperature": 0.7,
            "max_tokens": 2000
        }

        response = requests.post(
            app.config['DEEPSEEK_API_URL'],
            headers=headers,
            json=payload,
            timeout=15
        )
        response.raise_for_status()
        data = response.json()
        
        if not data.get('choices'):
            raise ValueError("API response missing 'choices' field")
            
        return data['choices'][0]['message']['content']
        
    except Exception as e:
        logging.error(f"AI report generation failed: {str(e)}")
        raise

def build_ai_prompt(report_data):
    """Construct the AI prompt with proper formatting"""
    prompt = f"""
    Generate a comprehensive cognitive performance report with these sections:
    1. **User Profile**
    - Age: {report_data['user_profile'].get('age', 'N/A')}
    - Gender: {report_data['user_profile'].get('gender', 'N/A')}
    - Background: {report_data['user_profile'].get('specialization', 'N/A')}
    2. **Performance Analysis**
    - Games Played: {report_data['performance'].get('total_games', 0)}
    - Average Score: {report_data['performance'].get('average_score', 0):.1f}
    3. **Test Results**
    - Average IQ Score: {report_data['tests'].get('average_iq', 0):.1f}
    - Recent Tests: {', '.join(t['type'] for t in report_data['tests'].get('recent_tests', []))}
    4. **Key Strengths**
    {format_strengths(report_data['strengths_weaknesses'].get('strengths', []))}
    5. **Improvement Areas** 
    {format_weaknesses(report_data['strengths_weaknesses'].get('weaknesses', []))}
    6. **Personalized Recommendations**
    Provide specific exercises and study tips based on the user's profile and performance.
    Use markdown formatting with appropriate headings and bullet points.
    Include relevant emojis where appropriate (🧠 for memory, 👀 for attention, etc.).
    """
    return prompt

def format_strengths(strengths):
    """Format strengths for AI prompt"""
    if not strengths:
        return "No significant strengths identified"
    return "\n".join(
        f"- **{s.get('category', s.get('type', 'Area'))}**: "
        f"Average score of {s.get('average_score', 0):.1f} "
        f"({s.get('games_played', s.get('count', 0))} sessions)"
        for s in strengths
    )

def format_weaknesses(weaknesses):
    """Format weaknesses for AI prompt"""
    if not weaknesses:
        return "No significant weaknesses identified"
    return "\n".join(
        f"- **{w.get('category', w.get('type', 'Area'))}**: "
        f"Average score of {w.get('average_score', 0):.1f} "
        f"({w.get('games_played', w.get('count', 0))} sessions)"
        for w in weaknesses
    )

def generate_fallback_report(report_data):
    """Generate professional local report when AI fails"""
    return {
        "type": "fallback",
        "sections": {
            "analysis": {
                "summary": "This is a locally generated report. For more detailed insights, enable AI analysis.",
                "performance_highlights": {
                    "best_category": max(
                        report_data['performance'].get('categories', {}).items(),
                        key=lambda x: x[1]['average_score'],
                        default=("N/A", {})
                    )[0],
                    "needs_improvement": min(
                        report_data['performance'].get('categories', {}).items(),
                        key=lambda x: x[1]['average_score'],
                        default=("N/A", {})
                    )[0]
                }
            }
        }
    }

@app.route('/api/users/reports/history', methods=['GET'])
@jwt_required()
def get_report_history():
    """Get user's past reports"""
    try:
        current_user_id = get_jwt_identity()
        reports = list(mongo.db.user_reports.find(
            {"user_id": ObjectId(current_user_id)},
            sort=[("report_date", -1)],
            limit=10
        ))
        formatted_reports = []
        for report in reports:
            formatted_reports.append({
                "id": str(report['_id']),
                "report_date": report['report_date'].isoformat(),
                "report_type": report['report_type'],
                "version": report.get('version', '1.0'),
                "summary": report['ai_summary'][:500] + "..." if len(report['ai_summary']) > 500 else report['ai_summary']
            })
        return jsonify({
            "success": True,
            "reports": formatted_reports
        })
    except Exception as e:
        logging.error(f"Error getting report history: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/users/reports/<report_id>', methods=['GET'])
@jwt_required()
def get_specific_report(report_id):
    """Get a specific report by ID"""
    try:
        current_user_id = get_jwt_identity()
        report = mongo.db.user_reports.find_one({
            "_id": ObjectId(report_id),
            "user_id": ObjectId(current_user_id)
        })
        if not report:
            return jsonify({"error": "Report not found"}), 404 
        report['_id'] = str(report['_id'])
        report['user_id'] = str(report['user_id'])
        if 'report_date' in report and isinstance(report['report_date'], datetime):
            report['report_date'] = report['report_date'].isoformat()
        return jsonify({
            "success": True,
            "report": report
        })
    except Exception as e:
        logging.error(f"Error getting report: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/health/reports/detail/<report_id>', methods=['GET'])
@jwt_required()
def get_health_pro_report_detail(report_id):
    """Get full report from health_pro_reports collection"""
    try:
        current_user = mongo.db.users.find_one(
            {"_id": ObjectId(get_jwt_identity())}
        )
        if not current_user or current_user.get('role') != 'Health Professional':
            return jsonify({"error": "Professional access required"}), 403

        report = mongo.db.health_pro_reports.find_one(
            {"_id": ObjectId(report_id)}
        )
        if not report:
            return jsonify({"error": "Report not found"}), 404
        report['_id'] = str(report['_id'])
        report['patient_id'] = str(report['patient_id'])
        report['hp_id'] = str(report['hp_id'])
        report['created_at'] = report['created_at'].isoformat()
        report['last_updated'] = report['last_updated'].isoformat()
        return jsonify({
            "success": True,
            "report": report
        })
    except Exception as e:
        logging.error(f"Detailed report access failed: {str(e)}")
        return jsonify({
            "success": False,
            "error": "Failed to retrieve report details"
        }), 500
   
@app.route('/api/health/reports/list/<patient_id>', methods=['GET'])
@jwt_required()
def get_health_pro_reports(patient_id):
    """Get reports from health_pro_reports collection"""
    try:
        current_user = mongo.db.users.find_one(
            {"_id": ObjectId(get_jwt_identity())}
        )
        if not current_user or current_user.get('specialization') not in ['Health Professional', 'Psychiatrist']:
            return jsonify({"error": "Unauthorized access"}), 403
        patient = mongo.db.users.find_one({"_id": ObjectId(patient_id)})
        if not patient:
            return jsonify({"error": "Patient not found"}), 404
        reports = list(mongo.db.health_pro_reports.find(
            {"patient_id": ObjectId(patient_id)},
            sort=[("created_at", -1)]
        ).limit(50)) 
        if not reports:
            return jsonify({
                "success": True,
                "count": 0,
                "message": "No reports found for this patient",
                "reports": []
            })
        formatted = []
        for r in reports:
            try:
                formatted.append({
                    "_id": str(r['_id']),
                    "patient_id": str(r['patient_id']),
                    "hp_id": str(r['hp_id']),
                    "created_at": r['created_at'].isoformat(),
                    "last_updated": r['last_updated'].isoformat(),
                    "report_data": r.get('report_data', {}),
                    "metadata": r.get('metadata', {
                        "source": "unknown",
                        "version": "1.0",
                        "status": "unknown"
                    }),
                    "hp_notes": r.get('hp_notes', '')
                })
            except Exception as e:
                logging.error(f"Error formatting report {r['_id']}: {str(e)}")
                continue
        return jsonify({
            "success": True,
            "count": len(formatted),
            "reports": formatted
        })
    except Exception as e:
        logging.error(f"Failed to fetch health pro reports: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "error": "Report retrieval failed",
            "details": str(e)
        }), 500
    
@app.route('/api/patients/reports', methods=['GET'])
@jwt_required()
def get_patient_reports():
    """Get all reports for the current patient (read-only)"""
    try:
        current_user_id = get_jwt_identity()
        current_user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        if not current_user or current_user.get('specialization') != 'Patient':
            return jsonify({"error": "Unauthorized - Patient access only"}), 403
        reports = list(mongo.db.user_reports.find(
            {"user_id": ObjectId(current_user_id)},
            sort=[("report_date", -1)]
        ))
        formatted_reports = []
        for report in reports:
            formatted_reports.append({
                "id": str(report['_id']),
                "report_date": report['report_date'].isoformat(),
                "summary": report.get('content', {}).get('sections', {}).get('ai_analysis', 'No analysis available'),
                "type": report.get('source', 'fallback')
            })
        return jsonify({
            "success": True,
            "reports": formatted_reports
        })
    except Exception as e:
        logging.error(f"Error getting patient reports: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/health/reports/<patient_id>', methods=['GET'])
@jwt_required()
def get_patient_reports_for_health_pro(patient_id):
    try:
        current_user_id = get_jwt_identity()
        print(f"Current user ID from JWT: {current_user_id}")  # Debug logging
        
        current_user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        if not current_user:
            print("User not found in database")  # Debug logging
            return jsonify({"error": "User not found"}), 404
            
        print(f"User role: {current_user.get('role')}")  # Debug logging
        print(f"User specialization: {current_user.get('specialization')}")  # Debug logging
        
        allowed_roles = ['Health Professional', 'Psychiatrist', 'Psychologist', 'Therapist']
        if current_user.get('specialization') not in allowed_roles:
            print(f"User specialization {current_user.get('specialization')} not in allowed roles")  # Debug logging
            return jsonify({"error": "Unauthorized - Health professional access only"}), 403
        patient = mongo.db.users.find_one({"_id": ObjectId(patient_id)})
        if not patient:
            return jsonify({"error": "Patient not found"}), 404
        reports = list(mongo.db.user_reports.find(
            {"user_id": ObjectId(patient_id)},
            sort=[("report_date", -1)]
        )) 
        formatted_reports = []
        for report in reports:
            formatted_reports.append({
                "id": str(report['_id']),
                "report_date": report['report_date'].isoformat(),
                "summary": report.get('content', {}).get('summary', 'No summary available'),
                "type": report.get('source', 'unknown')
            })
        return jsonify({
            "success": True,
            "reports": formatted_reports
        })
    except Exception as e:
        logging.exception("Error in get_patient_reports_for_health_pro")
        return jsonify({
            "success": False,
            "error": "Internal server error"
        }), 500
    
@app.route('/api/health/reports/generate/<patient_id>', methods=['POST'])
@jwt_required()
def generate_patient_report_for_health_pro(patient_id):
    """Generate a new report in the health_pro_reports collection"""
    try:
        if not ObjectId.is_valid(patient_id):
            return jsonify({"error": "Invalid patient ID"}), 400
        current_user_id = get_jwt_identity()
        current_user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        if not current_user or current_user.get('specialization') not in ['Health Professional', 'Psychiatrist', 'Psychologist', 'Therapist']:
            return jsonify({"error": "Unauthorized - Health professional access only"}), 403
        patient = mongo.db.users.find_one({"_id": ObjectId(patient_id)})
        if not patient:
            return jsonify({"error": "Patient not found"}), 404
        report_data = generate_report_data(patient_id)
        if 'error' in report_data:
            return jsonify({
                "success": False,
                "error": report_data['error']
            }), 400
        report_record = {
            "patient_id": ObjectId(patient_id),
            "hp_id": ObjectId(current_user_id), 
            "created_at": datetime.utcnow(),
            "last_updated": datetime.utcnow(),
            "report_data": report_data,  
            "metadata": {
                "source": "ai_generated",
                "version": "2.2",
                "status": "active"
            },
            "access_control": {
                "visible_to_patient": True,
                "editable_by_hp": True,
                "shareable": False
            }
        }
        result = mongo.db.health_pro_reports.insert_one(report_record)
        if not result.inserted_id:
            raise ValueError("Failed to create report in database")
        return jsonify({
            "success": True,
            "message": "Health professional report generated successfully",
            "report_id": str(result.inserted_id),
            "collection": "health_pro_reports" 
        })
    except Exception as e:
        logging.exception("Health professional report generation failed")
        return jsonify({
            "success": False,
            "error": str(e),
            "stage": "database_insertion"  
        }), 500
    
def generate_report_data(user_id):
    """Generate report data with proper error handling"""
    try:
        user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise ValueError("User not found")
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        game_history = list(mongo.db.game_records.find(
            {"user_id": ObjectId(user_id), "timestamp": {"$gte": thirty_days_ago}},
            sort=[("timestamp", -1)]
        )) or []
        test_results = list(mongo.db.test_results.find(
            {"user_id": ObjectId(user_id)},
            sort=[("timestamp", -1)]
        )) or []  
        report_content = {
            "sections": {
                "header": {
                    "title": "Cognitive Performance Report",
                    "subtitle": "Generated for Health Professional Review",
                    "generated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M")
                },
                "user_profile": {
                    "name": f"{user.get('firstName', '')} {user.get('lastName', '')}",
                    "age": calculate_age(user.get('birthday')) if user.get('birthday') else "N/A",
                    "gender": user.get('gender', 'N/A'),
                    "specialization": user.get('specialization', 'N/A')
                },
                "performance": calculate_category_stats(game_history) if game_history else {
                    "error": "No game performance data available",
                    "games_played": 0
                },
                "test_results": {
                    "average_iq": calculate_average_test_score(test_results) if test_results else 0,
                    "recent_tests": [{
                        "date": t['timestamp'].strftime("%Y-%m-%d"),
                        "type": t.get('test_type', 'unknown'),
                        "score": t.get('score', 0)
                    } for t in test_results[:3]] if test_results else []
                },
                "disclaimer": "This report is generated automatically. Consult a professional for clinical interpretation."
            }
        }
        return report_content
    except Exception as e:
        logging.error(f"Error generating report data: {str(e)}")
        return {
            "error": str(e),
            "user_id": str(user_id)
        }
    
@app.route('/api/health/patients', methods=['GET'])
@jwt_required()
def get_assigned_patients():
    try:
        current_user_id = get_jwt_identity()
        current_user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        
        if not current_user or current_user.get('role') != 'Health Professional':
            return jsonify({"error": "Professional access required"}), 403

        # This assumes you have a way to link patients to professionals
        # Adjust this query based on your actual data structure
        patients = list(mongo.db.users.find(
            {"assigned_hp": ObjectId(current_user_id)},
            {"firstName": 1, "lastName": 1, "email": 1, "_id": 1}
        ))

        formatted_patients = []
        for p in patients:
            formatted_patients.append({
                "_id": str(p['_id']),
                "firstName": p.get('firstName', ''),
                "lastName": p.get('lastName', ''),
                "email": p.get('email', '')
            })

        return jsonify({
            "success": True,
            "patients": formatted_patients
        })
    except Exception as e:
        logging.error(f"Failed to fetch assigned patients: {str(e)}")
        return jsonify({"error": str(e)}), 500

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
    """Update user's game statistics with more detailed tracking"""
    try:
        performance_metrics = {
            'score': game_record['score'],
            'time_spent': game_record.get('time_spent', 0),
            'efficiency': game_record['score'] / max(1, game_record.get('time_spent', 1))
        }
        update_result = mongo.db.user_stats.update_one(
            {"user_id": ObjectId(user_id)},
            {
                "$inc": {
                    "total_score": game_record['score'],
                    "games_played": 1,
                    f"stats.{game_record['game_category']}.games_played": 1,
                    f"stats.{game_record['game_category']}.total_score": game_record['score'],
                    f"stats.{game_record['game_category']}.total_time": game_record.get('time_spent', 0)
                },
                "$set": {
                    "last_played": datetime.utcnow(),
                    f"stats.{game_record['game_category']}.last_played": datetime.utcnow(),
                    f"performance.{game_record['game_type']}.last_metrics": performance_metrics
                },
                "$push": {
                    f"performance.{game_record['game_type']}.history": {
                        "score": game_record['score'],
                        "timestamp": datetime.utcnow(),
                        "level": game_record['level']
                    }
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
        if update_result.modified_count > 0:
            update_performance_trends(user_id, game_record['game_type'])
    except Exception as e:
        logging.error(f"Error updating user stats: {str(e)}")

def update_performance_trends(user_id, game_type):
    """Calculate and update performance trends for a game type"""
    try:
        recent_games = list(mongo.db.game_records.find(
            {
                "user_id": ObjectId(user_id),
                "game_type": game_type
            },
            sort=[("timestamp", -1)],
            limit=5
        ))
        if len(recent_games) < 3: 
            return
        scores = [game['score'] for game in recent_games]
        avg_score = sum(scores) / len(scores)
        if scores[0] > avg_score * 1.1:
            trend = "improving"
        elif scores[0] < avg_score * 0.9:
            trend = "declining"
        else:
            trend = "stable"
        mongo.db.user_stats.update_one(
            {"user_id": ObjectId(user_id)},
            {
                "$set": {
                    f"performance.{game_type}.trend": trend,
                    f"performance.{game_type}.average_score": avg_score
                }
            }
        )
    except Exception as e:
        logging.error(f"Error updating performance trends: {str(e)}")

@app.route('/api/games/user-stats', methods=['GET'])
@jwt_required()
def get_user_game_stats():
    """Get comprehensive game statistics for the current user"""
    try:
        current_user_id = get_jwt_identity()
        stats = mongo.db.user_stats.find_one({"user_id": ObjectId(current_user_id)})
        
        response = {
            "success": True,
            "total_score": 0,
            "games_played": 0,
            "best_scores": {},
            "stats": {}  # Raw scores, not percentages
        }

        if stats:
            category_stats = {}
            for cat in GameCategory:
                cat_stats = stats.get('stats', {}).get(cat.value, {})
                games_played = cat_stats.get('games_played', 0)
                total_score = cat_stats.get('total_score', 0)
                
                category_stats[cat.value] = {
                    "games_played": games_played,
                    "total_score": total_score,
                    "average_score": total_score / games_played if games_played > 0 else 0  # Raw average
                }

            response.update({
                "total_score": stats.get('total_score', 0),
                "games_played": stats.get('games_played', 0),
                "best_scores": stats.get('best_scores', {}),
                "stats": category_stats
            })

        return jsonify(response)
        
    except Exception as e:
        logging.error(f"Error getting user stats: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

def update_user_stats(user_id, game_type, score, level):
    """Update user statistics after a game is completed"""
    stats = mongo.db.user_stats.find_one_and_update(
        {"user_id": ObjectId(user_id)},
        {
            "$inc": {
                "total_score": score,
                "games_played": 1,
                f"stats.{game_type}.games_played": 1,
                f"stats.{game_type}.total_score": score
            },
            "$max": {
                f"best_scores.{game_type}": score
            }
        },
        upsert=True,
        return_document=True
    )
    
    # Calculate new averages
    if stats:
        for cat in stats.get('stats', {}):
            cat_stats = stats['stats'][cat]
            if cat_stats['games_played'] > 0:
                cat_stats['average_score'] = round(cat_stats['total_score'] / cat_stats['games_played'], 2)
        
        mongo.db.user_stats.update_one(
            {"_id": stats["_id"]},
            {"$set": {"stats": stats["stats"]}}
        )
    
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

@app.route('/api/iqtest/test_results', methods=['GET'])
@jwt_required()
def get_iq_test_results():
    """Get aggregated IQ test results for the user"""
    try:
        current_user_id = get_jwt_identity()
        print(f"Current user ID: {current_user_id}") 
        query = {'user_id': ObjectId(current_user_id), 'type': 'iq_test'}
        print(f"Total matching documents: {mongo.db.test_results.count_documents(query)}")
        pipeline = [
            {"$match": {"user_id": ObjectId(current_user_id), "type": "iq_test"}},
            {"$group": {
                "_id": "$test_type",
                "score": {"$avg": "$score"},
                "count": {"$sum": 1},
                "timestamp": {"$max": "$timestamp"}
            }}
        ]
        results = list(mongo.db.test_results.aggregate(pipeline))
        formatted_results = []
        for result in results:
            formatted_results.append({
                "test_type": result["_id"],
                "score": round(result["score"], 1),
                "count": result["count"],
                "timestamp": result["timestamp"].isoformat() + 'Z' if result["timestamp"] else None
            })
        return jsonify({
            "success": True,
            "results": formatted_results  
        }), 200
    except Exception as e:
        logging.error(f"Error getting IQ test results: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/iqtest/history', methods=['GET'])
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

@app.route('/api/iqtest/save-result', methods=['POST'])
@jwt_required()
def save_iq_test_result():
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        print("Received data to save:", data)
        if not data or 'test_type' not in data or 'score' not in data:
            return jsonify({
                "success": False,
                "error": "Missing required fields (test_type and score)"
            }), 400
        test_record = {
            "user_id": ObjectId(current_user_id),
            "type": "iq_test",
            "test_type": data['test_type'],
            "score": data['score'],
            "timestamp": datetime.utcnow(),
            "details": data.get('details', {})
        }
        print("Attempting to save:", test_record)
        if 'test_results' not in mongo.db.list_collection_names():
            mongo.db.create_collection('test_results')
        result = mongo.db.test_results.insert_one(test_record)
        saved_record = mongo.db.test_results.find_one({"_id": result.inserted_id})
        print("Saved record:", saved_record)
        return jsonify({
            "success": True,
            "record_id": str(result.inserted_id)
        }), 201
    except Exception as e:
        print("SAVE ERROR:", str(e))
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500
    
@app.route('/api/debug/db', methods=['GET'])
def debug_db():
    return jsonify({
        "collections": mongo.db.list_collection_names(),
        "test_results_count": mongo.db.test_results.count_documents({}),
        "test_results_sample": list(mongo.db.test_results.find().limit(5))
    })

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
    
@app.route('/api/admin/users', methods=['GET', 'OPTIONS'])
@jwt_required()
def get_all_users():
    """Get paginated list of all users (admin only)"""
    if request.method == 'OPTIONS':
        response = jsonify({'status': 'ok'})
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
        response.headers.add('Access-Control-Allow-Methods', 'GET,OPTIONS')
        response.headers.add('Access-Control-Allow-Origin', '*')  
        return response, 200
    try:
        current_user_id = get_jwt_identity()
        print(f"JWT Identity: {current_user_id}") 
        admin_user = mongo.db.admins.find_one({"_id": ObjectId(current_user_id)})
        print(f"Admin lookup result: {admin_user}")
        if not admin_user:
                print("Failed admin verification - User not found in admins collection")
                return jsonify({"success": False, "error": "Admin privileges required"}), 403
        try:
            page = int(request.args.get('page', 1))
            per_page = int(request.args.get('per_page', 10))
            if page < 1 or per_page < 1 or per_page > 100:
                raise ValueError
        except ValueError:
            return jsonify({
                "success": False,
                "error": "Invalid pagination parameters",
                "details": {
                    "requirements": {
                        "page": "integer >= 1",
                        "per_page": "integer between 1-100"
                    },
                    "received": {
                        "page": request.args.get('page'),
                        "per_page": request.args.get('per_page')
                    }
                },
                "code": 422
            }), 422
        search_term = request.args.get('search', '').strip()
        query = {}
        if search_term:
            query['$or'] = [
                {'firstName': {'$regex': search_term, '$options': 'i'}},
                {'lastName': {'$regex': search_term, '$options': 'i'}},
                {'email': {'$regex': search_term, '$options': 'i'}}
            ]
        skip = (page - 1) * per_page
        total_users = mongo.db.users.count_documents(query)
        total_pages = (total_users + per_page - 1) // per_page
        users_cursor = mongo.db.users.find(
            query,
            {
                "password": 0,
                "resetToken": 0,
                "refreshToken": 0,
                "emailVerificationToken": 0
            }
        ).skip(skip).limit(per_page)
        users = []
        for user in users_cursor:
            user['_id'] = str(user['_id'])
            if 'birthday' in user and isinstance(user['birthday'], datetime):
                user['birthday'] = user['birthday'].isoformat()
            if 'createdAt' in user and isinstance(user['createdAt'], datetime):
                user['createdAt'] = user['createdAt'].isoformat()
            if 'updatedAt' in user and isinstance(user['updatedAt'], datetime):
                user['updatedAt'] = user['updatedAt'].isoformat()
            users.append(user)
        return jsonify({
            "success": True,
            "data": {
                "users": users,
                "pagination": {
                    "total": total_users,
                    "page": page,
                    "per_page": per_page,
                    "total_pages": total_pages
                }
            }
        }), 200
    except Exception as e:
        logging.error(f"Error in get_all_users: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "error": "Internal server error",
            "details": str(e) if app.debug else None,
            "code": 500
        }), 500
    
@app.route('/api/users/<user_id>/report', methods=['POST'])
@jwt_required()
def report_user(user_id):
    """Report a user with robust email notification handling"""
    try:
        print(f"\n=== NEW REPORT REQUEST ===")
        print(f"Endpoint: /api/users/{user_id}/report")
        current_user_id = get_jwt_identity()
        data = request.get_json()
        if not data:
            print("Error: No JSON data received")
            return jsonify({"error": "Request body is required"}), 400
        if 'reason' not in data or not data['reason'].strip():
            print("Error: Missing or empty reason")
            return jsonify({"error": "Reason for report is required"}), 400
        if current_user_id == user_id:
            print("Error: User tried to report themselves")
            return jsonify({"error": "You cannot report yourself"}), 400
        try:
            reported_user = mongo.db.users.find_one({"_id": ObjectId(user_id)})
            if not reported_user:
                print(f"Error: User {user_id} not found")
                return jsonify({"error": "User not found"}), 404
        except InvalidURL:
            print(f"Error: Invalid user ID format {user_id}")
            return jsonify({"error": "Invalid user ID format"}), 400
        report = {
            "reported_user_id": ObjectId(user_id),
            "reporter_id": ObjectId(current_user_id),
            "reason": data['reason'].strip(),
            "status": "pending",
            "notifications": {
                "email": {
                    "attempted": False,
                    "sent": False,
                    "error": None,
                    "retry_count": 0,
                    "last_attempt": None
                },
                "in_app": False
            },
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        if reported_user.get('email'):
            try:
                print(f"Attempting to send notification to {reported_user['email']}")
                email_content = {
                    'to': reported_user['email'],
                    'subject': "You Have Been Reported",
                    'body': f"Dear {reported_user.get('firstName', 'User')},\n\n"
                           f"You have been reported for: {data['reason']}\n\n"
                           f"Please review your behavior."
                }
                report['notifications']['email']['attempted'] = True
                report['notifications']['email']['last_attempt'] = datetime.utcnow()
                max_retries = 2
                for attempt in range(max_retries + 1):
                    try:
                        if send_email(**email_content):
                            report['notifications']['email']['sent'] = True
                            print("Email notification sent successfully")
                            break
                        else:
                            report['notifications']['email']['error'] = "Email server returned failure"
                    except Exception as e:
                        report['notifications']['email']['error'] = str(e)
                        print(f"Email attempt {attempt + 1} failed: {str(e)}")
                    if attempt < max_retries:
                        time.sleep(1)  
                        report['notifications']['email']['retry_count'] += 1
            except Exception as e:
                print(f"Unexpected email error: {str(e)}")
                report['notifications']['email']['error'] = str(e)
        result = mongo.db.reports.insert_one(report)
        report_id = str(result.inserted_id)
        print(f"Report created with ID: {report_id}")
        response_data = {
            "success": True,
            "message": "Report processed successfully",
            "report_id": report_id,
            "notification_status": {
                "email_attempted": report['notifications']['email']['attempted'],
                "email_successful": report['notifications']['email']['sent'],
                "email_error": report['notifications']['email']['error'],
                "in_app_sent": False
            }
        }
        admin_email = os.getenv("ADMIN_EMAIL")
        if admin_email:
            try:
                admin_notification = {
                    'to': admin_email,
                    'subject': f"New User Report: {user_id}",
                    'body': f"New report submitted:\n\n"
                           f"Reporter: {current_user_id}\n"
                           f"Reported User: {user_id}\n"
                           f"Reason: {data['reason']}\n"
                           f"Time: {datetime.utcnow().isoformat()}\n"
                           f"Notification Status: {'Success' if report['notifications']['email']['sent'] else 'Failed'}"
                }
                if not send_email(**admin_notification):
                    print("Warning: Admin notification failed")
            except Exception as e:
                print(f"Admin notification error: {str(e)}")
        return jsonify(response_data), 201
    except Exception as e:
        print(f"Unexpected error in report_user: {str(e)}")
        print(traceback.format_exc())
        return jsonify({
            "success": False,
            "error": "Internal server error",
            "details": str(e) if app.debug else None
        }), 500
    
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
        elif request.method == 'PUT':
            data = request.get_json()
            update_data = {
                "name": data.get('name'),
                "dob": datetime.fromisoformat(data['dob']) if data.get('dob') else None,
                "mobile": data.get('mobile'),
                "address": data.get('address'),
                "updated_at": datetime.utcnow()
            }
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
        required_fields = ['current_password', 'new_password']
        missing_fields = [field for field in required_fields if field not in data]
        if missing_fields:
            return jsonify({
                "success": False,
                "error": f"Missing required fields: {', '.join(missing_fields)}"
            }), 400
        if len(data['new_password']) < 8:
            return jsonify({
                "success": False,
                "error": "Password must be at least 8 characters"
            }), 400
        admin = mongo.db.admins.find_one({"_id": ObjectId(current_user_id)})
        if not admin:
            return jsonify({
                "success": False,
                "error": "Admin not found"
            }), 404
        if not check_password_hash(admin['password'], data['current_password']):
            return jsonify({
                "success": False,
                "error": "Current password is incorrect"
            }), 401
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
                "is_admin": True, 
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            })
            print(f"Default admin account created: {admin_email}")
    except Exception as e:
        print(f"Error initializing admin account: {str(e)}")

init_admin_account()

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
            "email": admin.get('email'),
            "is_admin": True,
            "permissions": {
                "dashboard": True,
                "users": True,
                "content": True,
                "analytics": True
            }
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

@app.route('/api/admin/check-collection', methods=['GET'])
def check_admin_collection():
    """Check if admin collection exists and has users"""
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

@app.route('/api/admin/users/<user_id>', methods=['DELETE', 'OPTIONS'])
@jwt_required()
def admin_delete_user(user_id):
    """Delete a user (admin only)"""
    if request.method == 'OPTIONS':
        return jsonify({'status': 'ok'}), 200
    try:
        current_user_id = get_jwt_identity()
        admin = mongo.db.admins.find_one({"_id": ObjectId(current_user_id)})
        if not admin:
            return jsonify({"success": False, "error": "Admin privileges required"}), 403
        if not ObjectId.is_valid(user_id):
            return jsonify({"success": False, "error": "Invalid user ID format"}), 400
        mongo.db.game_records.delete_many({"user_id": ObjectId(user_id)})
        mongo.db.user_stats.delete_many({"user_id": ObjectId(user_id)})
        mongo.db.test_results.delete_many({"user_id": ObjectId(user_id)})
        result = mongo.db.users.delete_one({"_id": ObjectId(user_id)})
        if result.deleted_count == 0:
            return jsonify({"success": False, "error": "User not found"}), 404
        return jsonify({
            "success": True,
            "message": "User deleted successfully"
        }), 200
    except Exception as e:
        logging.error(f"Error deleting user: {str(e)}")
        return jsonify({
            "success": False,
            "error": "Internal server error",
            "details": str(e) if app.debug else None
        }), 500

@app.route('/api/questions/add-test', methods=['POST'])
@jwt_required()
def add_test_question():
    """
    Add a new test question to the database
    Required fields:
    - question: string
    - options: array of strings
    - correct_answer: string (must be one of the options)
    - difficulty: integer (1-3)
    - category: string (logical, numerical, memory)
    - evaluation_method: string (binary, partial)
    - points: integer (default 1)
    """
    try:
        current_user_id = get_jwt_identity()
        print(f"Attempting to add question as user: {current_user_id}")  

        user = mongo.db.users.find_one({"_id": ObjectId(current_user_id)})
        print(f"User found: {user}")  
       
        if not user or user.get('role') != 'professional':  
            print(f"Access denied. User role: {user.get('role') if user else 'None'}")  

            return jsonify({
                "success": False,
                "error": "Unauthorized - Professional privileges required"  
            }), 403
        data = request.get_json()
        required_fields = [
            'question', 
            'options', 
            'correct_answer', 
            'difficulty', 
            'category'
        ]
        missing_fields = [field for field in required_fields if field not in data]
        if missing_fields:
            return jsonify({
                "success": False,
                "error": "Missing required fields",
                "missing": missing_fields
            }), 400
        if len(data['question']) < 10:
            return jsonify({
                "success": False,
                "error": "Question must be at least 10 characters long"
            }), 400
        if len(data['options']) < 2:
            return jsonify({
                "success": False,
                "error": "At least 2 options are required"
            }), 400
        if data['correct_answer'] not in data['options']:
            return jsonify({
                "success": False,
                "error": "Correct answer must be one of the provided options"
            }), 400
        if data['difficulty'] not in [1, 2, 3]:
            return jsonify({
                "success": False,
                "error": "Difficulty must be 1 (easy), 2 (medium), or 3 (hard)"
            }), 400
        valid_categories = ['logical', 'numerical', 'memory']
        if data['category'] not in valid_categories:
            return jsonify({
                "success": False,
                "error": f"Invalid category. Must be one of: {', '.join(valid_categories)}"
            }), 400
        evaluation_method = data.get('evaluation_method', 'binary')
        points = data.get('points', 1)
        explanation = data.get('explanation', '')
        memorization_content = data.get('memorization_content', '')
        question_data = {
            "question": data['question'],
            "options": data['options'],
            "correct_answer": data['correct_answer'],
            "difficulty": data['difficulty'],
            "category": data['category'],
            "evaluation_method": evaluation_method,
            "points": points,
            "explanation": explanation,
            "memorization_content": memorization_content,
            "created_by": ObjectId(current_user_id),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
            "is_active": True,
            "times_used": 0,
            "success_rate": 0.0
        }
        result = mongo.db.questions.insert_one(question_data)
        question_id = str(result.inserted_id)
        return jsonify({
            "success": True,
            "message": "Question added successfully",
            "question_id": question_id,
            "question": {
                "id": question_id,
                "question": data['question'],
                "category": data['category'],
                "difficulty": data['difficulty']
            }
        }), 201
    except Exception as e:
        logging.error(f"Error adding test question: {str(e)}")
        return jsonify({
            "success": False,
            "error": "An error occurred while adding the question",
            "details": str(e)
        }), 500
    
def calculate_average_scores(category):
    pipeline = [
        {"$match": {"game_category": category}},
        {"$group": {
            "_id": None,
            "average_score": {"$avg": "$score"},
            "total_played": {"$sum": 1},
            "unique_users": {"$addToSet": "$user_id"}
        }}
    ]
    result = list(mongo.db.game_records.aggregate(pipeline))
    return result[0] if result else None

def get_recent_activities(limit=10):
    return list(mongo.db.game_records.find(
        {},
        {"user_id": 1, "game_type": 1, "score": 1, "timestamp": 1}
    ).sort("timestamp", -1).limit(limit))

@app.route('/api/admin/dashboard/stats', methods=['GET'])
@jwt_required()
def admin_dashboard_stats():
    """Get comprehensive dashboard statistics"""
    try:
        now = datetime.utcnow()
        today_start = datetime(now.year, now.month, now.day)
        week_start = today_start - timedelta(days=now.weekday())
        month_start = datetime(now.year, now.month, 1)
        total_users = mongo.db.users.count_documents({})
        new_users_today = mongo.db.users.count_documents({"createdAt": {"$gte": today_start}})
        new_users_week = mongo.db.users.count_documents({"createdAt": {"$gte": week_start}})
        new_users_month = mongo.db.users.count_documents({"createdAt": {"$gte": month_start}})
        active_users = mongo.db.users.count_documents({"lastLogin": {"$gte": now - timedelta(days=30)}})
        total_games = mongo.db.game_records.count_documents({})
        games_today = mongo.db.game_records.count_documents({"timestamp": {"$gte": today_start}})
        games_week = mongo.db.game_records.count_documents({"timestamp": {"$gte": week_start}})
        games_month = mongo.db.game_records.count_documents({"timestamp": {"$gte": month_start}})
        total_tests = mongo.db.test_results.count_documents({})
        tests_today = mongo.db.test_results.count_documents({"timestamp": {"$gte": today_start}})
        tests_week = mongo.db.test_results.count_documents({"timestamp": {"$gte": week_start}})
        tests_month = mongo.db.test_results.count_documents({"timestamp": {"$gte": month_start}})
        categories = ['memory', 'attention', 'problem_solving', 'speed']
        category_stats = []
        for category in categories:
            stats = calculate_average_scores(category)
            if stats:
                category_stats.append({
                    "category": category,
                    "average_score": round(stats['average_score'], 2),
                    "total_played": stats['total_played'],
                    "unique_users": len(stats['unique_users'])
                })
        recent_activities = []
        for activity in get_recent_activities():
            user = mongo.db.users.find_one(
                {"_id": activity["user_id"]},
                {"firstName": 1, "lastName": 1}
            )
            if user:
                recent_activities.append({
                    "user": f"{user.get('firstName', '')} {user.get('lastName', '')}",
                    "game": activity["game_type"],
                    "score": activity["score"],
                    "timestamp": activity["timestamp"].isoformat()
                })
        return jsonify({
            "success": True,
            "stats": {
                "users": {
                    "total": total_users,
                    "new_today": new_users_today,
                    "new_week": new_users_week,
                    "new_month": new_users_month,
                    "active": active_users
                },
                "games": {
                    "total": total_games,
                    "today": games_today,
                    "week": games_week,
                    "month": games_month
                },
                "tests": {
                    "total": total_tests,
                    "today": tests_today,
                    "week": tests_week,
                    "month": tests_month
                },
                "categories": category_stats,
                "recent_activities": recent_activities
            }
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/admin/users/activity', methods=['GET'])
@jwt_required()
def admin_user_activity():
    """Get paginated user activity data"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        skip = (page - 1) * per_page
        query = {}
        search_term = request.args.get('search', '').strip()
        if search_term:
            query['$or'] = [
                {'firstName': {'$regex': search_term, '$options': 'i'}},
                {'lastName': {'$regex': search_term, '$options': 'i'}},
                {'email': {'$regex': search_term, '$options': 'i'}}
            ]
        total_users = mongo.db.users.count_documents(query)
        users = list(mongo.db.users.find(
            query,
            {
                "firstName": 1,
                "lastName": 1,
                "email": 1,
                "createdAt": 1,
                "lastLogin": 1,
                "accountStatus": 1,
                "specialization": 1
            }
        ).skip(skip).limit(per_page))
        user_activities = []
        for user in users:
            user_id = user['_id']
            game_stats = list(mongo.db.game_records.aggregate([
                {"$match": {"user_id": user_id}},
                {"$group": {
                    "_id": None,
                    "total_games": {"$sum": 1},
                    "average_score": {"$avg": "$score"},
                    "last_played": {"$max": "$timestamp"}
                }}
            ]))
            test_stats = list(mongo.db.test_results.aggregate([
                {"$match": {"user_id": user_id}},
                {"$group": {
                    "_id": None,
                    "total_tests": {"$sum": 1},
                    "average_score": {"$avg": "$score"},
                    "last_taken": {"$max": "$timestamp"}
                }}
            ]))
            user_activities.append({
                "id": str(user_id),
                "name": f"{user.get('firstName', '')} {user.get('lastName', '')}",
                "email": user.get('email'),
                "created_at": user.get('createdAt').isoformat() if user.get('createdAt') else None,
                "last_active": user.get('lastLogin').isoformat() if user.get('lastLogin') else None,
                "status": user.get('accountStatus', 'active'),
                "type": user.get('specialization', 'patient'),
                "games_played": game_stats[0]['total_games'] if game_stats else 0,
                "game_avg_score": round(game_stats[0]['average_score'], 2) if game_stats and game_stats[0]['average_score'] else 0,
                "last_game": game_stats[0]['last_played'].isoformat() if game_stats and game_stats[0]['last_played'] else None,
                "tests_taken": test_stats[0]['total_tests'] if test_stats else 0,
                "test_avg_score": round(test_stats[0]['average_score'], 2) if test_stats and test_stats[0]['average_score'] else 0,
                "last_test": test_stats[0]['last_taken'].isoformat() if test_stats and test_stats[0]['last_taken'] else None
            })
        return jsonify({
            "success": True,
            "data": {
                "users": user_activities,
                "pagination": {
                    "total": total_users,
                    "page": page,
                    "per_page": per_page,
                    "total_pages": (total_users + per_page - 1) // per_page
                }
            }
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/admin/games/statistics', methods=['GET'])
@jwt_required()
def admin_game_statistics():
    """Get game statistics with time range filter"""
    try:
        time_range = request.args.get('time_range', 'month')
        now = datetime.utcnow()
        time_ranges = {
            'day': now - timedelta(days=1),
            'week': now - timedelta(weeks=1),
            'month': now - timedelta(days=30),
            'year': now - timedelta(days=365),
            'all': datetime.min
        }
        time_filter = time_ranges.get(time_range, time_ranges['month'])
        overall_stats = list(mongo.db.game_records.aggregate([
            {"$match": {"timestamp": {"$gte": time_filter}}},
            {"$group": {
                "_id": None,
                "total_games": {"$sum": 1},
                "unique_users": {"$addToSet": "$user_id"},
                "average_score": {"$avg": "$score"},
                "categories": {"$addToSet": "$game_category"}
            }}
        ]))
        category_stats = list(mongo.db.game_records.aggregate([
            {"$match": {"timestamp": {"$gte": time_filter}}},
            {"$group": {
                "_id": "$game_category",
                "total_played": {"$sum": 1},
                "unique_users": {"$addToSet": "$user_id"},
                "average_score": {"$avg": "$score"},
                "best_score": {"$max": "$score"}
            }},
            {"$sort": {"total_played": -1}}
        ]))
        game_type_stats = list(mongo.db.game_records.aggregate([
            {"$match": {"timestamp": {"$gte": time_filter}}},
            {"$group": {
                "_id": "$game_type",
                "total_played": {"$sum": 1},
                "unique_users": {"$addToSet": "$user_id"},
                "average_score": {"$avg": "$score"},
                "best_score": {"$max": "$score"},
                "category": {"$first": "$game_category"}
            }},
            {"$sort": {"total_played": -1}},
            {"$limit": 10}
        ]))
        return jsonify({
            "success": True,
            "time_range": time_range,
            "overall": {
                "total_games": overall_stats[0]['total_games'] if overall_stats else 0,
                "unique_users": len(overall_stats[0]['unique_users']) if overall_stats else 0,
                "average_score": round(overall_stats[0]['average_score'], 2) if overall_stats and overall_stats[0]['average_score'] else 0,
                "categories_available": len(overall_stats[0]['categories']) if overall_stats else 0
            },
            "by_category": [{
                "category": stat['_id'],
                "total_played": stat['total_played'],
                "unique_users": len(stat['unique_users']),
                "average_score": round(stat['average_score'], 2),
                "best_score": stat['best_score']
            } for stat in category_stats],
            "top_games": [{
                "game_type": stat['_id'],
                "category": stat['category'],
                "total_played": stat['total_played'],
                "unique_users": len(stat['unique_users']),
                "average_score": round(stat['average_score'], 2),
                "best_score": stat['best_score']
            } for stat in game_type_stats]
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/admin/users/progress', methods=['GET'])
@jwt_required()
def admin_user_progress():
    """Get user progress data with time range filter"""
    try:
        time_range = request.args.get('time_range', 'month')
        category_filter = request.args.get('category')
        now = datetime.utcnow()
        time_ranges = {
            'day': now - timedelta(days=1),
            'week': now - timedelta(weeks=1),
            'month': now - timedelta(days=30),
            'year': now - timedelta(days=365),
            'all': datetime.min
        }
        time_filter = time_ranges.get(time_range, time_ranges['month'])
        query = {"timestamp": {"$gte": time_filter}}
        if category_filter:
            query["game_category"] = category_filter
        progress_data = list(mongo.db.game_records.aggregate([
            {"$match": query},
            {"$project": {
                "date": {"$dateToString": {"format": "%Y-%m-%d", "date": "$timestamp"}},
                "score": 1,
                "game_category": 1
            }},
            {"$group": {
                "_id": "$date",
                "average_score": {"$avg": "$score"},
                "games_played": {"$sum": 1},
                "categories_played": {"$addToSet": "$game_category"}
            }},
            {"$sort": {"_id": 1}}
        ]))
        formatted_data = [{
            "date": day['_id'],
            "average_score": round(day['average_score'], 2),
            "games_played": day['games_played'],
            "categories_played": len(day['categories_played'])
        } for day in progress_data]
        return jsonify({
            "success": True,
            "time_range": time_range,
            "category": category_filter if category_filter else "all",
            "data": formatted_data
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    
@app.route('/api/feedback', methods=['POST'])
@jwt_required()
def submit_feedback():
    """Submit user feedback"""
    print("Received headers:", request.headers)
    print("Authorization header:", request.headers.get('Authorization'))
    try:
        current_user_id = get_jwt_identity()
        data = request.get_json()
        
        required_fields = ['rating', 'comment']
        missing_fields = [field for field in required_fields if field not in data]
        if missing_fields:
            return jsonify({
                "success": False,
                "error": f"Missing required fields: {', '.join(missing_fields)}"
            }), 400
        
        if not isinstance(data['rating'], int) or data['rating'] < 1 or data['rating'] > 5:
            return jsonify({
                "success": False,
                "error": "Rating must be an integer between 1 and 5"
            }), 400
        
        if len(data['comment'].strip()) < 10:
            return jsonify({
                "success": False,
                "error": "Comment must be at least 10 characters long"
            }), 400
        
        feedback = {
            "user_id": ObjectId(current_user_id),
            "rating": data['rating'],
            "comment": data['comment'].strip(),
            "timestamp": datetime.utcnow(),
            "status": "pending",
            "user_info": {
                "name": data.get('name', 'Anonymous'),
                "email": data.get('email')
            }
        }
        
        result = mongo.db.feedback.insert_one(feedback)
        
        # Optionally notify admin
        admin_email = os.getenv("ADMIN_EMAIL")
        if admin_email:
            send_email(
                admin_email,
                "New Feedback Submitted",
                f"New feedback received with rating {feedback['rating']}/5:\n\n{feedback['comment']}"
            )
        
        return jsonify({
            "success": True,
            "message": "Thank you for your feedback!",
            "feedback_id": str(result.inserted_id)
        }), 201
        
    except Exception as e:
        logging.error(f"Error submitting feedback: {str(e)}")
        return jsonify({
            "success": False,
            "error": "Failed to submit feedback"
        }), 500

@app.route('/api/feedback', methods=['GET'])
def get_feedback():
    """Get approved feedback for display (public endpoint)"""
    try:
        limit = int(request.args.get('limit', 10))
        skip = int(request.args.get('skip', 0))
        
        feedbacks = list(mongo.db.feedback.find(
            {"status": "approved"},
            {"_id": 1, "rating": 1, "comment": 1, "timestamp": 1, "user_info.name": 1}
        ).sort("timestamp", -1).skip(skip).limit(limit))
        
        formatted_feedbacks = []
        for fb in feedbacks:
            fb['_id'] = str(fb['_id'])
            fb['timestamp'] = fb['timestamp'].isoformat()
            formatted_feedbacks.append(fb)
        
        total_feedback = mongo.db.feedback.count_documents({"status": "approved"})
        
        return jsonify({
            "success": True,
            "feedbacks": formatted_feedbacks,
            "total": total_feedback,
            "limit": limit,
            "skip": skip
        })
        
    except Exception as e:
        logging.error(f"Error fetching feedback: {str(e)}")
        return jsonify({
            "success": False,
            "error": "Failed to fetch feedback"
        }), 500
    
def init_feedback_collection():
    """Initialize feedback collection if it doesn't exist"""
    if 'feedback' not in mongo.db.list_collection_names():
        mongo.db.create_collection('feedback')
        mongo.db.feedback.create_index([("status", 1)])
        mongo.db.feedback.create_index([("timestamp", -1)])
        mongo.db.feedback.create_index([("user_id", 1)])
        print("Created 'feedback' collection with indexes")

@app.route('/api/professional/dashboard/stats', methods=['GET'])
@jwt_required()
def professional_dashboard_stats():
    """Get comprehensive dashboard statistics for health professionals"""
    try:
        # Constants for professional identification
        PROFESSIONAL_ROLES = ["health_professional", "doctor", "clinician", "psychologist", "therapist"]
        PROFESSIONAL_SPECIALIZATIONS = ["Health Professional", "Psychiatrist", "Psychologist", "Therapist", "Clinician"]
        
        # Get current user ID from JWT
        current_user_id = get_jwt_identity()
        
        # Verify and get professional document with more details
        professional = mongo.db.users.find_one(
            {
                "_id": ObjectId(current_user_id),
                "$or": [
                    {"role": {"$in": PROFESSIONAL_ROLES}},
                    {"specialization": {"$in": PROFESSIONAL_SPECIALIZATIONS}}
                ]
            },
            {
                "firstName": 1,
                "lastName": 1,
                "specialization": 1,
                "assigned_patients": 1,
                "patients": 1,
                "createdAt": 1,
                "lastLogin": 1,
                "profileImage": 1
            }
        )
        
        if not professional:
            return jsonify({
                "success": False,
                "error": "Professional credentials not found",
                "error_code": "INVALID_PROFESSIONAL"
            }), 403

        # Get assigned patients (check both possible field names)
        patient_ids = professional.get('assigned_patients', professional.get('patients', []))
        
        # Initialize default response structure
        response = {
            "success": True,
            "professional": {
                "id": str(current_user_id),
                "name": f"{professional.get('firstName', '')} {professional.get('lastName', '')}",
                "specialization": professional.get('specialization', 'Health Professional'),
                "profile_image": professional.get('profileImage'),
                "member_since": professional.get('createdAt', datetime.utcnow()).strftime('%Y-%m-%d'),
                "last_active": professional.get('lastLogin', datetime.utcnow()).isoformat() if professional.get('lastLogin') else None
            },
            "stats": {
                "patients": {
                    "total": 0,
                    "active": 0,
                    "new_this_week": 0,
                    "new_this_month": 0
                },
                "games": {
                    "total": 0,
                    "today": 0,
                    "week": 0,
                    "month": 0,
                    "average_score": 0
                },
                "tests": {
                    "total": 0,
                    "today": 0,
                    "week": 0,
                    "month": 0,
                    "average_score": 0
                },
                "engagement": {
                    "active_patients_percentage": 0,
                    "games_per_patient": 0,
                    "tests_per_patient": 0
                }
            },
            "categories": [],
            "recent_activities": [],
            "patients": [],
            "tips": []
        }

        # Add helpful tips for empty dashboard
        if not patient_ids:
            response["tips"].append({
                "title": "Get Started",
                "message": "You don't have any patients assigned yet. Contact your administrator to get patients assigned to you.",
                "action": "Contact Admin",
                "icon": "user-plus"
            })
            return jsonify(response)

        # Convert to ObjectIds with validation
        try:
            object_patient_ids = [ObjectId(pid) for pid in patient_ids if pid and ObjectId.is_valid(pid)]
        except Exception as e:
            return jsonify({
                "success": False,
                "error": "Invalid patient ID format",
                "error_code": "INVALID_PATIENT_ID"
            }), 400

        # Calculate time ranges for analytics
        now = datetime.utcnow()
        today_start = datetime(now.year, now.month, now.day)
        week_start = today_start - timedelta(days=now.weekday())
        month_start = datetime(now.year, now.month, 1)
        thirty_days_ago = now - timedelta(days=30)

        # Get basic patient info with activity status
        patients = list(mongo.db.users.find(
            {"_id": {"$in": object_patient_ids}},
            {
                "firstName": 1,
                "lastName": 1,
                "lastLogin": 1,
                "createdAt": 1,
                "profileImage": 1,
                "accountStatus": 1
            }
        ))

        # Update patient stats
        active_patients = [p for p in patients if p.get('lastLogin') and p['lastLogin'] >= thirty_days_ago]
        new_this_week = [p for p in patients if p.get('createdAt') and p['createdAt'] >= week_start]
        new_this_month = [p for p in patients if p.get('createdAt') and p['createdAt'] >= month_start]

        response["stats"]["patients"] = {
            "total": len(patients),
            "active": len(active_patients),
            "new_this_week": len(new_this_week),
            "new_this_month": len(new_this_month)
        }

        # Game statistics
        game_stats = list(mongo.db.game_records.aggregate([
            {"$match": {"user_id": {"$in": object_patient_ids}}},
            {"$facet": {
                "total": [{"$count": "count"}],
                "today": [{"$match": {"timestamp": {"$gte": today_start}}}, {"$count": "count"}],
                "week": [{"$match": {"timestamp": {"$gte": week_start}}}, {"$count": "count"}],
                "month": [{"$match": {"timestamp": {"$gte": month_start}}}, {"$count": "count"}],
                "average": [{"$group": {"_id": None, "avg": {"$avg": "$score"}}}]
            }}
        ]))

        if game_stats:
            response["stats"]["games"] = {
                "total": game_stats[0]["total"][0]["count"] if game_stats[0]["total"] else 0,
                "today": game_stats[0]["today"][0]["count"] if game_stats[0]["today"] else 0,
                "week": game_stats[0]["week"][0]["count"] if game_stats[0]["week"] else 0,
                "month": game_stats[0]["month"][0]["count"] if game_stats[0]["month"] else 0,
                "average_score": round(game_stats[0]["average"][0]["avg"], 2) if game_stats[0]["average"] and game_stats[0]["average"][0]["avg"] is not None else 0
            }

        # Test statistics
        test_stats = list(mongo.db.test_results.aggregate([
            {"$match": {"user_id": {"$in": object_patient_ids}}},
            {"$facet": {
                "total": [{"$count": "count"}],
                "today": [{"$match": {"timestamp": {"$gte": today_start}}}, {"$count": "count"}],
                "week": [{"$match": {"timestamp": {"$gte": week_start}}}, {"$count": "count"}],
                "month": [{"$match": {"timestamp": {"$gte": month_start}}}, {"$count": "count"}],
                "average": [{"$group": {"_id": None, "avg": {"$avg": "$score"}}}]
            }}
        ]))

        if test_stats:
            response["stats"]["tests"] = {
                "total": test_stats[0]["total"][0]["count"] if test_stats[0]["total"] else 0,
                "today": test_stats[0]["today"][0]["count"] if test_stats[0]["today"] else 0,
                "week": test_stats[0]["week"][0]["count"] if test_stats[0]["week"] else 0,
                "month": test_stats[0]["month"][0]["count"] if test_stats[0]["month"] else 0,
                "average_score": round(test_stats[0]["average"][0]["avg"], 2) if test_stats[0]["average"] and test_stats[0]["average"][0]["avg"] is not None else 0
            }

        # Calculate engagement metrics
        if patients:
            response["stats"]["engagement"] = {
                "active_patients_percentage": round((len(active_patients) / len(patients)) * 100, 2),
                "games_per_patient": round(response["stats"]["games"]["total"] / len(patients), 1) if response["stats"]["games"]["total"] > 0 else 0,
                "tests_per_patient": round(response["stats"]["tests"]["total"] / len(patients), 1) if response["stats"]["tests"]["total"] > 0 else 0
            }

        # Get average scores by category
        category_stats = list(mongo.db.game_records.aggregate([
            {"$match": {"user_id": {"$in": object_patient_ids}}},
            {"$group": {
                "_id": "$game_category",
                "average_score": {"$avg": "$score"},
                "total_played": {"$sum": 1},
                "unique_users": {"$addToSet": "$user_id"}
            }},
            {"$sort": {"total_played": -1}}
        ]))

        response["categories"] = [{
            "category": stat['_id'],
            "average_score": round(stat['average_score'], 2) if stat['average_score'] is not None else 0,
            "total_played": stat['total_played'],
            "unique_users": len(stat['unique_users'])
        } for stat in category_stats]

        # Get recent activities with user details
        recent_activities = list(mongo.db.game_records.aggregate([
            {"$match": {"user_id": {"$in": object_patient_ids}}},
            {"$sort": {"timestamp": -1}},
            {"$limit": 10},
            {"$lookup": {
                "from": "users",
                "localField": "user_id",
                "foreignField": "_id",
                "as": "user"
            }},
            {"$unwind": "$user"},
            {"$project": {
                "game_type": 1,
                "score": 1,
                "timestamp": 1,
                "game_category": 1,
                "user.firstName": 1,
                "user.lastName": 1,
                "user.profileImage": 1
            }}
        ]))

        response["recent_activities"] = [{
            "user": {
                "name": f"{act['user'].get('firstName', '')} {act['user'].get('lastName', '')}",
                "profile_image": act['user'].get('profileImage')
            },
            "game": act["game_type"],
            "category": act.get("game_category"),
            "score": act["score"],
            "timestamp": act["timestamp"].isoformat(),
            "date": act["timestamp"].strftime('%b %d, %Y'),
            "time": act["timestamp"].strftime('%I:%M %p')
        } for act in recent_activities]

        # Format patient data with basic stats
        for p in patients:
            patient_data = {
                "id": str(p['_id']),
                "name": f"{p.get('firstName', '')} {p.get('lastName', '')}",
                "profile_image": p.get('profileImage'),
                "status": p.get('accountStatus', 'active'),
                "last_active": p.get('lastLogin', datetime.min).isoformat() if p.get('lastLogin') else None,
                "since": p.get('createdAt', datetime.min).strftime('%Y-%m-%d') if p.get('createdAt') else None,
                "is_active": p.get('lastLogin') and p['lastLogin'] >= thirty_days_ago
            }
            response["patients"].append(patient_data)

        # Add tips based on dashboard status
        if response["stats"]["patients"]["active"] == 0 and response["stats"]["patients"]["total"] > 0:
            response["tips"].append({
                "title": "Engage Your Patients",
                "message": "None of your patients have been active recently. Consider reaching out to them.",
                "action": "Send Reminder",
                "icon": "bell"
            })

        if response["stats"]["games"]["total"] == 0 and response["stats"]["patients"]["total"] > 0:
            response["tips"].append({
                "title": "Encourage Game Play",
                "message": "Your patients haven't played any games yet. You might want to suggest some to them.",
                "action": "Suggest Games",
                "icon": "gamepad"
            })

        return jsonify(response)

    except Exception as e:
        logging.error(f"Professional dashboard error: {str(e)}", exc_info=True)
        return jsonify({
            "success": False,
            "error": "Internal server error",
            "error_code": "SERVER_ERROR"
        }), 500

if __name__ == '__main__':
    init_specializations()
    init_feedback_collection()  # Add this line
    app.run(debug=True)
    app.run(host='0.0.0.0', port=5000, debug=True)