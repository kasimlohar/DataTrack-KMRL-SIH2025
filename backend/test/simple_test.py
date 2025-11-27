import requests
import base64
import time

# Test the performance improvements
def test_performance():
    print("🚀 Testing Performance Improvements")
    print("=" * 60)

    # Read test file
    with open(r"d:\SIH 2025\KMRL Project\DataTrack-KMRL-SIH2025\data\sample-documents\engineering\saction_order.pdf", "rb") as f:
        file_data = base64.b64encode(f.read()).decode()

    base_url = "http://localhost:8001/api/v1"

    # Test OCR
    print("\n🔍 Testing OCR...")
    start = time.time()
    response = requests.post(f"{base_url}/ocr", json={
        "image_base64": file_data,
        "file_type": "pdf"
    })
    ocr_time = (time.time() - start) * 1000

    if response.status_code == 200:
        text = response.json().get("text", "")
        print(f"   ✅ OCR: {ocr_time:.0f}ms ({len(text)} chars)")

        # Test Classification
        print("\n🏷️ Testing Classification...")
        start = time.time()
        response = requests.post(f"{base_url}/classify", json={"text": text[:4000]})
        class_time = (time.time() - start) * 1000

        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ Classification: {class_time:.0f}ms ({data.get('category', 'N/A')})")

            # Test Extraction with short text
            print("\n🔍 Testing Extraction...")
            start = time.time()
            response = requests.post(f"{base_url}/extract", json={
                "text": text[:2000],
                "category": data.get('category')
            })
            extract_time = (time.time() - start) * 1000

            if response.status_code == 200:
                entities = response.json().get('entities', [])
                print(f"   ✅ Extraction: {extract_time:.0f}ms ({len(entities)} entities)")

                # Test Scoring
                print("\n🚨 Testing Priority...")
                start = time.time()
                response = requests.post(f"{base_url}/priority", json={
                    "text": text[:2000],
                    "category": data.get('category'),
                    "entities": {"entities": entities}
                })
                score_time = (time.time() - start) * 1000

                if response.status_code == 200:
                    score = response.json().get('priority_score', 0)
                    print(f"   ✅ Priority: {score_time:.0f}ms (score: {score})")

                    # Test Summary
                    print("\n📝 Testing Summary...")
                    start = time.time()
                    response = requests.post(f"{base_url}/summarize", json={
                        "text": text[:3000],
                        "priority_score": score
                    })
                    summary_time = (time.time() - start) * 1000

                    if response.status_code == 200:
                        summary = response.json().get('summary', '')
                        actions = response.json().get('action_items', [])
                        print(f"   ✅ Summary: {summary_time:.0f}ms ({len(summary)} chars, {len(actions)} actions)")

                        # Final results
                        total = ocr_time + class_time + extract_time + score_time + summary_time
                        print(f"\n🎯 TOTAL: {total:.0f}ms ({total/1000:.1f}s)")
                        print("🎉 All tests completed successfully!")

                        return True
                    else:
                        print(f"   ❌ Summary failed: {response.status_code}")
                else:
                    print(f"   ❌ Priority failed: {response.status_code}")
            else:
                print(f"   ❌ Extraction failed: {response.status_code}")
        else:
            print(f"   ❌ Classification failed: {response.status_code}")
    else:
        print(f"   ❌ OCR failed: {response.status_code}")

    return False

if __name__ == "__main__":
    test_performance()
