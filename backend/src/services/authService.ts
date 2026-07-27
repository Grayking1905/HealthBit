import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';

import { config } from '../config.js';
import { getPool, type StoredUser } from '../db/index.js';
import type { AuthUser, JwtPayload } from '../types/index.js';

function toAuthUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export async function registerUser(
  email: string,
  password: string,
  name?: string,
): Promise<{ user: AuthUser; token: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const pool = getPool();

  const [existingRows] = await pool.query<StoredUser[]>(
    'SELECT id FROM users WHERE email = ? LIMIT 1',
    [normalizedEmail],
  );

  if (existingRows[0]) {
    throw new Error('Email already registered');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user: StoredUser = {
    id: randomUUID(),
    email: normalizedEmail,
    password_hash: passwordHash,
    name: name?.trim() || null,
    role: 'patient',
    created_at: new Date().toISOString(),
  } as StoredUser;

  await pool.query(
    `INSERT INTO users (id, email, password_hash, name, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [user.id, user.email, user.password_hash, user.name, user.role, user.created_at],
  );

  const token = createToken(user);
  return { user: toAuthUser(user), token };
}

export async function loginUser(
  email: string,
  password: string,
): Promise<{ user: AuthUser; token: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const pool = getPool();

  const [rows] = await pool.query<StoredUser[]>(
    'SELECT * FROM users WHERE email = ? LIMIT 1',
    [normalizedEmail],
  );

  const user = rows[0];
  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    throw new Error('Invalid email or password');
  }

  return { user: toAuthUser(user), token: createToken(user) };
}

export async function getUserById(userId: string): Promise<AuthUser | null> {
  const pool = getPool();
  const [rows] = await pool.query<StoredUser[]>(
    'SELECT * FROM users WHERE id = ? LIMIT 1',
    [userId],
  );

  const user = rows[0];
  return user ? toAuthUser(user) : null;
}

function createToken(user: StoredUser): string {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
  };

  return jwt.sign(payload, config.jwtSecret, { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwtSecret) as JwtPayload;
}
