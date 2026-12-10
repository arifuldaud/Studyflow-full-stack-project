import { NextResponse } from "next/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { users } from "@/src/db/schema";
import { createSession } from "@/src/lib/auth";

const bodySchema = z.object({ idToken: z.string().min(1).max(10_000) });
const firebaseKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

export async function POST(request: Request) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) return NextResponse.json({ message: "Firebase sign-in is not configured on the server." }, { status: 500 });
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) {
    return NextResponse.json({ message: "Server authentication is not configured." }, { status: 500 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "A Firebase sign-in token is required." }, { status: 400 });

  let firebaseUid: string;
  let email: string;
  let displayName: string | null = null;
  try {
    const { payload } = await jwtVerify(parsed.data.idToken, firebaseKeys, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    if (typeof payload.sub !== "string" || !payload.sub || typeof payload.email !== "string" || payload.email_verified !== true) {
      return NextResponse.json({ message: "Use a Google account with a verified email address." }, { status: 401 });
    }
    firebaseUid = payload.sub;
    email = payload.email.trim().toLowerCase();
    displayName = typeof payload.name === "string" ? payload.name.trim().slice(0, 80) : null;
  } catch {
    return NextResponse.json({ message: "Google sign-in token is invalid or expired." }, { status: 401 });
  }

  try {
    const db = getDb();
    let [user] = await db.select().from(users).where(eq(users.firebaseUid, firebaseUid)).limit(1);
    if (!user) {
      const [emailMatch] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (emailMatch) {
        return NextResponse.json({ message: "An account with this email already exists. Sign in with your password first." }, { status: 409 });
      }
      [user] = await db.insert(users).values({ email, firebaseUid, passwordHash: null, displayName })
        .returning();
    } else if (!user.displayName && displayName) {
      [user] = await db.update(users).set({ displayName }).where(eq(users.id, user.id)).returning();
    }
    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, email: user.email } });
  } catch (error) {
    console.error("Firebase sign-in failed", error);
    return NextResponse.json({ message: "Could not finish Google sign-in. Try again." }, { status: 500 });
  }
}
