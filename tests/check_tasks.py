#!/usr/bin/env python3
"""Quick script to check tasks in database"""
import psycopg2
import os
from dotenv import load_dotenv

load_dotenv()

conn = psycopg2.connect(os.getenv('DATABASE_URL'))
cur = conn.cursor()

# First check what columns exist in tasks table
cur.execute("""
    SELECT column_name, data_type
    FROM information_schema.columns
    WHERE table_name = 'tasks'
    ORDER BY ordinal_position
""")
columns = cur.fetchall()
print('Tasks table columns:')
for col in columns:
    print(f'  - {col[0]} ({col[1]})')

# Count total tasks
cur.execute('SELECT COUNT(*) FROM tasks')
count = cur.fetchone()[0]
print(f'\nTotal tasks in database: {count}')

# Get recent tasks if any columns have email
if count > 0:
    # Try to query with available columns
    cur.execute('''
        SELECT id, document_id, title, status
        FROM tasks
        ORDER BY created_at DESC
        LIMIT 5
    ''')
    tasks = cur.fetchall()

    if tasks:
        print('\nRecent tasks:')
        for t in tasks:
            doc_id = t[1][:8] + '...' if t[1] else 'None'
            print(f'  ID: {t[0][:8]}... | Doc: {doc_id} | Title: {t[2]} | Status: {t[3]}')

cur.close()
conn.close()
