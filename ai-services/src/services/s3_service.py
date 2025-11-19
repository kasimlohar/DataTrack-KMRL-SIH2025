"""
AWS S3 Service for KMRL Document Storage
Stores documents in root folder of bucket (no subdirectories)
"""

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
import os
import logging
from datetime import datetime
import uuid

logger = logging.getLogger(__name__)


class S3Service:
    def __init__(self):
        """Initialize S3 client with credentials from environment"""
        self.s3_client = boto3.client(
            's3',
            aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
            aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
            region_name=os.getenv("AWS_REGION", "ap-south-1"),
            config=Config(
                retries={'max_attempts': 3, 'mode': 'standard'},
                connect_timeout=5,
                read_timeout=30
            )
        )
        self.bucket_name = os.getenv("AWS_BUCKET_NAME")
        
        if not self.bucket_name:
            raise ValueError("AWS_BUCKET_NAME must be set in environment variables")
        
        logger.info(f"✅ S3Service initialized - Bucket: {self.bucket_name}")
    
    def upload_file(self, file_content: bytes, filename: str) -> str:
        """
        Upload file to S3 bucket root folder
        
        Args:
            file_content: File content as bytes
            filename: Original filename
            
        Returns:
            S3 key (filename with unique prefix)
        """
        try:
            # Create unique key in root folder: {uuid}_{filename}
            s3_key = f"{uuid.uuid4().hex[:12]}_{filename}"
            
            self.s3_client.put_object(
                Bucket=self.bucket_name,
                Key=s3_key,
                Body=file_content
            )
            
            logger.info(f"✅ Uploaded to S3 root: {s3_key} ({len(file_content)} bytes)")
            return s3_key
            
        except ClientError as e:
            logger.error(f"❌ S3 upload failed: {e}")
            raise Exception(f"S3 upload failed: {str(e)}")
    
    def download_file(self, s3_key: str) -> bytes:
        """
        Download file from S3 bucket
        
        Args:
            s3_key: S3 object key
            
        Returns:
            File content as bytes, or None if not found
        """
        try:
            response = self.s3_client.get_object(
                Bucket=self.bucket_name,
                Key=s3_key
            )
            content = response['Body'].read()
            logger.info(f"✅ Downloaded from S3: {s3_key} ({len(content)} bytes)")
            return content
            
        except ClientError as e:
            if e.response['Error']['Code'] == 'NoSuchKey':
                logger.warning(f"⚠️ File not found in S3: {s3_key}")
                return None
            else:
                logger.error(f"❌ S3 download failed: {e}")
                raise Exception(f"S3 download failed: {str(e)}")
    
    def delete_file(self, s3_key: str) -> bool:
        """
        Delete file from S3 bucket
        
        Args:
            s3_key: S3 object key
            
        Returns:
            True if deleted successfully, False otherwise
        """
        try:
            self.s3_client.delete_object(
                Bucket=self.bucket_name,
                Key=s3_key
            )
            logger.info(f"🗑️ Deleted from S3: {s3_key}")
            return True
            
        except ClientError as e:
            logger.error(f"❌ S3 delete failed: {e}")
            return False
    
    def generate_presigned_url(self, s3_key: str, expiration: int = 3600) -> str:
        """
        Generate presigned URL for temporary file access
        
        Args:
            s3_key: S3 object key
            expiration: URL expiration time in seconds (default: 1 hour)
            
        Returns:
            Presigned URL string, or None if generation fails
        """
        try:
            url = self.s3_client.generate_presigned_url(
                'get_object',
                Params={'Bucket': self.bucket_name, 'Key': s3_key},
                ExpiresIn=expiration
            )
            logger.info(f"🔗 Generated presigned URL for: {s3_key} (expires in {expiration}s)")
            return url
            
        except ClientError as e:
            logger.error(f"❌ Presigned URL generation failed: {e}")
            return None
    
    def list_files(self, prefix: str = "", max_keys: int = 1000) -> list:
        """
        List files in S3 bucket
        
        Args:
            prefix: Filter by prefix (default: "" for all files)
            max_keys: Maximum number of keys to return
            
        Returns:
            List of file metadata dictionaries
        """
        try:
            response = self.s3_client.list_objects_v2(
                Bucket=self.bucket_name,
                Prefix=prefix,
                MaxKeys=max_keys
            )
            
            if 'Contents' not in response:
                return []
            
            files = []
            for obj in response['Contents']:
                files.append({
                    'key': obj['Key'],
                    'size': obj['Size'],
                    'last_modified': obj['LastModified'],
                    'etag': obj['ETag'].strip('"')
                })
            
            logger.info(f"📋 Listed {len(files)} files from S3 (prefix: '{prefix}')")
            return files
            
        except ClientError as e:
            logger.error(f"❌ S3 list failed: {e}")
            return []
    
    def file_exists(self, s3_key: str) -> bool:
        """
        Check if file exists in S3 bucket
        
        Args:
            s3_key: S3 object key
            
        Returns:
            True if file exists, False otherwise
        """
        try:
            self.s3_client.head_object(
                Bucket=self.bucket_name,
                Key=s3_key
            )
            return True
        except ClientError:
            return False


# Global instance for easy imports
s3_service = S3Service()
