import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { users } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";

const settingsSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  theme: z.enum(["light", "dark"]).optional(),
  weeklyGoalMinutes: z.number().int().min(30).max(10080).optional(),
  focusMinutes: z.number().int().min(1).max(90).optional(),
  shortBreakMinutes: z.number().int().min(1).max(90).optional(),
  longBreakMinutes: z.number().int().min(1).max(90).optional(),
  emailNotifications: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0);

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to view settings." }, { status: 401 });
  try {
    const [user] = await getDb().select({ id: users.id, email: users.email, displayName: users.displayName, theme: users.theme, weeklyGoalMinutes: users.weeklyGoalMinutes, focusMinutes: users.focusMinutes, shortBreakMinutes: users.shortBreakMinutes, longBreakMinutes: users.longBreakMinutes, emailNotifications: users.emailNotifications })
      .from(users).where(eq(users.id, userId)).limit(1);
    return user ? NextResponse.json({ user }) : NextResponse.json({ message: "User not found." }, { status: 404 });
  } catch (error) {
    console.error("Settings load failed", error);
    return NextResponse.json({ message: "Could not load settings." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to update settings." }, { status: 401 });
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check your settings and try again." }, { status: 400 });
  try {
    const [user] = await getDb().update(users).set(parsed.data).where(eq(users.id, userId))
      .returning({ id: users.id, email: users.email, displayName: users.displayName, theme: users.theme, weeklyGoalMinutes: users.weeklyGoalMinutes, focusMinutes: users.focusMinutes, shortBreakMinutes: users.shortBreakMinutes, longBreakMinutes: users.longBreakMinutes, emailNotifications: users.emailNotifications });
    return user ? NextResponse.json({ user }) : NextResponse.json({ message: "User not found." }, { status: 404 });
  } catch (error) {
    console.error("Settings update failed", error);
    return NextResponse.json({ message: "Could not save settings." }, { status: 500 });
  }
}
