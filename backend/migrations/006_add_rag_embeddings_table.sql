-- Migration: Add document_embeddings table for RAG functionality
-- Date: 2025-12-03
-- Description: Creates table to store document chunks and embeddings for vector similarity search

-- Enable pgvector extension if not already enabled
CREATE EXTENSION IF NOT EXISTS vector;

-- Create document_embeddings table
CREATE TABLE IF NOT EXISTS document_embeddings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id VARCHAR(255) NOT NULL,
    chunk_id VARCHAR(255) NOT NULL UNIQUE,
    chunk_text TEXT NOT NULL,
    embedding vector(768), -- 768 dimensions for Gemini text-embedding-004
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    
    -- Note: Foreign key constraint disabled temporarily due to type mismatch
    -- Will be added after confirming documents table schema
    -- CONSTRAINT fk_document_embeddings_document_id 
    --     FOREIGN KEY (document_id) 
    --     REFERENCES documents(id) 
    --     ON DELETE CASCADE
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_document_embeddings_document_id 
    ON document_embeddings(document_id);

CREATE INDEX IF NOT EXISTS idx_document_embeddings_chunk_id 
    ON document_embeddings(chunk_id);

CREATE INDEX IF NOT EXISTS idx_document_embeddings_created_at 
    ON document_embeddings(created_at);

-- Create HNSW index for vector similarity search (if pgvector supports it)
CREATE INDEX IF NOT EXISTS idx_document_embeddings_embedding_cosine 
    ON document_embeddings 
    USING hnsw (embedding vector_cosine_ops);

-- Create function for automatic updated_at timestamp
CREATE OR REPLACE FUNCTION update_document_embeddings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc', NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS trg_document_embeddings_updated_at ON document_embeddings;
CREATE TRIGGER trg_document_embeddings_updated_at
    BEFORE UPDATE ON document_embeddings
    FOR EACH ROW
    EXECUTE FUNCTION update_document_embeddings_updated_at();

-- Create function for similarity search (Supabase RPC compatible)
CREATE OR REPLACE FUNCTION match_documents(
    query_embedding vector(768),
    match_threshold float DEFAULT 0.3,
    match_count int DEFAULT 5,
    filter_document_ids text[] DEFAULT NULL
)
RETURNS TABLE(
    id uuid,
    document_id varchar,
    chunk_id varchar,
    chunk_text text,
    similarity float,
    metadata jsonb
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        de.id,
        de.document_id,
        de.chunk_id,
        de.chunk_text,
        1 - (de.embedding <=> query_embedding) as similarity,
        de.metadata
    FROM document_embeddings de
    WHERE 
        (filter_document_ids IS NULL OR de.document_id = ANY(filter_document_ids))
        AND 1 - (de.embedding <=> query_embedding) >= match_threshold
    ORDER BY de.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- Create function to get document embedding statistics
CREATE OR REPLACE FUNCTION get_document_embedding_stats(doc_id varchar DEFAULT NULL)
RETURNS TABLE(
    document_id varchar,
    chunk_count bigint,
    avg_chunk_length float,
    min_chunk_length int,
    max_chunk_length int,
    created_at timestamp with time zone,
    latest_update timestamp with time zone
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF doc_id IS NOT NULL THEN
        RETURN QUERY
        SELECT 
            de.document_id,
            COUNT(*)::bigint as chunk_count,
            AVG(LENGTH(de.chunk_text))::float as avg_chunk_length,
            MIN(LENGTH(de.chunk_text))::int as min_chunk_length,
            MAX(LENGTH(de.chunk_text))::int as max_chunk_length,
            MIN(de.created_at) as created_at,
            MAX(de.updated_at) as latest_update
        FROM document_embeddings de
        WHERE de.document_id = doc_id
        GROUP BY de.document_id;
    ELSE
        RETURN QUERY
        SELECT 
            de.document_id,
            COUNT(*)::bigint as chunk_count,
            AVG(LENGTH(de.chunk_text))::float as avg_chunk_length,
            MIN(LENGTH(de.chunk_text))::int as min_chunk_length,
            MAX(LENGTH(de.chunk_text))::int as max_chunk_length,
            MIN(de.created_at) as created_at,
            MAX(de.updated_at) as latest_update
        FROM document_embeddings de
        GROUP BY de.document_id
        ORDER BY latest_update DESC;
    END IF;
END;
$$;

-- Add RLS (Row Level Security) policies if using Supabase
-- Enable RLS on the table
ALTER TABLE document_embeddings ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read embeddings for documents they have access to
CREATE POLICY "Users can read document embeddings they have access to"
    ON document_embeddings FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM documents d 
            WHERE d.id = document_embeddings.document_id 
            AND (
                d.uploaded_by = auth.uid()::varchar
                OR EXISTS (
                    SELECT 1 FROM user_profiles up 
                    WHERE up.id = auth.uid()::varchar 
                    AND (up.role = 'admin' OR up.department = d.department)
                )
            )
        )
    );

-- Policy: Users can insert embeddings for documents they uploaded
CREATE POLICY "Users can insert embeddings for their documents"
    ON document_embeddings FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM documents d 
            WHERE d.id = document_embeddings.document_id 
            AND d.uploaded_by = auth.uid()::varchar
        )
    );

-- Policy: Service role can manage all embeddings (for background processing)
CREATE POLICY "Service role can manage all document embeddings"
    ON document_embeddings FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');

-- Add comments for documentation
COMMENT ON TABLE document_embeddings IS 'Stores document chunks and their embeddings for RAG functionality';
COMMENT ON COLUMN document_embeddings.document_id IS 'Reference to the source document';
COMMENT ON COLUMN document_embeddings.chunk_id IS 'Unique identifier for the chunk within the document';
COMMENT ON COLUMN document_embeddings.chunk_text IS 'Text content of the chunk';
COMMENT ON COLUMN document_embeddings.embedding IS 'Vector embedding of the chunk text (768 dimensions for Gemini)';
COMMENT ON COLUMN document_embeddings.metadata IS 'Additional metadata about the chunk (chunk_index, length, etc.)';

COMMENT ON FUNCTION match_documents IS 'Performs similarity search on document embeddings';
COMMENT ON FUNCTION get_document_embedding_stats IS 'Returns statistics about document chunks and embeddings';

-- Migration complete