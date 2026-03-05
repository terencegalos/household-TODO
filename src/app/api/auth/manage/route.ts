import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getDb, rowToUser, hashPin } from '@/lib/db';
import { isAdmin } from '@/lib/auth';
import { getSessionUserId } from '@/lib/session';
import type { UserRole } from '@/types';

interface UserInput {
  name: string;
  role: UserRole;
  avatar: string;
  color: string;
  pin?: string;
}

function unauthorized() {
  return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
}

function normalizeRole(role: string): UserRole {
  if (role === 'admin' || role === 'housekeeper' || role === 'family') return role;
  return 'family';
}

/** POST /api/auth/manage — create user (admin only) */
export async function POST(req: Request) {
  try {
    const { user } = await req.json() as { user?: UserInput };
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId || !isAdmin(sessionUserId)) return unauthorized();
    if (!user?.name?.trim()) return NextResponse.json({ error: 'Name is required' }, { status: 400 });

    const db = getDb();
    const id = `u_${crypto.randomUUID().slice(0, 8)}`;
    db.prepare('INSERT INTO users (id,name,role,avatar,color,pin_hash) VALUES (?,?,?,?,?,?)').run(
      id,
      user.name.trim(),
      normalizeRole(user.role),
      user.avatar?.trim() || '👤',
      user.color?.trim() || 'slate',
      user.pin?.trim() ? hashPin(user.pin.trim()) : null
    );

    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    return NextResponse.json({ ...rowToUser(row), pinHash: undefined, requiresPin: !!row.pin_hash }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/auth/manage]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

/** PATCH /api/auth/manage — update user (admin only) */
export async function PATCH(req: Request) {
  try {
    const { userId, updates } = await req.json() as {
      userId?: string;
      updates?: Partial<UserInput> & { pin?: string | null };
    };
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId || !isAdmin(sessionUserId)) return unauthorized();
    if (!userId || !updates) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });

    const db = getDb();
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as { role?: string } | undefined;
    if (!existing) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const nextRole = updates.role ? normalizeRole(updates.role) : existing.role;
    if (existing.role === 'admin' && nextRole !== 'admin') {
      const count = db.prepare("SELECT COUNT(*) as n FROM users WHERE role = 'admin'").get() as { n: number };
      if (count.n <= 1) return NextResponse.json({ error: 'At least one admin is required' }, { status: 400 });
    }

    db.prepare(
      `UPDATE users SET
         name = COALESCE(?, name),
         role = COALESCE(?, role),
         avatar = COALESCE(?, avatar),
         color = COALESCE(?, color)
       WHERE id = ?`
    ).run(
      updates.name?.trim() || null,
      updates.role ? normalizeRole(updates.role) : null,
      updates.avatar?.trim() || null,
      updates.color?.trim() || null,
      userId
    );

    if (updates.pin !== undefined) {
      const pinHash = updates.pin === null || updates.pin === '' ? null : hashPin(String(updates.pin));
      db.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').run(pinHash, userId);
    }

    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    return NextResponse.json({ ...rowToUser(row), pinHash: undefined, requiresPin: !!row.pin_hash });
  } catch (err) {
    console.error('[PATCH /api/auth/manage]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

/** DELETE /api/auth/manage — delete user (admin only) */
export async function DELETE(req: Request) {
  try {
    const { userId } = await req.json() as { userId?: string };
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId || !isAdmin(sessionUserId)) return unauthorized();
    if (!userId) return NextResponse.json({ error: 'User id required' }, { status: 400 });
    if (sessionUserId === userId) return NextResponse.json({ error: 'You cannot delete your own account' }, { status: 400 });

    const db = getDb();
    const existing = db.prepare('SELECT role FROM users WHERE id = ?').get(userId) as { role?: string } | undefined;
    if (!existing) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    if (existing.role === 'admin') {
      const count = db.prepare("SELECT COUNT(*) as n FROM users WHERE role = 'admin'").get() as { n: number };
      if (count.n <= 1) return NextResponse.json({ error: 'Cannot delete last admin account' }, { status: 400 });
    }

    const tx = db.transaction(() => {
      db.prepare('UPDATE tasks SET created_by = ? WHERE created_by = ?').run(sessionUserId, userId);
      const taskRows = db.prepare('SELECT id, assignee_ids FROM tasks').all() as { id: string; assignee_ids: string }[];
      const updateAssignees = db.prepare('UPDATE tasks SET assignee_ids = ? WHERE id = ?');
      for (const row of taskRows) {
        const arr = JSON.parse(row.assignee_ids || '[]') as string[];
        const next = arr.filter(id => id !== userId);
        if (next.length !== arr.length) updateAssignees.run(JSON.stringify(next), row.id);
      }
      db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    });

    tx();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[DELETE /api/auth/manage]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
