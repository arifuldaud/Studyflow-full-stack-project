import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { users } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";

const MAX_AVATAR_BYTES = 1024 * 1024;
const avatarSchema = z.object({
  image: z.string().max(Math.ceil(MAX_AVATAR_BYTES * 4 / 3) + 64),
});

function isSupportedImage(dataUrl: string) {
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) return false;

  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > MAX_AVATAR_BYTES) return false;
  if (match[1] === "png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (match[1] === "jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
}

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to view your profile picture." }, { status: 401 });
  try {
    const [user] = await getDb().select({ avatarData: users.avatarData }).from(users).where(eq(users.id, userId)).limit(1);
    return user ? NextResponse.json({ image: user.avatarData }) : NextResponse.json({ message: "User not found." }, { status: 404 });
  } catch (error) {
    console.error("Profile picture load failed", error);
    return NextResponse.json({ message: "Could not load your profile picture." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to update your profile picture." }, { status: 401 });
  const parsed = avatarSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isSupportedImage(parsed.data.image)) {
    return NextResponse.json({ message: "Choose a PNG, JPEG, or WebP image up to 1 MB." }, { status: 400 });
  }
  try {
    await getDb().update(users).set({ avatarData: parsed.data.image }).where(eq(users.id, userId));
    return NextResponse.json({ image: parsed.data.image });
  } catch (error) {
    console.error("Profile picture update failed", error);
    return NextResponse.json({ message: "Could not save your profile picture." }, { status: 500 });
  }
}

export async function DELETE() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to update your profile picture." }, { status: 401 });
  try {
    await getDb().update(users).set({ avatarData: null }).where(eq(users.id, userId));
    return NextResponse.json({ image: null });
  } catch (error) {
    console.error("Profile picture removal failed", error);
    return NextResponse.json({ message: "Could not remove your profile picture." }, { status: 500 });
  }
}
