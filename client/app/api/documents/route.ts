import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { createClient } from '@/lib/supabase/server';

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

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const user = await validateAuth(request);
    if (!user) return NextResponse.json({ success: false, error: 'Authentication required', code: 'AUTH_REQUIRED' }, { status: 401 });

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '0');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const category = searchParams.get('category');
    const department = searchParams.get('department');
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const priority_min = searchParams.get('priority_min');
    const date_from = searchParams.get('date_from');
    const date_to = searchParams.get('date_to');

    const supabase = createClient();
    let query = supabase.from('document').select(`
      id,
      title,
      original_filename,
      file_size,
      mime_type,
      category,
      subcategory,
      department,
      priority_score,
      processing_status,
      compliance_status,
      classification_confidence,
      created_at,
      updated_at,
      created_by
    `, { count: 'exact' }).eq('deleted_at', null).order('created_at', { ascending: false });

    if (user.role === 'STAFF' || user.role === 'ENGINEER') {
      query = query.or(`department.eq.${user.department},created_by.eq.${user.id}`);
    } else if (user.role === 'SUPERVISOR' || user.role === 'OFFICER') {
      query = query.eq('department', user.department);
    }

    if (category) query = query.eq('category', category);
    if (department && (user.role === 'ADMIN' || user.role === 'MANAGER')) query = query.eq('department', department);
    if (status) query = query.eq('processing_status', status);
    if (search) query = query.or(`title.ilike.%${search}%,original_filename.ilike.%${search}%`);
    if (priority_min) query = query.gte('priority_score', parseInt(priority_min));
    if (date_from) query = query.gte('created_at', date_from);
    if (date_to) query = query.lte('created_at', date_to);

    const from = page * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) { console.error('Database query error:', error); return NextResponse.json({ success: false, error: 'Failed to fetch documents', code: 'DATABASE_ERROR' }, { status: 500 }); }

    return NextResponse.json({ success: true, data: { documents: data, pagination: { page, limit, total: count || 0, totalPages: Math.ceil((count || 0) / limit), hasMore: count ? count > to + 1 : false } } });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
