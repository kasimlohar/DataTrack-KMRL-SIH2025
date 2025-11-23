import resend
import os
from dotenv import load_dotenv
from pathlib import Path

# Load .env file from ai-services directory
env_path = Path(__file__).parent.parent / '.env'
load_dotenv(dotenv_path=env_path)

resend.api_key = os.getenv("RESEND_API_KEY")
if not resend.api_key:
    raise ValueError("RESEND_API_KEY environment variable is not set")

# Read the file
file_path = "D:\\HIMANSHU\\Hackathon\\SIH\\Kasim\\DataTrack-KMRL-SIH2025\\sample_documents\\image.png"
with open(file_path, "rb") as f:
    file_content = list(f.read())

# Auto-detect filename from path
filename = os.path.basename(file_path)

# Your actual data
ai_summary = "This document outlines critical safety procedures for the Engineering & Operations department. Key points include updated maintenance protocols, new equipment handling guidelines, and compliance requirements for Q4 2024."
department = "Engineering & Operations"
category = "Safety & Compliance"
uploaded_by = "lohokanehimanshu@gmail.com"
dept_uploaded_by = "Safety"
date = "23/11/2025"

r = resend.Emails.send({
     "from": "KMRL Alerts <alerts_kmrl@lohokane.in>",
     "to": ["omkarlohokane@gmail.com"],
     "reply_to": "lohokanehimanshu@gmail.com",
     "subject": f"Safety Document - {department}",
     "html": f"""
     <p>Hi Team,</p>
     
     <p>A new document has been uploaded that requires your attention.</p>
     
     <h3>AI-Generated Summary:</h3>
     <p>{ai_summary}</p>
     
     <h3>Document Details:</h3>
     <p><strong>Department:</strong> {department}<br>
     <strong>Category:</strong> {category}<br>
     <strong>Uploaded by:</strong> {uploaded_by}<br>
     <strong>Dept uploaded by:</strong> {dept_uploaded_by}<br>
     <strong>Date:</strong> {date}</p>
     
     <p>Please review the attached document and take necessary action.</p>
     
     <p>Best regards,<br>
     KMRL Alert System</p>
     """,
     "text": f"""Hi Team,

A new document has been uploaded that requires your attention.

AI-Generated Summary:
{ai_summary}

Document Details:
- Department: {department}
- Category: {category}
- Uploaded by: {uploaded_by}
- Dept uploaded by: {dept_uploaded_by}
- Date: {date}

Please review the attached document and take necessary action.

Best regards,
KMRL Alert System""",
     "attachments": [{
       "filename": filename,
       "content": file_content
     }]
   })

print(r)