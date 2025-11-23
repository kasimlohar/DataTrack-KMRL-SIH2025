"""
Alert Email Sending Service for KMRL
Handles email composition and sending for high-priority document alerts
"""

import resend
import os
from typing import List, Optional
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables
env_path = Path(__file__).parent.parent / '.env'
load_dotenv(dotenv_path=env_path)

# Initialize Resend
resend.api_key = os.getenv("RESEND_API_KEY")
if not resend.api_key:
    print("[ALERT-EMAIL] ⚠️ RESEND_API_KEY not set. Email alerts will fail.")


def send_alert_email(
    recipients: List[str],
    subject: str,
    summary: str,
    classification: str,
    filename: str,
    uploaded_by: str,
    uploaded_by_department: str,
    priority_score: int,
    file_content: Optional[bytes] = None,
    file_size: Optional[int] = None,
    s3_url: Optional[str] = None
) -> dict:
    """
    Send alert email to specified recipients
    
    Args:
        recipients: List of email addresses
        subject: Email subject line
        summary: AI-generated summary of document
        classification: Document classification
        filename: Name of the document
        uploaded_by: Email of uploader
        uploaded_by_department: Department of uploader
        priority_score: Priority score (0-100)
        file_content: Binary content of file (for attachments)
        file_size: Size of file in bytes
        s3_url: S3 URL (sent instead of attachment if file > 10MB)
        
    Returns:
        Response from Resend API
    """
    print(f"[ALERT-EMAIL] 📧 Preparing to send alert to {len(recipients)} recipient(s)")
    print(f"[ALERT-EMAIL] Subject: {subject}")
    print(f"[ALERT-EMAIL] Recipients: {recipients}")
    
    if not resend.api_key:
        print("[ALERT-EMAIL] ❌ Cannot send email - RESEND_API_KEY not set")
        return {"error": "RESEND_API_KEY not configured"}
    
    # Determine if we should attach file or send link
    attach_file = False
    if file_content and file_size:
        # Only attach if file is under 10MB (Resend limit is 40MB, but we'll be conservative)
        if file_size < 10 * 1024 * 1024:  # 10MB
            attach_file = True
            print(f"[ALERT-EMAIL] 📎 Attaching file ({file_size / (1024 * 1024):.2f} MB)")
        else:
            print(f"[ALERT-EMAIL] 🔗 File too large ({file_size / (1024 * 1024):.2f} MB), sending S3 link instead")
    
    # Build HTML email
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
            <h1 style="color: white; margin: 0;">KMRL Alert System</h1>
        </div>
        
        <div style="padding: 30px; background-color: #f9fafb;">
            <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin-bottom: 20px;">
                <p style="margin: 0; color: #92400e; font-weight: bold;">⚠️ HIGH PRIORITY DOCUMENT</p>
                <p style="margin: 5px 0 0 0; color: #92400e;">Priority Score: {priority_score}/100</p>
            </div>
            
            <h2 style="color: #1f2937; margin-top: 0;">Document Summary</h2>
            <p style="color: #4b5563; line-height: 1.6;">{summary}</p>
            
            <div style="background-color: white; padding: 20px; border-radius: 8px; margin-top: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <h3 style="color: #1f2937; margin-top: 0;">Document Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Classification:</td>
                        <td style="padding: 8px 0; color: #1f2937;">{classification}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Filename:</td>
                        <td style="padding: 8px 0; color: #1f2937;">{filename}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Uploaded by:</td>
                        <td style="padding: 8px 0; color: #1f2937;">{uploaded_by}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #6b7280; font-weight: bold;">Department:</td>
                        <td style="padding: 8px 0; color: #1f2937;">{uploaded_by_department}</td>
                    </tr>
                </table>
            </div>
            
            {"" if attach_file else f'''
            <div style="margin-top: 20px;">
                <a href="{s3_url}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                    📄 View Document
                </a>
            </div>
            ''' if s3_url else ""}
            
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
                This is an automated alert from the KMRL Document Management System. Please review the document and take necessary action.
            </p>
        </div>
        
        <div style="background-color: #1f2937; padding: 20px; text-align: center;">
            <p style="color: #9ca3af; margin: 0; font-size: 12px;">
                Kochi Metro Rail Limited - Secure Document Management
            </p>
        </div>
    </div>
    """
    
    # Build plain text version
    text_body = f"""KMRL ALERT SYSTEM
HIGH PRIORITY DOCUMENT
Priority Score: {priority_score}/100

Document Summary:
{summary}

Document Details:
- Classification: {classification}
- Filename: {filename}
- Uploaded by: {uploaded_by}
- Department: {uploaded_by_department}

{"Document attached to this email." if attach_file else f"View document: {s3_url}" if s3_url else ""}

---
This is an automated alert from the KMRL Document Management System.
Please review the document and take necessary action.

Kochi Metro Rail Limited - Secure Document Management
"""
    
    # Prepare email payload
    email_payload = {
        "from": "KMRL Alerts <alerts@lohokane.in>",
        "to": recipients,
        "subject": subject,
        "html": html_body,
        "text": text_body,
    }
    
    # Add attachment if file is small enough
    if attach_file and file_content:
        email_payload["attachments"] = [{
            "filename": filename,
            "content": list(file_content)  # Resend expects list of bytes
        }]
    
    try:
        print("[ALERT-EMAIL] 🚀 Sending email via Resend...")
        response = resend.Emails.send(email_payload)
        print(f"[ALERT-EMAIL] ✅ Email sent successfully: {response}")
        return response
        
    except Exception as e:
        print(f"[ALERT-EMAIL] ❌ Failed to send email: {e}")
        return {"error": str(e)}


def get_test_recipients() -> List[str]:
    """
    Get test recipient email addresses
    For production, this would query the Supabase users table
    """
    # Hardcoded for testing
    return ["lohokanehimanshu@gmail.com"]


def get_department_emails(departments: List[str], use_test_mode: bool = True) -> List[str]:
    """
    Get email addresses for users in specified departments
    
    Args:
        departments: List of department codes
        use_test_mode: If True, returns hardcoded test email. Set to False for production.
        
    Returns:
        List of email addresses
    """
    print(f"[ALERT-EMAIL] 📋 Getting emails for departments: {departments}")
    
    # TEST MODE: Return hardcoded email for safe testing
    if use_test_mode:
        print(f"[ALERT-EMAIL] ⚠️ TEST MODE - Using hardcoded recipient")
        emails = get_test_recipients()
        print(f"[ALERT-EMAIL] ✅ Found {len(emails)} recipient(s)")
        return emails
    
    # PRODUCTION MODE: Query Supabase for actual user emails
    try:
        import sys
        from pathlib import Path
        sys.path.append(str(Path(__file__).parent.parent / "src"))
        
        from db.supabase_client import supabase_client
        
        print(f"[ALERT-EMAIL] 🔍 Querying Supabase for users in departments: {departments}")
        
        # Query users table for emails matching the departments
        # SQL: SELECT email FROM users WHERE department IN ('operations', 'engineering', ...)
        response = supabase_client.client.table('users').select('email').in_('department', departments).execute()
        
        if response.data:
            emails = [user['email'] for user in response.data if user.get('email')]
            emails = list(set(emails))  # Remove duplicates
            print(f"[ALERT-EMAIL] ✅ Found {len(emails)} recipient(s) from Supabase")
            return emails
        else:
            print(f"[ALERT-EMAIL] ⚠️ No users found in Supabase for departments: {departments}")
            return []
            
    except Exception as e:
        print(f"[ALERT-EMAIL] ❌ Failed to query Supabase: {e}")
        print(f"[ALERT-EMAIL] Falling back to test mode")
        return get_test_recipients()
