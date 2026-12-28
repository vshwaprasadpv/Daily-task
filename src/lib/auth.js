import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'creative-team-productivity-secret-key-2026';

export async function verifyPassword(plain, hash) {
  return await bcrypt.compare(plain, hash);
}

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

export async function getAuthenticatedUser() {
  try {
    const cookieStore = await cookies();
    const tokenCookie = cookieStore.get('auth_token');
    if (!tokenCookie) return null;
    const decoded = verifyToken(tokenCookie.value);
    if (!decoded || !decoded.id) return null;

    // Fetch live user record to ensure latest role & active status
    const dbUser = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        department: true,
        profilePictureUrl: true,
        employeeId: true
      }
    });

    if (!dbUser || dbUser.status === 'DISABLED') return null;
    return dbUser;
  } catch (err) {
    return null;
  }
}

export function hasRole(user, allowedRoles) {
  if (!user) return false;
  return allowedRoles.includes(user.role);
}
