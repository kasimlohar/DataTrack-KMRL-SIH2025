-- Migration: Fix RAG embeddings schema issues
-- Date: 2025-12-04
-- Description:
--   1. Enable pgvector extension
--   2. Fix document_embeddings.document_id type mismatch (VARCHAR → UUID)
--   3. Enable foreign key constraint with CASCADE delete
--   4. Add missing indexes for performance
--   5. Create helper functions for RAG queries
--   6. Update RLS policies for document_embeddings

BEGIN;

-- =========================
-- 0. ENABLE REQUIRED EXTENSIONS
-- =========================

-- Enable pgvector extension FIRST (required for vector type)
CREATE EXTENSION IF NOT EXISTS vector;

-- Also ensure other required extensions are enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================
-- 1. CREATE OR UPDATE document_embeddings TABLE
-- =========================

-- Drop existing table if it exists (CAUTION: This will delete existing data)
-- If you have data you want to keep, comment out the DROP and use ALTER instead
DROP TABLE IF EXISTS public.document_embeddings CASCADE;

-- Create document_embeddings table with correct schema
CREATE TABLE IF NOT EXISTS public.document_embeddings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- ✅ FIX: Use UUID type to match documents.id
    document_id UUID NOT NULL,

    chunk_id VARCHAR(255) NOT NULL UNIQUE,
    chunk_text TEXT NOT NULL,

    -- ✅ Vector storage (requires pgvector extension)
    embedding vector(768),

    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),

    -- ✅ FIX: Enable foreign key constraint with CASCADE delete
    CONSTRAINT fk_document_embeddings_document_id
        FOREIGN KEY (document_id)
        REFERENCES public.documents(id)
        ON DELETE CASCADE
);

-- =========================
-- 2. CREATE INDEXES FOR PERFORMANCE
-- =========================

-- Index on document_id for fast lookups
CREATE INDEX IF NOT EXISTS idx_document_embeddings_document_id
    ON public.document_embeddings(document_id);

-- Index on chunk_id for uniqueness checks
CREATE INDEX IF NOT EXISTS idx_document_embeddings_chunk_id
    ON public.document_embeddings(chunk_id);

-- HNSW index for fast vector similarity search (cosine distance)
-- This is the key index for RAG queries
CREATE INDEX IF NOT EXISTS idx_document_embeddings_embedding_cosine
    ON public.document_embeddings
    USING hnsw (embedding vector_cosine_ops);

-- GIN index for metadata JSONB queries (optional but recommended)
CREATE INDEX IF NOT EXISTS idx_document_embeddings_metadata
    ON public.document_embeddings
    USING gin (metadata);

-- Index on created_at for time-based queries
CREATE INDEX IF NOT EXISTS idx_document_embeddings_created_at
    ON public.document_embeddings(created_at DESC);

-- =========================
-- 3. CREATE HELPER FUNCTIONS FOR RAG
-- =========================

-- Function to perform vector similarity search
-- Returns top K most similar chunks to a query embedding
CREATE OR REPLACE FUNCTION public.match_document_chunks(
    query_embedding vector(768),
    match_threshold float DEFAULT 0.5,
    match_count int DEFAULT 5,
    filter_document_id uuid DEFAULT NULL
)
RETURNS TABLE (
    id uuid,
    document_id uuid,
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
    FROM public.document_embeddings de
    WHERE
        -- Optional document filter
        (filter_document_id IS NULL OR de.document_id = filter_document_id)
        -- Similarity threshold
        AND 1 - (de.embedding <=> query_embedding) > match_threshold
    ORDER BY de.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- Function to get document chunk count
CREATE OR REPLACE FUNCTION public.get_document_chunk_count(
    doc_id uuid
)
RETURNS integer
LANGUAGE sql
STABLE
AS $$
    SELECT COUNT(*)::integer
    FROM public.document_embeddings
    WHERE document_id = doc_id;
$$;

-- ✅ FIX: Function to delete all chunks for a document (corrected)
CREATE OR REPLACE FUNCTION public.delete_document_chunks(
    doc_id uuid
)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
    deleted_count integer;
BEGIN
    -- First get the count
    SELECT COUNT(*) INTO deleted_count
    FROM public.document_embeddings
    WHERE document_id = doc_id;

    -- Then delete
    DELETE FROM public.document_embeddings
    WHERE document_id = doc_id;

    -- Return the count
    RETURN deleted_count;
END;
$$;

-- =========================
-- 4. CREATE TRIGGER FOR updated_at
-- =========================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_document_embeddings_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc', NOW());
    RETURN NEW;
END;
$$;

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS trg_document_embeddings_updated_at ON public.document_embeddings;
CREATE TRIGGER trg_document_embeddings_updated_at
    BEFORE UPDATE ON public.document_embeddings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_document_embeddings_updated_at();

-- =========================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- =========================

-- Enable RLS on document_embeddings
ALTER TABLE public.document_embeddings ENABLE ROW LEVEL SECURITY;

-- Policy: Users can SELECT chunks for documents they own
DROP POLICY IF EXISTS document_embeddings_select_owner ON public.document_embeddings;
CREATE POLICY document_embeddings_select_owner ON public.document_embeddings
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = public.document_embeddings.document_id
            AND d.created_by = auth.uid()
        )
    );

-- Policy: Users can INSERT chunks for documents they own
DROP POLICY IF EXISTS document_embeddings_insert_owner ON public.document_embeddings;
CREATE POLICY document_embeddings_insert_owner ON public.document_embeddings
    FOR INSERT
    WITH CHECK (
        auth.uid() IS NOT NULL AND
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = public.document_embeddings.document_id
            AND d.created_by = auth.uid()
        )
    );

-- Policy: Users can UPDATE chunks for documents they own
DROP POLICY IF EXISTS document_embeddings_update_owner ON public.document_embeddings;
CREATE POLICY document_embeddings_update_owner ON public.document_embeddings
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = public.document_embeddings.document_id
            AND d.created_by = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = public.document_embeddings.document_id
            AND d.created_by = auth.uid()
        )
    );

-- Policy: Users can DELETE chunks for documents they own
DROP POLICY IF EXISTS document_embeddings_delete_owner ON public.document_embeddings;
CREATE POLICY document_embeddings_delete_owner ON public.document_embeddings
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = public.document_embeddings.document_id
            AND d.created_by = auth.uid()
        )
    );

-- Policy: Admins have full access
DROP POLICY IF EXISTS document_embeddings_admins ON public.document_embeddings;
CREATE POLICY document_embeddings_admins ON public.document_embeddings
    FOR ALL
    USING (
        COALESCE(current_setting('request.jwt.claims', true)::json->>'role','') = 'admin'
    )
    WITH CHECK (
        COALESCE(current_setting('request.jwt.claims', true)::json->>'role','') = 'admin'
    );

-- =========================
-- 6. GRANT PERMISSIONS
-- =========================

-- Grant usage on the table to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON public.document_embeddings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.document_embeddings TO service_role;

-- Grant execute on helper functions
GRANT EXECUTE ON FUNCTION public.match_document_chunks(vector, float, int, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.match_document_chunks(vector, float, int, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_document_chunk_count(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_document_chunk_count(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_document_chunks(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_document_chunks(uuid) TO service_role;

-- =========================
-- 7. CREATE VIEW FOR RAG STATUS
-- =========================

CREATE OR REPLACE VIEW public.v_document_rag_status AS
SELECT
    d.id,
    d.filename,
    d.title,
    d.status,
    d.created_by,
    d.created_at,
    COALESCE(de.chunk_count, 0) AS chunk_count,
    CASE
        WHEN de.chunk_count > 0 THEN true
        ELSE false
    END AS has_embeddings,
    de.last_embedded_at
FROM public.documents d
LEFT JOIN (
    SELECT
        document_id,
        COUNT(*) AS chunk_count,
        MAX(created_at) AS last_embedded_at
    FROM public.document_embeddings
    GROUP BY document_id
) de ON de.document_id = d.id;

-- Grant access to the view
GRANT SELECT ON public.v_document_rag_status TO authenticated;
GRANT SELECT ON public.v_document_rag_status TO service_role;

-- =========================
-- 8. ADD COMMENTS FOR DOCUMENTATION
-- =========================

COMMENT ON TABLE public.document_embeddings IS 'Stores document chunks and their vector embeddings for RAG (Retrieval-Augmented Generation) queries';
COMMENT ON COLUMN public.document_embeddings.document_id IS 'Foreign key to documents table (UUID)';
COMMENT ON COLUMN public.document_embeddings.chunk_id IS 'Unique identifier for this chunk (format: {document_id}_chunk_{index})';
COMMENT ON COLUMN public.document_embeddings.chunk_text IS 'The actual text content of the chunk';
COMMENT ON COLUMN public.document_embeddings.embedding IS '768-dimensional vector embedding generated by AI model';
COMMENT ON COLUMN public.document_embeddings.metadata IS 'Additional metadata (chunk_index, start_pos, end_pos, etc.)';

COMMENT ON FUNCTION public.match_document_chunks IS 'Performs vector similarity search to find relevant chunks for RAG queries';
COMMENT ON FUNCTION public.get_document_chunk_count IS 'Returns the number of chunks stored for a document';
COMMENT ON FUNCTION public.delete_document_chunks IS 'Deletes all chunks for a document (returns count deleted)';

-- =========================
-- 9. RECORD MIGRATION IN HISTORY
-- =========================

INSERT INTO public.migration_history (version, description, checksum)
VALUES (
    '002_rag_embeddings_schema',
    'Fix RAG embeddings schema: pgvector extension, document_id type (UUID), foreign key constraint, indexes, helper functions, RLS policies',
    'sha256:' || encode(digest('002_rag_embeddings_schema_2025_12_04', 'sha256'), 'hex')
)
ON CONFLICT (version) DO NOTHING;

COMMIT;

-- =========================
-- 10. VERIFICATION QUERIES
-- =========================

-- Verify pgvector extension is enabled
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';

-- Check table exists and has correct structure
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'document_embeddings'
ORDER BY ordinal_position;

-- Check foreign key constraint exists
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
JOIN information_schema.referential_constraints AS rc
    ON tc.constraint_name = rc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name = 'document_embeddings';

-- Check indexes exist
SELECT
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'document_embeddings'
ORDER BY indexname;

-- Check RLS policies
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies
WHERE tablename = 'document_embeddings';

-- Check helper functions exist
SELECT
    routine_name,
    routine_type,
    data_type AS return_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name LIKE '%document%chunk%'
ORDER BY routine_name;

-- Test the functions work
SELECT public.get_document_chunk_count('00000000-0000-0000-0000-000000000000'::uuid);
