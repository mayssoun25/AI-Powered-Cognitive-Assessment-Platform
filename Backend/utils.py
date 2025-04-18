import smtplib
from email.mime.text import MIMEText
from config import Config

def send_reset_email(to_email, token):
    subject = "Réinitialisation de mot de passe"
    reset_link = f"http://localhost:5000/reset-password?token={token}"
    html_content = f'''
        <h2>Réinitialiser votre mot de passe</h2>
        <p>Cliquez sur le lien ci-dessous pour réinitialiser votre mot de passe:</p>
        <a href="{reset_link}">Réinitialiser le mot de passe</a>
    '''

    msg = MIMEText(html_content, "html")
    msg['Subject'] = subject
    msg['From'] = Config.MAIL_USERNAME
    msg['To'] = to_email

    try:
        with smtplib.SMTP_SSL(Config.MAIL_SERVER, Config.MAIL_PORT) as server:
            server.login(Config.MAIL_USERNAME, Config.MAIL_PASSWORD)
            server.send_message(msg)
            print("Email envoyé avec succès à", to_email)
    except Exception as e:
        print("Erreur lors de l'envoi de l'e-mail:", e)
localhost = 'localhost'
port = 5000