import requests
import base64
import json
import time

def test_document_processing():
    """Test the document processing endpoints with a small file"""

    # Read a small test file
    file_path = r"d:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\data\sample-documents\engineering\saction_order.pdf"

    with open(file_path, "rb") as f:
        file_data = f.read()

    # Encode to base64
    encoded_file = base64.b64encode(file_data).decode()

    print(f"🧪 Testing with file: {file_path}")
    print(f"📁 File size: {len(file_data)} bytes")

    base_url = "http://localhost:8001"

    # Test 1: OCR
    print("\n🔍 Testing OCR...")
    start_time = time.time()

    ocr_response = requests.post(f"{base_url}/ocr", json={
        "file_data": encoded_file,
        "file_name": "saction_order.pdf"
    })

    if ocr_response.status_code == 200:
        ocr_duration = (time.time() - start_time) * 1000
        ocr_data = ocr_response.json()
        text = ocr_data.get("text", "")
        print(f"   ✅ OCR completed in {ocr_duration:.2f}ms")
        print(f"   📝 Text length: {len(text)} chars")
        print(f"   🔤 First 100 chars: {text[:100]}...")

        # Test 2: Classification
        print("\n🏷️ Testing Classification...")
        start_time = time.time()

        class_response = requests.post(f"{base_url}/classify", json={
            "text": text[:4000]  # Limit text length
        })

        if class_response.status_code == 200:
            class_duration = (time.time() - start_time) * 1000
            class_data = class_response.json()
            print(f"   ✅ Classification completed in {class_duration:.2f}ms")
            print(f"   🏷️ Category: {class_data.get('category', 'N/A')}")
            print(f"   📊 Confidence: {class_data.get('confidence', 'N/A')}")

            # Test 3: Entity Extraction (with shorter text)
            print("\n🔍 Testing Entity Extraction...")
            start_time = time.time()

            extract_response = requests.post(f"{base_url}/extract", json={
                "text": text[:2000],  # Even shorter text
                "category": class_data.get('category')
            })

            if extract_response.status_code == 200:
                extract_duration = (time.time() - start_time) * 1000
                extract_data = extract_response.json()
                entities = extract_data.get('entities', [])
                print(f"   ✅ Extraction completed in {extract_duration:.2f}ms")
                print(f"   🔍 Found {len(entities)} entities")

                # Test 4: Priority Scoring (with shorter text)
                print("\n🚨 Testing Priority Scoring...")
                start_time = time.time()

                score_response = requests.post(f"{base_url}/score", json={
                    "text": text[:2000],  # Shorter text
                    "category": class_data.get('category'),
                    "entities": extract_data
                })

                if score_response.status_code == 200:
                    score_duration = (time.time() - start_time) * 1000
                    score_data = score_response.json()
                    print(f"   ✅ Scoring completed in {score_duration:.2f}ms")
                    print(f"   🚨 Priority: {score_data.get('priority_score', 'N/A')}")

                    # Test 5: Summarization
                    print("\n📝 Testing Summarization...")
                    start_time = time.time()

                    summary_response = requests.post(f"{base_url}/summarize", json={
                        "text": text[:3000],  # Shorter text for summary
                        "priority_score": score_data.get('priority_score', 5)
                    })

                    if summary_response.status_code == 200:
                        summary_duration = (time.time() - start_time) * 1000
                        summary_data = summary_response.json()
                        summary_text = summary_data.get('summary', '')
                        print(f"   ✅ Summarization completed in {summary_duration:.2f}ms")
                        print(f"   📝 Summary length: {len(summary_text)} chars")
                        print(f"   📋 Action items: {len(summary_data.get('action_items', []))}")

                        # Summary
                        print("\n🎯 PERFORMANCE SUMMARY:")
                        print(f"   📄 OCR: {ocr_duration:.2f}ms")
                        print(f"   🏷️ Classification: {class_duration:.2f}ms")
                        print(f"   🔍 Entity Extraction: {extract_duration:.2f}ms")
                        print(f"   🚨 Priority Scoring: {score_duration:.2f}ms")
                        print(f"   📝 Summarization: {summary_duration:.2f}ms")
                        total_duration = ocr_duration + class_duration + extract_duration + score_duration + summary_duration
                        print(f"   🏆 TOTAL: {total_duration:.2f}ms ({total_duration/1000:.2f}s)")

                        return True
                    else:
                        print(f"   ❌ Summarization failed: {summary_response.status_code} - {summary_response.text}")
                else:
                    print(f"   ❌ Scoring failed: {score_response.status_code} - {score_response.text}")
            else:
                print(f"   ❌ Extraction failed: {extract_response.status_code} - {extract_response.text}")
        else:
            print(f"   ❌ Classification failed: {class_response.status_code} - {class_response.text}")
    else:
        print(f"   ❌ OCR failed: {ocr_response.status_code} - {ocr_response.text}")

    return False

if __name__ == "__main__":
    print("🚀 Testing Performance Improvements")
    print("=" * 60)

    success = test_document_processing()

    if success:
        print("\n🎉 All tests passed! Performance improvements are working.")
    else:
        print("\n🚨 Some tests failed. Check the logs for details.")
