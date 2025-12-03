#!/usr/bin/env python3
"""
Check and fix the document_embeddings table schema.
"""

import sys
from pathlib import Path

# Add src to path
sys.path.append(str(Path(__file__).parent / 'src'))

def check_and_fix_table():
    """Check the current table schema and fix dimension issues."""
    try:
        import psycopg2
        from src.config.settings import get_settings
        
        settings = get_settings()
        conn = psycopg2.connect(settings.DATABASE_URL)
        cursor = conn.cursor()
        
        print("🔍 Checking document_embeddings table schema...")
        
        # Check current schema
        cursor.execute("""
            SELECT column_name, data_type, character_maximum_length 
            FROM information_schema.columns 
            WHERE table_name = 'document_embeddings' AND column_name = 'embedding'
        """)
        
        result = cursor.fetchone()
        if result:
            print(f"Current embedding column: {result}")
            
        # Check vector dimensions
        cursor.execute("""
            SELECT pg_get_constraintdef(oid) 
            FROM pg_constraint 
            WHERE conname LIKE '%embedding%' 
            AND conrelid = 'document_embeddings'::regclass
        """)
        
        constraints = cursor.fetchall()
        for constraint in constraints:
            print(f"Vector constraint: {constraint[0]}")
        
        # Clear existing data and recreate with correct dimensions
        print("\n🔧 Fixing table schema...")
        
        cursor.execute("DROP TABLE IF EXISTS document_embeddings CASCADE;")
        print("✅ Dropped existing table")
        
        # Recreate with 768 dimensions
        create_sql = """
        CREATE TABLE document_embeddings (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            document_id VARCHAR(255) NOT NULL,
            chunk_id VARCHAR(255) NOT NULL UNIQUE,
            chunk_text TEXT NOT NULL,
            embedding vector(768),
            metadata JSONB DEFAULT '{}',
            created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
        );
        
        CREATE INDEX IF NOT EXISTS idx_document_embeddings_document_id ON document_embeddings(document_id);
        CREATE INDEX IF NOT EXISTS idx_document_embeddings_chunk_id ON document_embeddings(chunk_id);
        CREATE INDEX IF NOT EXISTS idx_document_embeddings_created_at ON document_embeddings(created_at);
        
        ALTER TABLE document_embeddings ENABLE ROW LEVEL SECURITY;
        
        CREATE POLICY "Service role can manage all document embeddings"
            ON document_embeddings FOR ALL
            USING (auth.role() = 'service_role')
            WITH CHECK (auth.role() = 'service_role');
        """
        
        cursor.execute(create_sql)
        conn.commit()
        
        print("✅ Recreated table with 768 dimensions")
        
        # Test the new table
        cursor.execute("SELECT COUNT(*) FROM document_embeddings;")
        count = cursor.fetchone()[0]
        print(f"✅ Table test successful. Current embeddings count: {count}")
        
        cursor.close()
        conn.close()
        
        print("🎉 Schema fix completed!")
        return True
        
    except Exception as e:
        print(f"❌ Schema fix failed: {e}")
        return False

if __name__ == '__main__':
    success = check_and_fix_table()
    sys.exit(0 if success else 1)