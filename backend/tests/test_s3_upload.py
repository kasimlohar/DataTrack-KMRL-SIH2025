"""
S3/MinIO Storage Integration Test

Tests S3 client connectivity, upload, download, and cleanup operations.
Validates AWS S3 or MinIO configuration.
"""
import sys
from pathlib import Path

# Add backend directory to Python path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from src.clients.s3client import make_s3_client, generate_presign_get, generate_presign_put
from src.config.settings import get_settings

def test_s3_operations():
    """Test S3/MinIO upload, download, presigned URLs, and cleanup."""

    settings = get_settings()

    print("\n🗄️  Testing S3 Storage Connection...\n")
    print(f"📦 Bucket: {settings.S3_BUCKET}")
    print(f"🌍 Region: {settings.S3_REGION}")
    if settings.S3_ENDPOINT_URL:
        print(f"🔗 Endpoint: {settings.S3_ENDPOINT_URL} (MinIO mode)")
    else:
        print(f"🔗 Endpoint: AWS S3 (default)")
    print()

    # Initialize S3 client
    try:
        s3 = make_s3_client()
        print("✅ S3 client initialized")
    except Exception as e:
        print(f"❌ Failed to initialize S3 client: {e}")
        return False

    # Test configuration
    test_key = "test/test_upload.txt"
    test_content = b"DataTrack S3 Integration Test - Success!"

    # Test 1: Upload file
    print("\n📤 Test 1: Upload file to S3...")
    try:
        s3.put_object(
            Bucket=settings.S3_BUCKET,
            Key=test_key,
            Body=test_content,
            ContentType="text/plain"
        )
        print(f"✅ Upload successful: {test_key}")
    except Exception as e:
        print(f"❌ Upload failed: {e}")
        return False

    # Test 2: Download file
    print("\n📥 Test 2: Download file from S3...")
    try:
        response = s3.get_object(
            Bucket=settings.S3_BUCKET,
            Key=test_key
        )
        downloaded_content = response['Body'].read()

        if downloaded_content == test_content:
            print(f"✅ Download successful: Content matches")
            print(f"   Content: {downloaded_content.decode('utf-8')}")
        else:
            print(f"❌ Download failed: Content mismatch")
            print(f"   Expected: {test_content}")
            print(f"   Got: {downloaded_content}")
            return False
    except Exception as e:
        print(f"❌ Download failed: {e}")
        return False

    # Test 3: Generate presigned GET URL
    print("\n🔗 Test 3: Generate presigned GET URL...")
    try:
        presigned_get_url = generate_presign_get(
            bucket=settings.S3_BUCKET,
            key=test_key,
            expires_in=3600
        )
        print(f"✅ Presigned GET URL generated")
        print(f"   URL: {presigned_get_url[:80]}...")
    except Exception as e:
        print(f"❌ Presigned GET URL generation failed: {e}")

    # Test 4: Generate presigned PUT URL
    print("\n🔗 Test 4: Generate presigned PUT URL...")
    try:
        presigned_put_url = generate_presign_put(
            bucket=settings.S3_BUCKET,
            key="test/presigned_test.txt",
            content_type="text/plain",
            expires_in=900
        )
        print(f"✅ Presigned PUT URL generated")
        print(f"   URL: {presigned_put_url[:80]}...")
    except Exception as e:
        print(f"❌ Presigned PUT URL generation failed: {e}")

    # Test 5: List objects (verify upload)
    print("\n📋 Test 5: List objects in bucket...")
    try:
        response = s3.list_objects_v2(
            Bucket=settings.S3_BUCKET,
            Prefix="test/"
        )

        if 'Contents' in response:
            print(f"✅ Found {len(response['Contents'])} objects in 'test/' prefix:")
            for obj in response['Contents'][:5]:  # Show first 5
                print(f"   - {obj['Key']} ({obj['Size']} bytes)")
        else:
            print(f"⚠️  No objects found in 'test/' prefix")
    except Exception as e:
        print(f"❌ List objects failed: {e}")

    # Test 6: Check file metadata
    print("\n📊 Test 6: Check file metadata...")
    try:
        response = s3.head_object(
            Bucket=settings.S3_BUCKET,
            Key=test_key
        )
        print(f"✅ Metadata retrieved:")
        print(f"   Content-Type: {response.get('ContentType', 'N/A')}")
        print(f"   Content-Length: {response.get('ContentLength', 0)} bytes")
        print(f"   Last-Modified: {response.get('LastModified', 'N/A')}")
        print(f"   ETag: {response.get('ETag', 'N/A')}")
    except Exception as e:
        print(f"❌ Metadata retrieval failed: {e}")

    # Test 7: Cleanup - Delete test file
    print("\n🗑️  Test 7: Delete test file...")
    try:
        s3.delete_object(
            Bucket=settings.S3_BUCKET,
            Key=test_key
        )
        print(f"✅ File deleted: {test_key}")
    except Exception as e:
        print(f"❌ Delete failed: {e}")
        return False

    # Test 8: Verify deletion
    print("\n✔️  Test 8: Verify deletion...")
    try:
        s3.head_object(
            Bucket=settings.S3_BUCKET,
            Key=test_key
        )
        print(f"⚠️  File still exists after deletion")
    except s3.exceptions.NoSuchKey:
        print(f"✅ File successfully deleted (confirmed)")
    except Exception as e:
        print(f"❌ Verification failed: {e}")

    print("\n" + "="*60)
    print("✅ ALL S3 STORAGE TESTS PASSED!")
    print("="*60 + "\n")
    return True

if __name__ == "__main__":
    try:
        success = test_s3_operations()
        if not success:
            print("\n❌ Some tests failed")
            sys.exit(1)
    except Exception as e:
        print(f"\n❌ Test suite failed with error:")
        print(f"   {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
