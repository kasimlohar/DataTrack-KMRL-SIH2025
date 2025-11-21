import express from 'express';
import { PrismaClient } from '@prisma/client';
import { generateToken } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// Demo login - simplified for hackathon
router.post('/login', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Find or create user (simplified for demo)
    let user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      // Auto-create demo users
      const department = email.includes('engineer') ? 'ENGINEERING' :
                        email.includes('safety') ? 'SAFETY' :
                        email.includes('admin') ? 'ADMINISTRATION' : 'GENERAL';
      
      const role = email.includes('admin') ? 'ADMIN' :
                   email.includes('manager') ? 'MANAGER' :
                   email.includes('officer') ? 'OFFICER' : 'USER';

      user = await prisma.user.create({
        data: {
          email,
          name: email.split('@')[0].replace('.', ' ').toUpperCase(),
          role,
          department
        }
      });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          department: user.department
        },
        token
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

export default router;