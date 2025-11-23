import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { createClient } from '@/lib/supabase/server';
import crypto from 'crypto';

interface AuthUser { id: string; email: string; role: string; department: string }

async function validateAuth(request: NextRequest): Promise<AuthUser | null> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) return null;
    const token = authHeader.substring(7);
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);
    const supabase = createClient();
    const { data: user, error } = await supabase.from('user').select('id, email, role, department').eq('id', payload.id as string).single();
    if (error || !user) return null;
    return user as AuthUser;
  } catch (error) {
    console.error('Auth validation error:', error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await validateAuth(request);
    if (!user) return NextResponse.json({ success: false, error: 'Authentication required', code: 'AUTH_REQUIRED' }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const metadata = formData.get('metadata') as string | null;
    if (!file) return NextResponse.json({ success: false, error: 'No file provided', code: 'VALIDATION_ERROR' }, { status: 400 });

    const MAX_SIZE = 10 * 1024 * 1024;
    const ALLOWED_TYPES = ['application/pdf','image/jpeg','image/png','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (file.size > MAX_SIZE) return NextResponse.json({ success: false, error: 'File size exceeds 10MB limit', code: 'FILE_TOO_LARGE' }, { status: 400 });
    if (!ALLOWED_TYPES.includes(file.type)) return NextResponse.json({ success: false, error: 'Invalid file type', code: 'INVALID_FILE_TYPE' }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    const supabase = createClient();
    const { data: existingDoc } = await supabase.from('document').select('id, title').eq('hash_sha256', fileHash).eq('deleted_at', null).single();
    if (existingDoc) return NextResponse.json({ success: false, error: `Duplicate file detected. Already exists as: ${existingDoc.title}`, code: 'DUPLICATE_FILE', data: { existing_document_id: existingDoc.id } }, { status: 409 });

    const fileName = `${user.id}/${Date.now()}-${file.name}`;
    const { data: uploadData, error: uploadError } = await supabase.storage.from('documents').upload(fileName, buffer, { contentType: file.type, cacheControl: '3600', upsert: false });
    if (uploadError) { console.error('Storage upload error:', uploadError); return NextResponse.json({ success: false, error: 'Failed to upload file', code: 'UPLOAD_ERROR' }, { status: 500 }); }

    const { data: publicData } = supabase.storage.from('documents').getPublicUrl(fileName) as any;
    const publicUrl = publicData?.publicUrl ?? null;

    let parsedMetadata: Record<string, any> = {};
    if (metadata) {
      try { parsedMetadata = JSON.parse(metadata); } catch (e) { console.warn('Failed to parse metadata', e); }
    }

    const { data: document, error: dbError } = await supabase.from('document').insert({
      title: file.name,
      original_filename: file.name,
      file_path: fileName,
      storage_path: uploadData?.path ?? fileName,
      file_size: file.size,
      mime_type: file.type,
      hash_sha256: fileHash,
      source_type: 'upload',
      processing_status: 'PENDING',
      created_by: user.id,
      department: user.department,
      created_at: new Date().toISOString(),
      ...parsedMetadata,
    }).select().single();

    if (dbError) {
      console.error('Database insert error:', dbError);
      await supabase.storage.from('documents').remove([fileName]);
      return NextResponse.json({ success: false, error: 'Failed to create document record', code: 'DATABASE_ERROR' }, { status: 500 });
    }

    await supabase.from('user_activity').insert({ user_id: user.id, activity_type: 'CREATE', description: `Uploaded document: ${file.name}`, resource_type: 'document', resource_id: document.id });

    // trigger processing (fire-and-forget)
    try {
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/documents/${document.id}/process`, { method: 'POST', headers: { Authorization: request.headers.get('authorization') || '', 'Content-Type': 'application/json' }, body: JSON.stringify({ id: document.id }) }).catch(e => console.error('Trigger processing failed', e));
    } catch (e) { console.warn('Trigger processing exception', e); }

    return NextResponse.json({ success: true, data: { id: document.id, title: document.title, file_size: document.file_size, mime_type: document.mime_type, processing_status: document.processing_status, created_at: document.created_at, url: publicUrl }, message: 'File uploaded successfully. Processing started.' }, { status: 201 });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
