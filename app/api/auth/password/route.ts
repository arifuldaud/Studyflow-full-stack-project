import { NextResponse } from "next/server";
import { compare, hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { users } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";

const passwordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(72) });

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to change your password." }, { status: 401 });
  const parsed = passwordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "New passwords must be at least 8 characters." }, { status: 400 });
  try {
    const db = getDb();
    const [user] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, userId)).limit(1);
    if (!user?.passwordHash) return NextResponse.json({ message: "This account uses Google sign-in, so it has no StudyFlow password." }, { status: 400 });
    if (!(await compare(parsed.data.currentPassword, user.passwordHash))) return NextResponse.json({ message: "Current password is incorrect." }, { status: 400 });
    await db.update(users).set({ passwordHash: await hash(parsed.data.newPassword, 12) }).where(eq(users.id, userId));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Password change failed", error);
    return NextResponse.json({ message: "Could not change password." }, { status: 500 });
  }
}
