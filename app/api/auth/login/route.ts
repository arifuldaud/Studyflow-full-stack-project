import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { users } from "@/src/db/schema";
import { createSession } from "@/src/lib/auth";

const inputSchema = z.object({ email: z.email(), password: z.string().min(1).max(72) });

export async function POST(request: Request) {
  try {
    if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
      return NextResponse.json({ message: "Server authentication is not configured." }, { status: 500 });
    }
    const parsed = inputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ message: "Enter a valid email and password." }, { status: 400 });
    const [user] = await getDb().select({ id: users.id, email: users.email, passwordHash: users.passwordHash }).from(users).where(eq(users.email, parsed.data.email.trim().toLowerCase())).limit(1);
    if (!user?.passwordHash || !(await compare(parsed.data.password, user.passwordHash))) {
      return NextResponse.json({ message: "Email or password is incorrect." }, { status: 401 });
    }
    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, email: user.email } });
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ message: "Could not sign in. Check the server configuration and try again." }, { status: 500 });
  }
}
