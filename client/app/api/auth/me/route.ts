import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) return NextResponse.json({ success: false, error: 'Authentication required', code: 'AUTH_REQUIRED' }, { status: 401 });

    const token = authHeader.substring(7);
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);
    const userId = payload.id as string;

    const supabase = createClient();
    const { data: user, error } = await supabase.from('user').select('id, email, name, role, department, avatar_url, created_at, updated_at').eq('id', userId).single();
    if (error || !user) return NextResponse.json({ success: false, error: 'User not found', code: 'USER_NOT_FOUND' }, { status: 404 });

    const { data: stats } = await supabase.from('user_dashboard_stats').select('*').eq('user_id', userId).single();

    return NextResponse.json({ success: true, data: { user, stats: stats || {} } });
  } catch (error) {
    console.error('Auth verification error:', error);
    if (error instanceof Error && error.message.includes('expired')) return NextResponse.json({ success: false, error: 'Token expired', code: 'TOKEN_EXPIRED' }, { status: 401 });
    return NextResponse.json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
