"""
Alert API Endpoints for KMRL Alert System
10-second countdown before auto-sending alerts
"""

from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import List, Optional, Dict
import asyncio
import time

router = APIRouter(prefix="/api/alerts", tags=["alerts"])

# In-memory storage for pending alerts with countdown timers
pending_alerts: Dict[str, dict] = {}
cancelled_alerts: set = set()


@router.get("/pending")
async def get_all_pending_alerts():
    """Get all pending alerts with countdown status.
    
    IMPORTANT: First poll from frontend triggers countdown start.
    This ensures user sees dialog before countdown begins.
    """
    current_time = time.time()
    active_alerts = []
    
    for alert_id, alert_data in list(pending_alerts.items()):
        if alert_id in cancelled_alerts:
            continue
        
        # START COUNTDOWN on first poll (frontend confirmed dialog is open)
        if not alert_data.get("countdown_started", False):
            print(f"[ALERT-API] ✅ Frontend polled - starting countdown for {alert_id}")
            alert_data["countdown_started"] = True
            alert_data["expires_at"] = current_time + 16  # Full 16 seconds from NOW
            
        time_remaining = max(0, int(alert_data["expires_at"] - current_time))
        
        if time_remaining > 0:
            active_alerts.append({
                "alert_id": alert_id,
                "priority_score": alert_data["priority_score"],
                "classification": alert_data["classification"],
                "filename": alert_data["filename"],
                "uploaded_by": alert_data["uploaded_by"],
                "target_departments": alert_data["target_departments"],
                "ai_subject": alert_data["ai_subject"],
                "ai_summary": alert_data["ai_summary"],
                "recipient_count": alert_data["recipient_count"],
                "time_remaining": time_remaining,
            })
    
    return {
        "success": True,
        "data": {
            "pending_count": len(active_alerts),
            "alerts": active_alerts
        }
    }


@router.post("/cancel/{alert_id}")
async def cancel_alert(alert_id: str):
    """Cancel a pending alert before it sends"""
    if alert_id not in pending_alerts:
        raise HTTPException(status_code=404, detail="Alert not found or already sent")
    
    # Mark as cancelled
    cancelled_alerts.add(alert_id)
    
    print(f"[ALERT-API] ⚠️ Alert {alert_id} cancelled by user")
    
    return {
        "success": True,
        "message": f"Alert {alert_id} cancelled successfully"
    }


@router.delete("/cleanup")
async def cleanup_expired():
    """Clean up expired alerts (called periodically by frontend or cron)"""
    current_time = time.time()
    cleaned = 0
    
    for alert_id in list(pending_alerts.keys()):
        if pending_alerts[alert_id]["expires_at"] < current_time:
            del pending_alerts[alert_id]
            cleaned += 1
    
    # Clean up old cancelled alerts
    for alert_id in list(cancelled_alerts):
        if alert_id not in pending_alerts:
            cancelled_alerts.discard(alert_id)
    
    return {
        "success": True,
        "message": f"Cleaned up {cleaned} expired alerts"
    }
