# Core Tables

## documents
- id (UUID, PK)
- title (VARCHAR)
- file_path (TEXT)
- category (VARCHAR)
- department (VARCHAR)
- priority_score (INT)
- created_at (TIMESTAMP)

## document_content
- id (UUID, PK)
- document_id (UUID, FK)
- full_text (TEXT)
- extracted_entities (JSONB)
- summary (TEXT)

## users
- id (UUID, PK)
- email (VARCHAR)
- role (VARCHAR)
- department (VARCHAR)

## notifications
- id (UUID, PK)
- user_id (UUID, FK)
- document_id (UUID, FK)
- message (TEXT)
- read (BOOLEAN)