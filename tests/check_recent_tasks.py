import psycopg2
import os
from dotenv import load_dotenv

load_dotenv('../backend/.env')
conn = psycopg2.connect(os.getenv('SUPABASE_DB_URL'))
cur = conn.cursor()
cur.execute("SELECT id, document_id, title, creator_email, assignee_email, status, created_at FROM tasks ORDER BY created_at DESC LIMIT 5")
rows = cur.fetchall()
print(f'Total tasks: {len(rows)}')
for row in rows:
    doc_id = row[1][:8] + '...' if row[1] else 'None'
    print(f'  {row[0][:8]}... doc={doc_id} title="{row[2]}" creator={row[3]} assignee={row[4]} status={row[5]}')
cur.close()
conn.close()
