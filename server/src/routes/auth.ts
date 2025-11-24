import express, { Request, Response } from 'express';
import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';
import { createClient } from '../config/database.ts';

const router = express.Router();

// Base auth info endpoint
router.get('/', (req: Request, res: Response) => {
  res.json({
    service: 'DataTrack Authentication Service',
    version: '1.0.0',
    status: 'Active',
    endpoints: {
      'GET /health': 'Service health check',
      'POST /login': 'User authentication',
      'POST /logout': 'User logout',
      'POST /register': 'User registration',
      'GET /me': 'Get current user info (requires token)'
    },
    documentation: '/api/auth/health',
    timestamp: new Date().toISOString()
  });
});

// Type for authenticated requests
interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    department: string;
    avatar_url?: string;
  };
}

// Middleware to validate JWT tokens
export async function validateAuth(req: Request, res: Response, next: Function) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'No token provided', code: 'NO_TOKEN' });
    }

    const token = authHeader.substring(7);
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);

    const supabase = createClient();
    const { data: user, error } = await supabase
      .from('user')
      .select('id, email, name, role, department, avatar_url')
      .eq('id', payload.id as string)
      .single();

    if (error || !user) {
      return res.status(401).json({ success: false, error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    // Add user to request object with proper typing
    (req as AuthenticatedRequest).user = user;
    next();
  } catch (error) {
    console.error('Auth validation error:', error);
    if (error?.constructor.name === 'JWTExpired') {
      return res.status(401).json({ success: false, error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, error: 'Invalid token', code: 'INVALID_TOKEN' });
  }
}

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  department: z.enum([
    'OPERATIONS', 'ENGINEERING', 'MAINTENANCE', 'SAFETY', 'FINANCE', 'HR', 'LEGAL', 'IT', 'PROCUREMENT', 'CUSTOMER_RELATIONS'
  ]),
  role: z.enum(['STAFF', 'ENGINEER', 'OFFICER', 'SUPERVISOR']).optional(),
});

// Health check endpoint
router.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'OK',
    service: 'Auth Service',
    endpoints: {
      'POST /login': 'User login',
      'POST /logout': 'User logout',
      'POST /register': 'User registration',
      'GET /me': 'Get current user (requires auth)',
      'GET /health': 'Service health check'
    },
    timestamp: new Date().toISOString()
  });
});

// Login endpoint
router.post('/login', async (req: Request, res: Response) => {
  try {
    console.log('🔐 Login attempt for:', req.body?.email);
    const body = req.body;
    const validation = loginSchema.safeParse(body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { email, password } = validation.data;

    const supabase = createClient();
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    console.log('🔐 Supabase auth response:', {
      hasUser: !!authData?.user,
      error: authError?.message,
      userId: authData?.user?.id
    });
    if (authError || !authData.user) {
      const message = authError?.message || 'Invalid credentials';
      console.log('❌ Login failed for:', email, 'Error:', message);
      if (message.toLowerCase().includes('email') && message.toLowerCase().includes('confirm')) {
        return res.status(401).json({ success: false, error: 'Email not verified', code: 'EMAIL_NOT_VERIFIED' });
      }
      return res.status(401).json({ success: false, error: 'Invalid credentials', code: 'INVALID_CREDENTIALS' });
    }

    // Attempt to fetch existing profile; if missing, create a minimal one
    let userProfile = await supabase
      .from('user')
      .select('id, email, name, role, department, avatar_url')
      .eq('id', authData.user.id)
      .single();
    let user = userProfile.data;
    if (!user) {
      const fallbackProfile = {
        id: authData.user.id,
        email: authData.user.email!,
        name: (authData.user.user_metadata as any)?.name || 'User',
        role: (authData.user.user_metadata as any)?.role || 'STAFF',
        department: (authData.user.user_metadata as any)?.department || 'OPERATIONS'
      };
      const created = await supabase
        .from('user')
        .upsert(fallbackProfile, { onConflict: 'id' })
        .select('id, email, name, role, department, avatar_url')
        .single();
      user = created.data || fallbackProfile as any;
    }
    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found', code: 'USER_NOT_FOUND' });
    }

    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const token = await new SignJWT({ id: user.id, email: user.email, role: user.role, department: user.department })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('7d')
      .sign(secret);

    await supabase.from('user_activity').insert({
      user_id: user.id,
      activity_type: 'LOGIN',
      description: 'User logged in',
      resource_type: 'auth',
      resource_id: user.id,
    });

    console.log('✅ Login successful for:', user.email);
    return res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, name: user.name, role: user.role, department: user.department, avatar_url: user.avatar_url },
        token,
        session: authData.session ?? null,
      },
      message: 'Login successful',
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' });
  }
});

// Logout endpoint
router.post('/logout', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'No token provided', code: 'NO_TOKEN' });
    }

    const token = authHeader.substring(7);
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    let userId: string | undefined;
    try {
      const { payload } = await jwtVerify(token, secret);
      userId = payload.id as string;
    } catch (e) {
      // Token is invalid, but we'll still try to sign out from Supabase
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) console.warn('Supabase signOut error', error);

    if (userId) {
      await supabase.from('user_activity').insert({ user_id: userId, activity_type: 'LOGOUT', description: 'User logged out', resource_type: 'auth', resource_id: userId });
    }

    return res.json({ success: true, message: 'Logout successful' });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' });
  }
});

// Get current user endpoint (using auth middleware)
router.get('/me', validateAuth, async (req: Request, res: Response) => {
  try {
    const user = (req as AuthenticatedRequest).user;
    return res.json({ success: true, data: { user } });
  } catch (error) {
    console.error('Me endpoint error:', error);
    return res.status(500).json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' });
  }
});

// Register endpoint
router.post('/register', async (req: Request, res: Response) => {
  try {
    const body = req.body;
    const validation = registerSchema.safeParse(body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { email, password, name, department, role = 'STAFF' } = validation.data;

    const supabase = createClient();

    // Check if user already exists and delete if so (for demo/dev purposes)
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const existingUser = existingUsers?.users.find(u => u.email === email);

    if (existingUser) {
      // Delete existing user to allow re-registration with new password
      await supabase.auth.admin.deleteUser(existingUser.id);
      // Also delete from user table
      await supabase.from('user').delete().eq('email', email);
    }

    // Use admin createUser to immediately confirm email for demo flow
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, department, role }
    });

    if (authError) {
      return res.status(400).json({ success: false, error: authError.message, code: 'REGISTRATION_ERROR' });
    }

    if (!authData.user) {
      return res.status(400).json({ success: false, error: 'Registration failed', code: 'REGISTRATION_FAILED' });
    }

    // Create user record (handle duplicate gracefully)
    // Service role should bypass RLS - use INSERT without SELECT to avoid recursion
    try {
      const { error: insertError } = await supabase
        .from('user')
        .insert({
          id: authData.user.id,
          email,
          name,
          role,
          department,
          email_verified: true,
          is_active: true
        });

      if (insertError) {
        // If duplicate, update instead
        if (insertError.code === '23505') {
          console.log('User exists, updating profile');
          const { error: updateError } = await supabase
            .from('user')
            .update({ name, role, department, updated_at: new Date().toISOString() })
            .eq('id', authData.user.id);

          if (updateError) {
            console.error('User update error:', updateError);
          }
        } else {
          console.error('User creation error:', insertError);
          // Return success anyway since auth user was created
          return res.status(201).json({
            success: true,
            data: { user: { id: authData.user.id, email, name, role, department } },
            message: 'Registration successful. Profile sync may be delayed.'
          });
        }
      }

      // Return the user data without querying (to avoid RLS)
      return res.status(201).json({
        success: true,
        data: { user: { id: authData.user.id, email, name, role, department } },
        message: 'Registration successful. Please check your email to verify your account.'
      });
    } catch (err: any) {
      console.error('User creation exception:', err);
      // Return success anyway since auth user was created
      return res.status(201).json({
        success: true,
        data: { user: { id: authData.user.id, email, name, role, department } },
        message: 'Registration successful. Profile sync may be delayed.'
      });
    }
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' });
  }
});

export default router;
