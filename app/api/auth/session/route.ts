import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { users } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ user: null });
  try {
    const [user] = await getDb().select({ id: users.id, email: users.email }).from(users).where(eq(users.id, userId)).limit(1);
    return NextResponse.json({ user: user ?? null });
  } catch (error) {
    console.error("Session lookup failed", error);
    return NextResponse.json({ message: "Could not load session." }, { status: 500 });
  }
}
