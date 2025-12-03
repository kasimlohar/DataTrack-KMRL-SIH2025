#!/usr/bin/env python3
"""Test the fixed RAG processing with correct document attributes."""

import sys
import asyncio
from pathlib import Path

# Add src to path
sys.path.append(str(Path(__file__).parent / 'src'))

from src.services.document_processor import process_document_for_rag
from src.schemas.documents import DocumentMetadata, DocumentStatus, DocumentCategory

async def test_fixed_rag_processing():
    """Test RAG processing with proper document metadata."""
    try:
        print("🧪 Testing fixed RAG processing...")
        
        # Create a mock document metadata that matches the actual schema
        test_metadata = {
            'title': 'Test Document.pdf',
            'filename': 'Test Document.pdf', 
            'category': 'engineering',
            'content_type': 'application/pdf',
            'document_type': 'Technical Report',
            'uploaded_by': 'test-user-id',
            'file_size': 1024000
        }
        
        # Test text content
        test_text = """
        This is a test engineering document for RAG processing.
        It contains technical information about safety protocols and procedures.
        The document outlines various engineering standards and compliance requirements.
        Quality assurance measures are detailed in section 3.
        Safety inspection procedures are covered in section 4.
        Emergency response protocols are described in section 5.
        This document serves as a comprehensive guide for engineering operations.
        """
        
        print("📄 Processing test document...")
        result = await process_document_for_rag(
            document_id="test-doc-123",
            text=test_text,
            metadata=test_metadata
        )
        
        print("✅ RAG processing test completed successfully!")
        print(f"Result: {result}")
        return True
        
    except Exception as e:
        print(f"❌ RAG processing test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == '__main__':
    success = asyncio.run(test_fixed_rag_processing())
    sys.exit(0 if success else 1)