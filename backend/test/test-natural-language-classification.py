"""
Test Google Cloud Natural Language API classification.
"""

import asyncio
import httpx
import json
import time


async def test_natural_language_classification():
    """Test the new Natural Language API classification."""

    # Test documents
    test_documents = [
        {
            "name": "Safety Report",
            "text": "Emergency evacuation drill conducted at Aluva metro station. All safety protocols followed successfully. No incidents reported. Emergency response time: 3 minutes. Safety inspector verified all emergency exits were functional."
        },
        {
            "name": "Financial Invoice",
            "text": "Invoice #INV-2024-1234 for metro rail maintenance equipment. Amount: ₹15,50,000. Due date: 30th November 2024. Vendor: Metro Tech Solutions Pvt Ltd. Payment terms: Net 30 days. Tax ID: 24AABCT1332L1Z4."
        },
        {
            "name": "Engineering Specification",
            "text": "Technical specification for new escalator installation at Kacheripady station. Model: Otis Gen2-ReN. Capacity: 13,500 passengers/hour. Installation scheduled for December 2024. Power requirements: 380V, 3-phase. Safety features include emergency stop buttons and sensors."
        },
        {
            "name": "HR Policy Document",
            "text": "Updated employee leave policy effective January 2025. Annual leave: 21 days. Sick leave: 12 days. Maternity leave: 180 days. Paternity leave: 15 days. All leave applications must be submitted through the HR portal with supervisor approval."
        },
        {
            "name": "Maintenance Record",
            "text": "Routine maintenance completed on Train Set MS-001. Brake system inspection passed. Motor performance within normal parameters. Next scheduled maintenance: 15th December 2024. Odometer reading: 125,450 km. No defects found."
        },
        {
            "name": "Legal Contract",
            "text": "Service agreement between KMRL and Metro Infrastructure Ltd. Contract value: ₹2.5 crores. Duration: 3 years. Scope includes civil works, electrical installations, and project management. Legal review completed. Signatures required from both parties."
        }
    ]

    base_url = "http://localhost:8001"

    print("🧪 Testing Google Cloud Natural Language Classification API\\n")
    print("="*80)

    async with httpx.AsyncClient(timeout=30.0) as client:
        # Test 1: Individual classifications
        print("\\n📊 TEST 1: Individual Document Classification")
        print("-" * 50)

        for i, doc in enumerate(test_documents, 1):
            print(f"\\n{i}. Testing: {doc['name']}")
            print(f"   📝 Text: {doc['text'][:80]}...")

            # Test Natural Language API
            start_time = time.time()

            try:
                response = await client.post(
                    f"{base_url}/api/v1/classify",
                    json={
                        "text": doc["text"],
                        "include_reasoning": True,
                        "language_hint": "en"
                    }
                )

                if response.status_code == 200:
                    result = response.json()
                    elapsed = (time.time() - start_time) * 1000

                    print(f"   ✅ Category: {result['data']['category']}")
                    print(f"   📊 Confidence: {result['data']['confidence']:.1%}")
                    print(f"   🔍 API Provider: {result['data']['api_provider']}")
                    print(f"   ⏱️  Processing Time: {elapsed:.0f}ms")

                    if result['data'].get('sentiment_score') is not None:
                        sentiment = result['data']['sentiment_score']
                        sentiment_label = "Positive" if sentiment > 0.1 else "Negative" if sentiment < -0.1 else "Neutral"
                        print(f"   😊 Sentiment: {sentiment:.2f} ({sentiment_label})")

                    if result['data'].get('subcategory'):
                        print(f"   📂 Subcategory: {result['data']['subcategory']}")

                    if result['data'].get('keywords_found'):
                        keywords = ", ".join(result['data']['keywords_found'][:5])
                        print(f"   🔑 Keywords: {keywords}")

                else:
                    print(f"   ❌ Error: {response.status_code} - {response.text}")

            except Exception as e:
                print(f"   ❌ Exception: {e}")

        # Test 2: API Comparison
        print("\\n\\n🔬 TEST 2: API Comparison (Natural Language vs Gemini)")
        print("-" * 60)

        comparison_text = "Critical safety violation detected during station inspection. Immediate corrective action required. Fire safety systems need urgent maintenance. Platform barriers malfunctioning."

        try:
            print(f"📝 Test text: {comparison_text[:60]}...")

            response = await client.post(
                f"{base_url}/api/v1/classify/compare",
                json={
                    "text": comparison_text,
                    "include_reasoning": True
                }
            )

            if response.status_code == 200:
                result = response.json()
                comparison = result['data']['comparison']
                recommendation = result['data']['recommendation']

                print("\\n📊 Comparison Results:")

                for api_name, api_result in comparison.items():
                    print(f"\\n   {api_name.upper().replace('_', ' ')}:")
                    print(f"   └─ Category: {api_result['category']}")
                    print(f"   └─ Confidence: {api_result['confidence']:.1%}")
                    print(f"   └─ Provider: {api_result['api_provider']}")
                    if api_result.get('sentiment_score'):
                        print(f"   └─ Sentiment: {api_result['sentiment_score']:.2f}")

                print(f"\\n🏆 Recommended API: {recommendation['recommended']}")
                print(f"📝 Reason: {recommendation['reason']}")

            else:
                print(f"❌ Comparison failed: {response.status_code} - {response.text}")

        except Exception as e:
            print(f"❌ Comparison exception: {e}")

        # Test 3: Batch Classification
        print("\\n\\n📦 TEST 3: Batch Classification")
        print("-" * 40)

        batch_texts = [doc["text"] for doc in test_documents[:3]]  # Test with first 3 documents

        try:
            print(f"Processing {len(batch_texts)} documents in batch...")
            start_time = time.time()

            response = await client.post(
                f"{base_url}/api/v1/classify/batch",
                params={
                    "use_primary_api": True,
                    "parallel": True
                },
                json=batch_texts
            )

            elapsed = (time.time() - start_time) * 1000

            if response.status_code == 200:
                result = response.json()
                batch_data = result['data']

                print(f"✅ Batch completed in {elapsed:.0f}ms")
                print(f"📊 Results: {batch_data['success_count']}/{batch_data['total']} successful")
                print(f"❌ Failed: {batch_data['failed_count']}")

                print("\\n📋 Individual Results:")
                for i, batch_result in enumerate(batch_data['results'][:3], 1):
                    if not isinstance(batch_result, dict):
                        continue
                    print(f"   {i}. {batch_result.get('category', 'ERROR')} ({batch_result.get('confidence', 0):.1%})")

            else:
                print(f"❌ Batch processing failed: {response.status_code} - {response.text}")

        except Exception as e:
            print(f"❌ Batch processing exception: {e}")

        # Test 4: Health Check
        print("\\n\\n🏥 TEST 4: Health Check")
        print("-" * 30)

        try:
            response = await client.get(f"{base_url}/health")

            if response.status_code == 200:
                result = response.json()
                health_data = result['data']

                print(f"🟢 Service Status: {health_data['status']}")
                print(f"⏱️  Uptime: {health_data['uptime_seconds']:.1f} seconds")
                print(f"🔢 Version: {health_data['version']}")

                print("\\n🔌 Service Health:")
                for service, status in health_data['services'].items():
                    status_emoji = "✅" if status == "healthy" else "⚠️" if status == "disabled" else "❌"
                    print(f"   {status_emoji} {service.replace('_', ' ').title()}: {status}")

            else:
                print(f"❌ Health check failed: {response.status_code}")

        except Exception as e:
            print(f"❌ Health check exception: {e}")

    print("\\n" + "="*80)
    print("🎉 Testing completed!")
    print("\\nNext steps:")
    print("1. Verify Google Cloud credentials are set up")
    print("2. Check that Natural Language API is enabled in your project")
    print("3. Monitor classification accuracy and performance")
    print("4. Configure fallback settings as needed")


if __name__ == "__main__":
    asyncio.run(test_natural_language_classification())
