import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { users } from "@/src/db/schema";
import { createSession } from "@/src/lib/auth";

const inputSchema = z.object({
  username: z.string().trim().min(2).max(30),
  email: z.email().transform((email) => email.trim().toLowerCase()),
  password: z.string().min(8).max(72),
});

export async function POST(request: Request) {
  try {
    if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
      return NextResponse.json({ message: "Server authentication is not configured." }, { status: 500 });
    }
    const parsed = inputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ message: "Enter a username between 2 and 30 characters, a valid email, and a password of at least 8 characters." }, { status: 400 });
    const db = getDb();
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, parsed.data.email)).limit(1);
    if (existing.length) return NextResponse.json({ message: "An account with this email already exists." }, { status: 409 });
    const passwordHash = await hash(parsed.data.password, 12);
    const [user] = await db.insert(users).values({ displayName: parsed.data.username, email: parsed.data.email, passwordHash }).returning({ id: users.id, email: users.email, displayName: users.displayName });
    await createSession(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Registration failed", error);
    return NextResponse.json({ message: "Could not create account. Check the server configuration and try again." }, { status: 500 });
  }
}
