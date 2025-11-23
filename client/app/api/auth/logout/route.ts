import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) return NextResponse.json({ success: false, error: 'No token provided', code: 'AUTH_REQUIRED' }, { status: 401 });

    const token = authHeader.substring(7);
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    let userId: string | undefined;
    try {
      const { payload } = await jwtVerify(token, secret);
      userId = payload.id as string;
    } catch (e) {
      console.warn('Invalid token during logout', e);
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) console.warn('Supabase signOut error', error);

    if (userId) {
      await supabase.from('user_activity').insert({ user_id: userId, activity_type: 'LOGOUT', description: 'User logged out', resource_type: 'auth', resource_id: userId });
    }

    return NextResponse.json({ success: true, message: 'Logout successful' });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
