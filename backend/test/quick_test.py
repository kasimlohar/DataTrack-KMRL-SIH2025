#!/usr/bin/env python3
"""
Quick test to debug the performance issues
"""
import asyncio
import sys
import os
import time

# Add the src directory to path
current_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.dirname(current_dir)
src_dir = os.path.join(backend_dir, 'src')
sys.path.insert(0, src_dir)

from services.extractor import ExtractorService
from services.scorer import ScorerService

async def test_extractor():
    """Test extractor with short text"""
    print("🔍 Testing Extractor Service...")

    extractor = ExtractorService()

    # Simple test text
    test_text = """
    Document: Safety Inspection Report
    Date: 2024-11-27
    Location: Metro Station Platform 1
    Inspector: John Doe
    Priority: High
    Findings: Emergency exit blocked
    Action Required: Immediate clearance needed
    """

    try:
        start_time = time.time()
        result = await asyncio.wait_for(
            extractor.extract(test_text, category="SAFETY"),
            timeout=15.0
        )
        duration = (time.time() - start_time) * 1000
        print(f"   ✅ Extractor completed in {duration:.2f}ms")
        print(f"   📊 Found {len(result.get('entities', []))} entities")
        return True

    except asyncio.TimeoutError:
        print("   ❌ Extractor timed out after 15s")
        return False

    except Exception as e:
        print(f"   ❌ Extractor failed: {e}")
        return False

async def test_scorer():
    """Test scorer with short text"""
    print("🚨 Testing Scorer Service...")

    scorer = ScorerService()

    # Simple test text
    test_text = """
    Document: Safety Inspection Report
    Date: 2024-11-27
    Location: Metro Station Platform 1
    Priority: High
    Findings: Emergency exit blocked
    Action Required: Immediate clearance needed
    """

    entities = {
        "entities": [
            {"type": "URGENCY", "text": "immediate", "confidence": 0.9},
            {"type": "SAFETY", "text": "emergency exit blocked", "confidence": 0.95}
        ]
    }

    try:
        start_time = time.time()
        result = await asyncio.wait_for(
            scorer.score(test_text, category="SAFETY", entities=entities),
            timeout=15.0
        )
        duration = (time.time() - start_time) * 1000
        print(f"   ✅ Scorer completed in {duration:.2f}ms")
        print(f"   📊 Priority score: {result.get('priority_score', 'N/A')}")
        return True

    except asyncio.TimeoutError:
        print("   ❌ Scorer timed out after 15s")
        return False

    except Exception as e:
        print(f"   ❌ Scorer failed: {e}")
        return False

async def main():
    print("🧪 Quick Component Test")
    print("=" * 50)

    extractor_ok = await test_extractor()
    scorer_ok = await test_scorer()

    print("\n📊 Test Results:")
    print(f"   Extractor: {'✅' if extractor_ok else '❌'}")
    print(f"   Scorer: {'✅' if scorer_ok else '❌'}")

    if extractor_ok and scorer_ok:
        print("\n🎉 All components working! Issue might be with large text or specific document.")
    else:
        print("\n🚨 Components have issues that need fixing.")

if __name__ == "__main__":
    asyncio.run(main())
