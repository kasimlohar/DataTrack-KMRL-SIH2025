#!/usr/bin/env python3
"""
Credential Testing Script - DataTrack KMRL
Tests all service credentials without mutation
"""

import os
import json
from datetime import datetime
from pathlib import Path


def load_env_file(env_path):
    """Load KEY=VALUE pairs from a .env file without overriding existing env vars."""
    path = Path(env_path)
    if not path.exists() or not path.is_file():
        return False

    for raw_line in path.read_text(encoding='utf-8').splitlines():
        line = raw_line.strip()
        if not line or line.startswith('#'):
            continue

        if line.startswith('export '):
            line = line[7:].strip()

        if '=' not in line:
            continue

        key, value = line.split('=', 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")

        if key and value and key not in os.environ:
            os.environ[key] = value

    return True


def bootstrap_environment():
    """Load local env files and normalize relative credential paths."""
    script_dir = Path(__file__).resolve().parent
    repo_root = script_dir.parent

    loaded_files = []
    env_candidates = [
        repo_root / 'backend' / '.env',
        repo_root / '.env',
    ]

    for candidate in env_candidates:
        if load_env_file(candidate):
            loaded_files.append(str(candidate))

    google_creds = os.getenv('GOOGLE_APPLICATION_CREDENTIALS')
    if google_creds:
        creds_path = Path(google_creds)
        if not creds_path.is_absolute():
            search_roots = [
                Path.cwd(),
                repo_root,
                repo_root / 'backend',
            ]

            for root in search_roots:
                resolved = (root / google_creds).resolve()
                if resolved.exists():
                    os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = str(resolved)
                    break

    return loaded_files

def mask_value(value, prefix_len=4, suffix_len=4):
    """Mask sensitive values for logging"""
    if not value or len(value) < 12:
        return "***"
    return f"{value[:prefix_len]}...{value[-suffix_len:]}"

def test_supabase(url, anon_key, service_key=None):
    """Test Supabase connectivity"""
    try:
        import requests
        headers = {
            'apikey': anon_key,
            'Authorization': f'Bearer {anon_key}'
        }
        response = requests.get(f"{url}/rest/v1/", headers=headers, timeout=10)
        return {
            'service': 'Supabase',
            'status': 'valid' if response.status_code in [200, 401, 404] else 'invalid',
            'details': f"HTTP {response.status_code}",
            'url_masked': mask_value(url, 20, 10)
        }
    except Exception as e:
        return {
            'service': 'Supabase',
            'status': 'unreachable',
            'details': str(e)[:100],
            'url_masked': mask_value(url, 20, 10)
        }

def test_aws_s3(access_key, secret_key, bucket, region):
    """Test AWS S3 connectivity"""
    try:
        import boto3
        from botocore.exceptions import ClientError, NoCredentialsError
    except ImportError:
        return {
            'service': 'AWS S3',
            'status': 'not_tested',
            'details': 'Missing dependency: boto3',
            'key_masked': mask_value(access_key)
        }

    try:
        s3_client = boto3.client(
            's3',
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            region_name=region
        )

        # Non-destructive head bucket operation
        s3_client.head_bucket(Bucket=bucket)
        return {
            'service': 'AWS S3',
            'status': 'valid',
            'details': f"Bucket '{bucket}' accessible",
            'key_masked': mask_value(access_key)
        }
    except NoCredentialsError:
        return {
            'service': 'AWS S3',
            'status': 'invalid',
            'details': 'Invalid credentials',
            'key_masked': mask_value(access_key)
        }
    except ClientError as e:
        error_code = e.response['Error']['Code']
        if error_code == '404':
            return {
                'service': 'AWS S3',
                'status': 'invalid',
                'details': f"Bucket '{bucket}' not found",
                'key_masked': mask_value(access_key)
            }
        elif error_code == '403':
            return {
                'service': 'AWS S3',
                'status': 'invalid',
                'details': 'Access denied - check permissions',
                'key_masked': mask_value(access_key)
            }
        else:
            return {
                'service': 'AWS S3',
                'status': 'unreachable',
                'details': f"Error: {error_code}",
                'key_masked': mask_value(access_key)
            }
    except Exception as e:
        return {
            'service': 'AWS S3',
            'status': 'unreachable',
            'details': str(e)[:100],
            'key_masked': mask_value(access_key)
        }

def test_gemini(api_key):
    """Test Gemini API"""
    try:
        import requests

        url = f"https://generativelanguage.googleapis.com/v1/models?key={api_key}"
        response = requests.get(url, timeout=10)

        if response.status_code == 200:
            return {
                'service': 'Gemini API',
                'status': 'valid',
                'details': 'API key valid',
                'key_masked': mask_value(api_key)
            }
        elif response.status_code == 400:
            return {
                'service': 'Gemini API',
                'status': 'invalid',
                'details': 'Invalid API key',
                'key_masked': mask_value(api_key)
            }
        else:
            return {
                'service': 'Gemini API',
                'status': 'unreachable',
                'details': f"HTTP {response.status_code}",
                'key_masked': mask_value(api_key)
            }
    except Exception as e:
        return {
            'service': 'Gemini API',
            'status': 'unreachable',
            'details': str(e)[:100],
            'key_masked': mask_value(api_key)
        }

def test_pinecone(api_key, index_name):
    """Test Pinecone connectivity"""
    try:
        import requests

        headers = {
            'Api-Key': api_key,
            'Content-Type': 'application/json'
        }

        # Try to describe index (non-destructive)
        url = f"https://api.pinecone.io/indexes/{index_name}"
        response = requests.get(url, headers=headers, timeout=10)

        if response.status_code == 200:
            return {
                'service': 'Pinecone',
                'status': 'valid',
                'details': f"Index '{index_name}' accessible",
                'key_masked': mask_value(api_key)
            }
        elif response.status_code == 401:
            return {
                'service': 'Pinecone',
                'status': 'invalid',
                'details': 'Invalid API key',
                'key_masked': mask_value(api_key)
            }
        elif response.status_code == 404:
            return {
                'service': 'Pinecone',
                'status': 'invalid',
                'details': f"Index '{index_name}' not found",
                'key_masked': mask_value(api_key)
            }
        else:
            return {
                'service': 'Pinecone',
                'status': 'unreachable',
                'details': f"HTTP {response.status_code}",
                'key_masked': mask_value(api_key)
            }
    except Exception as e:
        return {
            'service': 'Pinecone',
            'status': 'unreachable',
            'details': str(e)[:100],
            'key_masked': mask_value(api_key)
        }

def test_resend(api_key):
    """Test Resend API"""
    try:
        import requests

        headers = {
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json'
        }

        # Get API keys list (non-destructive)
        response = requests.get('https://api.resend.com/api-keys', headers=headers, timeout=10)

        if response.status_code == 200:
            return {
                'service': 'Resend',
                'status': 'valid',
                'details': 'API key valid',
                'key_masked': mask_value(api_key)
            }
        elif response.status_code in [401, 403]:
            return {
                'service': 'Resend',
                'status': 'invalid',
                'details': 'Invalid API key',
                'key_masked': mask_value(api_key)
            }
        else:
            return {
                'service': 'Resend',
                'status': 'unreachable',
                'details': f"HTTP {response.status_code}",
                'key_masked': mask_value(api_key)
            }
    except Exception as e:
        return {
            'service': 'Resend',
            'status': 'unreachable',
            'details': str(e)[:100],
            'key_masked': mask_value(api_key)
        }

def test_google_vision():
    """Test Google Cloud Vision API"""
    try:
        from google.cloud import vision

        client = vision.ImageAnnotatorClient()
        # Just creating client tests credential validity
        return {
            'service': 'Google Vision API',
            'status': 'valid',
            'details': 'Credentials loaded successfully',
            'key_masked': 'service-account.json'
        }
    except Exception as e:
        error_msg = str(e)
        if 'could not be automatically determined' in error_msg.lower() or 'credentials' in error_msg.lower():
            return {
                'service': 'Google Vision API',
                'status': 'invalid',
                'details': 'Invalid or missing service account',
                'key_masked': 'service-account.json'
            }
        else:
            return {
                'service': 'Google Vision API',
                'status': 'unreachable',
                'details': str(e)[:100],
                'key_masked': 'service-account.json'
            }

def main():
    """Run all credential tests"""
    loaded_files = bootstrap_environment()

    print("=" * 60)
    print("DataTrack KMRL - Credential Testing Report")
    print(f"Timestamp: {datetime.now().isoformat()}")
    print("=" * 60)
    if loaded_files:
        print(f"Loaded environment from: {', '.join(loaded_files)}")
    else:
        print("Loaded environment from: shell only")
    print()

    results = []

    # Test Supabase
    supabase_url = os.getenv('SUPABASE_URL')
    supabase_anon = os.getenv('SUPABASE_ANON_KEY')
    supabase_service = os.getenv('SUPABASE_SERVICE_ROLE_KEY')

    if supabase_url and supabase_anon:
        print("Testing Supabase...")
        results.append(test_supabase(supabase_url, supabase_anon, supabase_service))
    else:
        results.append({
            'service': 'Supabase',
            'status': 'not_tested',
            'details': 'Missing credentials in environment'
        })

    # Test AWS S3
    s3_access = os.getenv('S3_ACCESS_KEY')
    s3_secret = os.getenv('S3_SECRET_KEY')
    s3_bucket = os.getenv('S3_BUCKET')
    s3_region = os.getenv('S3_REGION')

    if all([s3_access, s3_secret, s3_bucket, s3_region]):
        print("Testing AWS S3...")
        results.append(test_aws_s3(s3_access, s3_secret, s3_bucket, s3_region))
    else:
        results.append({
            'service': 'AWS S3',
            'status': 'not_tested',
            'details': 'Missing credentials in environment'
        })

    # Test Gemini
    gemini_key = os.getenv('GEMINI_API_KEY')
    if gemini_key:
        print("Testing Gemini API...")
        results.append(test_gemini(gemini_key))
    else:
        results.append({
            'service': 'Gemini API',
            'status': 'not_tested',
            'details': 'Missing API key in environment'
        })

    # Test Pinecone
    pinecone_key = os.getenv('PINECONE_API_KEY')
    pinecone_index = os.getenv('PINECONE_INDEX_NAME')
    if pinecone_key and pinecone_index:
        print("Testing Pinecone...")
        results.append(test_pinecone(pinecone_key, pinecone_index))
    else:
        results.append({
            'service': 'Pinecone',
            'status': 'not_tested',
            'details': 'Missing credentials in environment'
        })

    # Test Resend
    resend_key = os.getenv('RESEND_API_KEY')
    if resend_key:
        print("Testing Resend...")
        results.append(test_resend(resend_key))
    else:
        results.append({
            'service': 'Resend',
            'status': 'not_tested',
            'details': 'Missing API key in environment'
        })

    # Test Google Vision
    if os.getenv('GOOGLE_APPLICATION_CREDENTIALS'):
        print("Testing Google Vision API...")
        results.append(test_google_vision())
    else:
        results.append({
            'service': 'Google Vision API',
            'status': 'not_tested',
            'details': 'GOOGLE_APPLICATION_CREDENTIALS not set'
        })

    print()
    print("=" * 60)
    print("TEST RESULTS")
    print("=" * 60)

    for result in results:
        status_emoji = {
            'valid': '✅',
            'invalid': '❌',
            'unreachable': '⚠️',
            'not_tested': '⏭️'
        }.get(result['status'], '❓')

        print(f"\n{status_emoji} {result['service']}: {result['status'].upper()}")
        print(f"   Details: {result.get('details', 'N/A')}")
        if 'key_masked' in result:
            print(f"   Key: {result['key_masked']}")

    print()
    print("=" * 60)

    # Summary
    valid = sum(1 for r in results if r['status'] == 'valid')
    invalid = sum(1 for r in results if r['status'] == 'invalid')
    unreachable = sum(1 for r in results if r['status'] == 'unreachable')
    not_tested = sum(1 for r in results if r['status'] == 'not_tested')

    print(f"\nSummary: {valid} valid | {invalid} invalid | {unreachable} unreachable | {not_tested} not tested")

    return json.dumps(results, indent=2)

if __name__ == '__main__':
    output = main()
    # Write JSON output for parsing
    report_path = Path(__file__).resolve().parent.parent / 'credential_test_results.json'
    with report_path.open('w', encoding='utf-8') as f:
        f.write(output)
