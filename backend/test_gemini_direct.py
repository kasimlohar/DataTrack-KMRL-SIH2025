#!/usr/bin/env python3
"""
Direct test of Gemini client to isolate the issue.
"""

import asyncio
import sys
import os

# Add the src directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from src.models.gemini_client import get_gemini_client

async def test_gemini_direct():
    """Test Gemini client directly with simple prompts."""
    
    print("🤖 Testing Gemini Client Directly\n")
    
    try:
        # Get the Gemini client (not async)
        client = get_gemini_client()
        print("✅ Gemini client initialized successfully")
        
        # Test with very simple, safe prompts
        test_prompts = [
            "Hello, how are you?",
            "What is 2 + 2?",
            "Please say 'test successful'.",
            "Respond with: OK",
            "Hello world"
        ]
        
        for i, prompt in enumerate(test_prompts, 1):
            print(f"\n🔍 Test {i}: '{prompt}'")
            
            try:
                # Generate response with simple settings
                response = await client.generate_text(
                    prompt=prompt,
                    temperature=0.1,
                    max_tokens=100,
                    timeout=10
                )
                
                print(f"   ✅ Response: '{response[:200]}...' " if len(response) > 200 else f"   ✅ Response: '{response}'")
                
                # If we get a valid response, test is successful
                if response and len(response) > 5:
                    print("   🎉 Gemini client is working!")
                    break
                    
            except Exception as e:
                print(f"   ❌ Error: {e}")
        
    except Exception as e:
        print(f"❌ Failed to initialize Gemini client: {e}")
        return False
    
    print("\n🏁 Gemini direct test completed")
    return True

if __name__ == "__main__":
    asyncio.run(test_gemini_direct())