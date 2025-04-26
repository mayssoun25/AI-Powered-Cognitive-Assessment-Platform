import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from config import Config
import logging
from typing import Tuple

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def send_reset_email(to_email: str, token: str) -> Tuple[bool, str]:
    """
    Send password reset email using SMTP
    
    Args:
        to_email: Recipient email address
        token: Password reset token
        
    Returns:
        Tuple: (success status, message)
    """
    try:
        # Email content configuration
        subject = "Password Reset Request"
        reset_link = f"{Config.FRONTEND_URL}/reset-password?token={token}"
        
        # Create message
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = Config.MAIL_DEFAULT_SENDER
        msg['To'] = to_email
        
        # Text version
        text = f"""Password Reset Request\n\n
        To reset your password, visit this link:\n
        {reset_link}\n\n
        This link will expire in 1 hour."""
        
        # HTML version
        html = f"""<html>
            <body>
                <h2>Password Reset</h2>
                <p>Click the link below to reset your password:</p>
                <a href="{reset_link}">Reset Password</a>
                <p>This link will expire in 1 hour.</p>
            </body>
        </html>"""
        
        # Attach both versions
        msg.attach(MIMEText(text, 'plain'))
        msg.attach(MIMEText(html, 'html'))
        
        # Debugging - Print the email content
        logger.debug(f"Attempting to send email to {to_email}")
        logger.debug(f"Reset link: {reset_link}")
        
        # SMTP Configuration
        if Config.MAIL_USE_SSL:
            server = smtplib.SMTP_SSL(Config.MAIL_SERVER, Config.MAIL_PORT)
        else:
            server = smtplib.SMTP(Config.MAIL_SERVER, Config.MAIL_PORT)
            if Config.MAIL_USE_TLS:
                server.starttls()
        
        server.login(Config.MAIL_USERNAME, Config.MAIL_PASSWORD)
        server.sendmail(Config.MAIL_DEFAULT_SENDER, to_email, msg.as_string())
        server.quit()
        
        logger.info(f"Password reset email sent to {to_email}")
        return True, "Email sent successfully"
        
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {str(e)}")
        return False, str(e)