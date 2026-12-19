import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    const adminEnvEmail = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const matchesEnvAdmin = Boolean(adminEnvEmail && normalizedEmail === adminEnvEmail);

    if (existing[0]) {
      const user = existing[0];
      if (matchesEnvAdmin && user.role !== 'admin') {
        const [promoted] = await db
          .update(users)
          .set({ role: 'admin', email })
          .where(eq(users.uid, uid))
          .returning();
        return promoted;
      }
      if (email && user.email !== email) {
        const [updated] = await db
          .update(users)
          .set({ email })
          .where(eq(users.uid, uid))
          .returning();
        return updated;
      }
      return user;
    }

    // If no admin exists yet in the database, promote the first authenticated owner
    const [adminCountRow] = await db
      .select({ total: count() })
      .from(users)
      .where(eq(users.role, 'admin'));
    const hasAdmin = Number(adminCountRow?.total ?? 0) > 0;
    const assignedRole = matchesEnvAdmin || !hasAdmin ? 'admin' : 'customer';

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email,
        fullName: displayName ?? '',
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Não foi possível sincronizar a conta neste momento.', { cause: error });
  }
}
