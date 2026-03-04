import { hashPin, getDb, rowToUser } from '@/lib/db';
import type { User } from '@/types';

/** Validate a user's PIN. Returns the User if valid, null if PIN is wrong. */
export function validatePin(userId: string, pin: string): User | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string,unknown> | undefined;
  if (!row) return null;
  const user = rowToUser(row);
  // If user has no PIN, any (or empty) PIN is accepted
  if (!user.pinHash) return user;
  if (user.pinHash === hashPin(pin)) return user;
  return null;
}

/** Check if a user requires a PIN. */
export function requiresPin(userId: string): boolean {
  const db = getDb();
  const row = db.prepare('SELECT pin_hash FROM users WHERE id = ?').get(userId) as { pin_hash: string | null } | undefined;
  return !!(row?.pin_hash);
}

/** Set or update a user's PIN. Pass null to remove. */
export function setPin(userId: string, pin: string | null): void {
  const db = getDb();
  const hash = pin ? hashPin(pin) : null;
  db.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').run(hash, userId);
}

/** Check if a user is an admin. */
export function isAdmin(userId: string): boolean {
  const db = getDb();
  const row = db.prepare('SELECT role FROM users WHERE id = ?').get(userId) as { role?: string } | undefined;
  return row?.role === 'admin';
}
