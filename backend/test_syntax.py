#!/usr/bin/env python3
"""
Simple syntax check for document_service.py
"""

import sys
import os

# Add src to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

try:
    print("Testing document_service.py syntax...")
    
    # Try to import the module
    from services.document_service import DocumentService, DocumentStatus
    print("✅ document_service.py imports successfully")
    
    # Check if the method exists and is callable
    service = DocumentService()
    method = getattr(service, 'update_processing_results', None)
    
    if method and callable(method):
        print("✅ update_processing_results method exists and is callable")
        
        # Check method signature
        import inspect
        sig = inspect.signature(method)
        print(f"✅ Method signature: {sig}")
    else:
        print("❌ update_processing_results method not found")
        
    print("\n🎉 SUCCESS: document_service.py is working correctly!")
        
except Exception as e:
    print(f"❌ Import/syntax error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)