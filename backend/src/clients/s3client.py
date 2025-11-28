# backend/src/clients/s3client.py
import boto3
from botocore.client import Config
from ..config.settings import get_settings

def make_s3_client():
    """
    Create S3 client configured for AWS S3 or MinIO.
    Reads S3_ENDPOINT_URL from settings for MinIO compatibility.
    """
    settings = get_settings()

    # Create config with proper timeouts and retry settings
    config = Config(
        signature_version="s3v4",
        s3={'addressing_style': 'path'},
        retries={
            'max_attempts': 2,
            'mode': 'standard'
        },
        connect_timeout=10,
        read_timeout=10
    )

    # Build client parameters
    client_params = {
        "service_name": "s3",
        "aws_access_key_id": settings.S3_ACCESS_KEY,
        "aws_secret_access_key": settings.S3_SECRET_KEY,
        "region_name": settings.S3_REGION,
        "config": config
    }

    # Only add endpoint_url if it's not None (for MinIO compatibility)
    if settings.S3_ENDPOINT_URL:
        client_params["endpoint_url"] = settings.S3_ENDPOINT_URL

    return boto3.client(**client_params)

def generate_presign_put(bucket: str, key: str, content_type: str, expires_in: int = 900):
    """
    Generate presigned URL for uploading a file to S3/MinIO.

    Args:
        bucket: S3 bucket name
        key: Object key (file path in bucket)
        content_type: MIME type of the file
        expires_in: URL expiration time in seconds (default 15 min)

    Returns:
        Presigned URL string

    Raises:
        Exception: If S3 client fails or times out
    """
    try:
        s3 = make_s3_client()

        # Generate presigned URL directly (skip head_bucket validation)
        # Note: Some IAM policies allow presigned URL generation but deny bucket operations
        return s3.generate_presigned_url(
            "put_object",
            Params={"Bucket": bucket, "Key": key, "ContentType": content_type},
            ExpiresIn=expires_in,
        )
    except Exception as e:
        raise Exception(f"Failed to generate presigned URL: {str(e)}")

def generate_presign_get(bucket: str, key: str, expires_in: int = 3600):
    """
    Generate presigned URL for downloading a file from S3/MinIO.

    Args:
        bucket: S3 bucket name
        key: Object key (file path in bucket)
        expires_in: URL expiration time in seconds (default 1 hour)

    Returns:
        Presigned URL string
    """
    s3 = make_s3_client()
    return s3.generate_presigned_url(
        "get_object",
        Params={"Bucket": bucket, "Key": key},
        ExpiresIn=expires_in,
    )
