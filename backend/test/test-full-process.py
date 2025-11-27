#!/usr/bin/env python3
"""
Test Script for DataTrack AI Service - Full Document Processing
================================================================
This script tests the full document processing pipeline (/api/v1/process endpoint).

Usage:
    python test-full-process.py [optional_pdf_path]

If no PDF path is provided, it will automatically select the first PDF
from the sample-documents folder.
"""

import os
import sys
import json
import base64
import glob
import time
from pathlib import Path

# Try to import requests, fall back to httpx if available
try:
    import requests
    HTTP_CLIENT = "requests"
except ImportError:
    try:
        import httpx
        HTTP_CLIENT = "httpx"
    except ImportError:
        print("❌ Error: Neither 'requests' nor 'httpx' is installed.")
        print("   Install with: pip install requests")
        sys.exit(1)


# Configuration
API_BASE_URL = "http://localhost:8001"
PROCESS_ENDPOINT = f"{API_BASE_URL}/api/v1/process"
TIMEOUT_SECONDS = 180  # 3 minutes for full processing

# Get the project root directory
SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parent
SAMPLE_DOCS_DIR = PROJECT_ROOT / "data" / "sample-documents"


def find_pdf_files(directory: Path) -> list[Path]:
    """
    Find all PDF files in the given directory and subdirectories.

    Args:
        directory: Path to search for PDFs

    Returns:
        List of PDF file paths
    """
    pdf_patterns = [
        str(directory / "**" / "*.pdf"),
        str(directory / "*.pdf"),
    ]

    pdf_files = []
    for pattern in pdf_patterns:
        pdf_files.extend(glob.glob(pattern, recursive=True))

    # Remove duplicates and convert to Path objects
    pdf_files = list(set(pdf_files))
    pdf_files = [Path(f) for f in pdf_files]

    # Sort by file size (smaller first for faster testing)
    pdf_files.sort(key=lambda f: f.stat().st_size)

    return pdf_files


def read_file_as_base64(file_path: Path) -> str:
    """
    Read a file and convert it to Base64 string.

    Args:
        file_path: Path to the file

    Returns:
        Base64 encoded string

    Raises:
        FileNotFoundError: If file doesn't exist
        IOError: If file can't be read
    """
    if not file_path.exists():
        raise FileNotFoundError(f"File not found: {file_path}")

    with open(file_path, "rb") as f:
        file_bytes = f.read()

    return base64.b64encode(file_bytes).decode("utf-8")


def send_process_request(
    document_id: str,
    image_base64: str,
    file_type: str = "pdf",
    processing_mode: str = "full",
    metadata: dict = None
) -> dict:
    """
    Send a document processing request to the API.

    Args:
        document_id: Unique document identifier
        image_base64: Base64 encoded document
        file_type: Type of file (pdf, png, jpg, etc.)
        processing_mode: Processing mode (full, classify_only, etc.)
        metadata: Optional metadata dict

    Returns:
        API response as dict

    Raises:
        ConnectionError: If can't connect to API
        Exception: For other errors
    """
    payload = {
        "document_id": document_id,
        "text": "",
        "image_base64": image_base64,
        "file_url": "",
        "file_type": file_type,
        "processing_mode": processing_mode,
        "callback_url": "",
        "metadata": metadata or {}
    }

    headers = {
        "Content-Type": "application/json"
    }

    print(f"📤 Sending request to: {PROCESS_ENDPOINT}")
    print(f"   Document ID: {document_id}")
    print(f"   File Type: {file_type}")
    print(f"   Processing Mode: {processing_mode}")
    print(f"   Payload Size: {len(json.dumps(payload)) / 1024:.2f} KB")
    print()

    start_time = time.time()

    if HTTP_CLIENT == "requests":
        response = requests.post(
            PROCESS_ENDPOINT,
            json=payload,
            headers=headers,
            timeout=TIMEOUT_SECONDS
        )
        response_json = response.json()
        status_code = response.status_code
    else:  # httpx
        with httpx.Client(timeout=TIMEOUT_SECONDS) as client:
            response = client.post(
                PROCESS_ENDPOINT,
                json=payload,
                headers=headers
            )
            response_json = response.json()
            status_code = response.status_code

    elapsed_time = time.time() - start_time

    print(f"⏱️  Response received in {elapsed_time:.2f} seconds")
    print(f"   Status Code: {status_code}")

    return response_json


def print_response(response: dict):
    """Pretty print the API response with highlights."""
    print("\n" + "=" * 70)
    print("📋 FULL RESPONSE")
    print("=" * 70)
    print(json.dumps(response, indent=2, ensure_ascii=False))
    print("=" * 70)

    # Print summary if successful
    if response.get("success"):
        data = response.get("data", {})

        print("\n" + "=" * 70)
        print("📊 PROCESSING SUMMARY")
        print("=" * 70)

        # Status
        print(f"\n✅ Status: {data.get('status', 'N/A')}")
        print(f"📝 Document ID: {data.get('document_id', 'N/A')}")
        print(f"⏱️  Total Processing Time: {data.get('total_processing_time_ms', 0):.2f} ms")

        # Steps completed
        steps = data.get("steps_completed", [])
        print(f"\n📌 Steps Completed ({len(steps)}):")
        for step in steps:
            print(f"   ✓ {step}")

        # Errors
        errors = data.get("errors", [])
        if errors:
            print(f"\n⚠️  Errors ({len(errors)}):")
            for error in errors:
                print(f"   ✗ {error.get('step', 'unknown')}: {error.get('error', 'Unknown error')}")

        # OCR Result
        ocr = data.get("ocr")
        if ocr:
            print(f"\n📄 OCR Result:")
            print(f"   Words Extracted: {ocr.get('word_count', 0)}")
            print(f"   Confidence: {ocr.get('confidence', 0):.1%}")
            print(f"   Language: {ocr.get('language_detected', 'N/A')}")
            text_preview = ocr.get('extracted_text', '')[:200]
            if text_preview:
                print(f"   Text Preview: {text_preview}...")

        # Classification Result
        classification = data.get("classification")
        if classification:
            print(f"\n🏷️  Classification Result:")
            print(f"   Category: {classification.get('category', 'N/A')}")
            print(f"   Subcategory: {classification.get('subcategory', 'N/A')}")
            print(f"   Confidence: {classification.get('confidence', 0):.1%}")
            print(f"   Language: {classification.get('language_detected', 'N/A')}")

        # Extraction Result
        extraction = data.get("extraction")
        if extraction:
            entities = extraction.get("entities", [])
            print(f"\n🔍 Extraction Result:")
            print(f"   Entities Found: {len(entities)}")
            if entities:
                print("   Sample Entities:")
                for entity in entities[:5]:
                    print(f"      - {entity.get('type', 'N/A')}: {entity.get('value', 'N/A')}")
                if len(entities) > 5:
                    print(f"      ... and {len(entities) - 5} more")

        # Priority Result
        priority = data.get("priority")
        if priority:
            print(f"\n🚨 Priority Result:")
            print(f"   Score: {priority.get('priority_score', 'N/A')}/10")
            print(f"   Level: {priority.get('priority_level', 'N/A')}")
            routing = priority.get("routing_suggestion", {})
            if routing:
                print(f"   Suggested Department: {routing.get('primary_department', 'N/A')}")

        # Summary Result
        summary = data.get("summary")
        if summary:
            print(f"\n📝 Summary Result:")
            summary_text = summary.get("summary", "")
            if summary_text:
                print(f"   {summary_text[:300]}...")
            action_items = summary.get("action_items", [])
            if action_items:
                print(f"   Action Items ({len(action_items)}):")
                for item in action_items[:3]:
                    print(f"      • {item}")

        print("\n" + "=" * 70)
    else:
        print("\n❌ Request failed!")
        print(f"   Error: {response.get('error', response.get('detail', 'Unknown error'))}")


def main():
    """Main function to run the test."""
    print("\n" + "=" * 70)
    print("🚀 DataTrack AI Service - Full Document Processing Test")
    print("=" * 70 + "\n")

    # Determine PDF file to use
    if len(sys.argv) > 1:
        # Use provided path
        pdf_path = Path(sys.argv[1])
        if not pdf_path.exists():
            print(f"❌ Error: Specified file not found: {pdf_path}")
            sys.exit(1)
    else:
        # Auto-select first PDF from sample-documents
        print(f"📁 Searching for PDF files in: {SAMPLE_DOCS_DIR}")

        if not SAMPLE_DOCS_DIR.exists():
            print(f"❌ Error: Sample documents directory not found: {SAMPLE_DOCS_DIR}")
            sys.exit(1)

        pdf_files = find_pdf_files(SAMPLE_DOCS_DIR)

        if not pdf_files:
            print(f"❌ Error: No PDF files found in {SAMPLE_DOCS_DIR}")
            sys.exit(1)

        print(f"   Found {len(pdf_files)} PDF files")

        # Select smallest PDF for faster testing
        pdf_path = pdf_files[0]
        print(f"   Selected (smallest): {pdf_path.name} ({pdf_path.stat().st_size / 1024:.1f} KB)")

    print(f"\n📄 Processing file: {pdf_path}")
    print(f"   Full path: {pdf_path}")
    print(f"   File size: {pdf_path.stat().st_size / 1024:.2f} KB")

    # Read and encode file
    print("\n📦 Reading and encoding file...")
    try:
        file_base64 = read_file_as_base64(pdf_path)
        print(f"   Base64 length: {len(file_base64)} characters")
    except FileNotFoundError as e:
        print(f"❌ Error: {e}")
        sys.exit(1)
    except IOError as e:
        print(f"❌ Error reading file: {e}")
        sys.exit(1)

    # Generate document ID
    document_id = f"test-doc-{int(time.time())}"

    # Send request
    print("\n" + "-" * 70)
    try:
        response = send_process_request(
            document_id=document_id,
            image_base64=file_base64,
            file_type="pdf",
            processing_mode="full",
            metadata={
                "source": "test-script",
                "filename": pdf_path.name,
                "test_timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
            }
        )
        print_response(response)

    except requests.exceptions.ConnectionError if HTTP_CLIENT == "requests" else httpx.ConnectError:
        print(f"\n❌ Connection Error: Could not connect to {API_BASE_URL}")
        print("   Make sure the AI service is running:")
        print("   cd ai-service && python -m uvicorn src.main:app --reload --host 0.0.0.0 --port 8001")
        sys.exit(1)
    except requests.exceptions.Timeout if HTTP_CLIENT == "requests" else httpx.TimeoutException:
        print(f"\n❌ Timeout Error: Request timed out after {TIMEOUT_SECONDS} seconds")
        sys.exit(1)
    except json.JSONDecodeError:
        print("\n❌ Error: Invalid JSON response from server")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Unexpected Error: {type(e).__name__}: {e}")
        sys.exit(1)

    print("\n✅ Test completed successfully!")


if __name__ == "__main__":
    main()
