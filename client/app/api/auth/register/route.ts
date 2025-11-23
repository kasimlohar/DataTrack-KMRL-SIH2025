import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  department: z.enum([
    'OPERATIONS','ENGINEERING','MAINTENANCE','SAFETY','FINANCE','HR','LEGAL','IT','PROCUREMENT','CUSTOMER_RELATIONS'
  ]),
  role: z.enum(['STAFF','ENGINEER','OFFICER','SUPERVISOR']).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = registerSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ success: false, error: 'Validation failed', code: 'VALIDATION_ERROR', details: validation.error.errors }, { status: 400 });
    }

    const { email, password, name, department, role = 'STAFF' } = validation.data;
    const supabase = createClient();

    const { data: existingUser } = await supabase.from('user').select('email').eq('email', email).single();
    if (existingUser) return NextResponse.json({ success: false, error: 'User already exists', code: 'USER_EXISTS' }, { status: 409 });

    const { data: authData, error: authError } = await supabase.auth.signUp({ email, password, options: { data: { name, department, role } } });
    if (authError) return NextResponse.json({ success: false, error: authError.message, code: 'AUTH_ERROR' }, { status: 400 });

    const { data: user, error: userError } = await supabase.from('user').insert({ id: authData.user!.id, email, name, department, role, created_at: new Date().toISOString() }).select().single();
    if (userError) {
      // rollback auth user if possible
      try { await supabase.auth.admin.deleteUser(authData.user!.id); } catch (e) { console.warn('Rollback delete user failed', e); }
      return NextResponse.json({ success: false, error: 'Failed to create user record', code: 'DATABASE_ERROR' }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: { user: { id: user.id, email: user.email, name: user.name, role: user.role, department: user.department } }, message: 'Registration successful. Please check your email to verify your account.' }, { status: 201 });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 });
  }
}
