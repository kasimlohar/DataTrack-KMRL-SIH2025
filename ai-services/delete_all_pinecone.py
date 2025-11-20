"""
Delete all vectors from Pinecone index
USE WITH CAUTION - This will permanently delete all embedded documents
"""

import os
from dotenv import load_dotenv
from pinecone import Pinecone

def delete_all_vectors():
    """Delete all vectors from the Pinecone index"""
    
    # Load environment variables
    load_dotenv()
    
    # Get Pinecone credentials
    api_key = os.getenv("PINECONE_API_KEY")
    index_name = os.getenv("PINECONE_INDEX_NAME", "sih-rag")
    
    if not api_key:
        print("❌ PINECONE_API_KEY not found in .env file")
        return
    
    print(f"🔥 WARNING: You are about to delete ALL vectors from index '{index_name}'")
    print("This action is IRREVERSIBLE and will delete all your embedded documents.")
    
    # Ask for confirmation
    confirm = input("\nType 'DELETE ALL' to confirm: ")
    
    if confirm != "DELETE ALL":
        print("❌ Deletion cancelled. No vectors were deleted.")
        return
    
    try:
        # Initialize Pinecone
        print("\n🔌 Connecting to Pinecone...")
        pc = Pinecone(api_key=api_key)
        index = pc.Index(index_name)
        
        # Get index stats before deletion
        stats = index.describe_index_stats()
        total_vectors = stats.get('total_vector_count', 0)
        print(f"📊 Current vectors in index: {total_vectors}")
        
        if total_vectors == 0:
            print("✅ Index is already empty. Nothing to delete.")
            return
        
        # Delete all vectors
        print(f"\n🗑️  Deleting all {total_vectors} vectors...")
        index.delete(delete_all=True)
        
        # Verify deletion
        print("\n⏳ Verifying deletion...")
        import time
        time.sleep(2)  # Wait for deletion to propagate
        
        stats_after = index.describe_index_stats()
        remaining_vectors = stats_after.get('total_vector_count', 0)
        
        if remaining_vectors == 0:
            print(f"✅ SUCCESS! All {total_vectors} vectors have been deleted.")
            print("🎯 Your Pinecone index is now empty and ready for fresh uploads.")
        else:
            print(f"⚠️  {remaining_vectors} vectors still remain. This is normal - deletion may take a few moments to propagate.")
            print("   Check again in a minute or two.")
        
    except Exception as e:
        print(f"\n❌ Error deleting vectors: {e}")
        raise

if __name__ == "__main__":
    print("=" * 70)
    print("🗑️  PINECONE INDEX CLEANER")
    print("=" * 70)
    delete_all_vectors()
