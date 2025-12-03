#!/usr/bin/env python3
"""
Run the RAG database migration to create the document_embeddings table.
"""

import sys
from pathlib import Path

# Add src to path
sys.path.append(str(Path(__file__).parent / 'src'))

def run_migration():
    """Run the RAG embeddings table migration using psycopg2."""
    try:
        # Import psycopg2
        import psycopg2
        print("✅ psycopg2 found")
        
        # Get database URL from environment
        from src.config.settings import get_settings
        settings = get_settings()
        
        db_url = settings.DATABASE_URL
        print(f"✅ Database URL found: {db_url[:30]}...")
        
        # Connect to database
        conn = psycopg2.connect(db_url)
        cursor = conn.cursor()
        print("✅ Connected to PostgreSQL")
        
        # Read migration file
        migration_file = Path(__file__).parent / 'simple_rag_migration.sql'
        
        if not migration_file.exists():
            print(f"❌ Migration file not found: {migration_file}")
            return False
            
        with open(migration_file, 'r', encoding='utf-8') as f:
            sql_content = f.read()
        
        print(f"📖 Read migration file: {migration_file.name}")
        
        # Execute the migration SQL
        print("🔧 Executing migration...")
        cursor.execute(sql_content)
        conn.commit()
        print("✅ Migration executed successfully")
        
        # Test the table
        cursor.execute("SELECT COUNT(*) FROM document_embeddings;")
        count = cursor.fetchone()[0]
        print(f"✅ Table test successful. Current embeddings count: {count}")
        
        cursor.close()
        conn.close()
        
        print("🎉 Migration completed successfully!")
        return True
        
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        return False

if __name__ == '__main__':
    success = run_migration()
    sys.exit(0 if success else 1)