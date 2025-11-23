import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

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
    return null;
  }
}

interface RouteContext { params: { id: string } }

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const user = await validateAuth(request);
    if (!user) return NextResponse.json({ success: false, error: 'Authentication required', code: 'AUTH_REQUIRED' }, { status: 401 });

    const { id } = params;
    const supabase = createClient();
    const { data: document, error } = await supabase.from('document').select(`*, document_content (*), document_classification (*), document_entities (*), user:created_by ( id, name, email, department )`).eq('id', id).eq('deleted_at', null).single();
    if (error || !document) return NextResponse.json({ success: false, error: 'Document not found', code: 'NOT_FOUND' }, { status: 404 });

    const canAccess = document.created_by === user.id || document.department === user.department || ['ADMIN','MANAGER','DIRECTOR'].includes(user.role);
    if (!canAccess) return NextResponse.json({ success: false, error: 'Access forbidden', code: 'FORBIDDEN' }, { status: 403 });

    await supabase.from('user_activity').insert({ user_id: user.id, activity_type: 'READ', description: `Viewed document: ${document.title}`, resource_type: 'document', resource_id: document.id });

    return NextResponse.json({ success: true, data: document });
  } catch (error) {
    console.error('GET /api/documents/[id] error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 });
  }
}

const updateSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  category: z.enum(['ENGINEERING','MAINTENANCE','SAFETY','FINANCIAL','REGULATORY','HR','LEGAL','OPERATIONAL']).optional(),
  subcategory: z.string().max(100).optional(),
  department: z.enum(['OPERATIONS','ENGINEERING','MAINTENANCE','SAFETY','FINANCE','HR','LEGAL','IT','PROCUREMENT','CUSTOMER_RELATIONS']).optional(),
  priority_score: z.number().int().min(1).max(10).optional(),
  compliance_status: z.enum(['PENDING','COMPLIANT','NON_COMPLIANT','OVERDUE','NEEDS_REVIEW']).optional(),
});

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const user = await validateAuth(request);
    if (!user) return NextResponse.json({ success: false, error: 'Authentication required', code: 'AUTH_REQUIRED' }, { status: 401 });

    const { id } = params;
    const supabase = createClient();
    const { data: existing, error: fetchError } = await supabase.from('document').select('created_by, department, title').eq('id', id).eq('deleted_at', null).single();
    if (fetchError || !existing) return NextResponse.json({ success: false, error: 'Document not found', code: 'NOT_FOUND' }, { status: 404 });

    const canEdit = existing.created_by === user.id || existing.department === user.department || ['ADMIN','MANAGER'].includes(user.role);
    if (!canEdit) return NextResponse.json({ success: false, error: 'You do not have permission to edit this document', code: 'FORBIDDEN' }, { status: 403 });

    const body = await request.json();
    const validation = updateSchema.safeParse(body);
    if (!validation.success) return NextResponse.json({ success: false, error: 'Validation failed', code: 'VALIDATION_ERROR', details: validation.error.errors }, { status: 400 });

    const { data: updated, error: updateError } = await supabase.from('document').update({ ...validation.data, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    if (updateError) { console.error('Update error:', updateError); return NextResponse.json({ success: false, error: 'Failed to update document', code: 'DATABASE_ERROR' }, { status: 500 }); }

    await supabase.from('user_activity').insert({ user_id: user.id, activity_type: 'UPDATE', description: `Updated document: ${existing.title}`, resource_type: 'document', resource_id: id, details: validation.data });

    return NextResponse.json({ success: true, data: updated, message: 'Document updated successfully' });
  } catch (error) {
    console.error('PATCH /api/documents/[id] error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    const user = await validateAuth(request);
    if (!user) return NextResponse.json({ success: false, error: 'Authentication required', code: 'AUTH_REQUIRED' }, { status: 401 });

    const { id } = params;
    const supabase = createClient();
    const { data: existing, error: fetchError } = await supabase.from('document').select('created_by, title').eq('id', id).eq('deleted_at', null).single();
    if (fetchError || !existing) return NextResponse.json({ success: false, error: 'Document not found', code: 'NOT_FOUND' }, { status: 404 });

    if (existing.created_by !== user.id && user.role !== 'ADMIN') return NextResponse.json({ success: false, error: 'Only document creator or admin can delete', code: 'FORBIDDEN' }, { status: 403 });

    const { error: deleteError } = await supabase.from('document').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    if (deleteError) { console.error('Delete error:', deleteError); return NextResponse.json({ success: false, error: 'Failed to delete document', code: 'DATABASE_ERROR' }, { status: 500 }); }

    await supabase.from('user_activity').insert({ user_id: user.id, activity_type: 'DELETE', description: `Deleted document: ${existing.title}`, resource_type: 'document', resource_id: id });

    return NextResponse.json({ success: true, message: 'Document deleted successfully' });
  } catch (error) {
    console.error('DELETE /api/documents/[id] error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
