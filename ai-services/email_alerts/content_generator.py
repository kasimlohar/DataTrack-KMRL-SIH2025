"""
AI Email Content Generator for KMRL Alert System
Generates email subject and summary using Gemini AI in a single API call
"""

import os
import json
from typing import Dict
import google.generativeai as genai

# Initialize Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    gemini_model = genai.GenerativeModel('gemini-2.5-flash')
    print("[EMAIL-CONTENT] ✅ Gemini configured")
else:
    print("[EMAIL-CONTENT] ⚠️ GEMINI_API_KEY not found. Email content generation will use fallback.")
    gemini_model = None


def generate_email_content(
    classification: str,
    text: str,
    priority_score: int,
    filename: str = "Document"
) -> Dict[str, str]:
    """
    Generate email subject and summary using Gemini AI
    
    Args:
        classification: Document classification category
        text: Extracted/translated text from document
        priority_score: Priority score (0-100)
        filename: Name of the document file
        
    Returns:
        Dictionary with 'subject' and 'summary' keys
    """
    print(f"[EMAIL-CONTENT] Generating email content for classification='{classification}', priority={priority_score}")
    
    # If Gemini model not available, use fallback
    if not gemini_model:
        print("[EMAIL-CONTENT] ⚠️ Gemini model not available, using fallback")
        return _generate_fallback_content(classification, text, filename)
    
    # Trim text to avoid token limits
    text_preview = text[:2000] if text else "No text available"
    
    # Determine urgency level
    urgency = "URGENT" if priority_score >= 70 else "HIGH PRIORITY" if priority_score >= 50 else ""
    
    # Create prompt for Gemini
    prompt = f"""You are an AI assistant for KMRL (Kochi Metro Rail Limited).
Generate an email alert for this document.

Document Type: {classification}
Priority Score: {priority_score}/100
Filename: {filename}
Document Preview: {text_preview}

Generate TWO things in this EXACT JSON format:
{{
    "subject": "Brief subject line (under 60 chars, include urgency if priority >= 50)",
    "summary": "3-4 sentence summary focusing on: what, why it matters, any deadlines/action items"
}}

Guidelines:
- Subject should be concise and actionable
- If priority >= 70, start subject with "URGENT: "
- If priority >= 50, start subject with "HIGH PRIORITY: "
- Summary should be professional and clear
- Mention specific dates, numbers, or deadlines if present in the text
- Keep summary under 150 words

Example for Safety Circular (High Priority):
{{
    "subject": "HIGH PRIORITY: New Safety Protocol - Action by Dec 5",
    "summary": "New emergency evacuation procedures have been issued for all metro stations effective immediately. All station managers must conduct mandatory staff training by December 5, 2025. This update includes revised assembly points and communication protocols during emergencies. Failure to comply may result in operational suspension. Contact Safety Department for training materials and clarification."
}}

Respond ONLY with valid JSON, nothing else."""

    try:
        # Call Gemini API
        print("[EMAIL-CONTENT] 🧠 Calling Gemini API...")
        response = gemini_model.generate_content(prompt)
        
        # Extract text from response
        response_text = response.text if hasattr(response, 'text') else str(response)
        
        # Clean up response (remove markdown code blocks if present)
        response_text = response_text.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]  # Remove ```json
        if response_text.startswith("```"):
            response_text = response_text[3:]  # Remove ```
        if response_text.endswith("```"):
            response_text = response_text[:-3]  # Remove ```
        response_text = response_text.strip()
        
        # Parse JSON
        content = json.loads(response_text)
        
        # Validate response has required keys
        if "subject" not in content or "summary" not in content:
            raise ValueError("Response missing required keys")
        
        print(f"[EMAIL-CONTENT] ✅ Generated subject: '{content['subject'][:50]}...'")
        
        return {
            "subject": content["subject"],
            "summary": content["summary"]
        }
        
    except json.JSONDecodeError as e:
        print(f"[EMAIL-CONTENT] ⚠️ JSON parsing failed: {e}")
        print(f"[EMAIL-CONTENT] Response was: {response_text[:200]}")
        return _generate_fallback_content(classification, text, filename)
        
    except Exception as e:
        print(f"[EMAIL-CONTENT] ⚠️ Gemini API failed: {e}")
        return _generate_fallback_content(classification, text, filename)


def _generate_fallback_content(classification: str, text: str, filename: str) -> Dict[str, str]:
    """
    Fallback content generation when AI is unavailable
    """
    print("[EMAIL-CONTENT] Using fallback content generation")
    
    # Extract first 300 characters as summary
    summary = text[:300].strip() if text else "Please review the attached document for details."
    if len(text) > 300:
        summary += "..."
    
    return {
        "subject": f"{classification} - {filename}",
        "summary": summary
    }
