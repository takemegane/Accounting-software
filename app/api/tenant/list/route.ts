import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getUserBusinesses } from "@/lib/tenant";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const hasClerk = Boolean(
      process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
    );

    let clerkUserId: string | null = null;
    if (hasClerk) {
      const authResult = await auth();
      clerkUserId = authResult.userId;
    } else {
      clerkUserId = "demo-user";
    }

    if (!clerkUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const businesses = await getUserBusinesses(clerkUserId);

    return NextResponse.json({ businesses });
  } catch (error: unknown) {
    console.error("Error fetching businesses:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch businesses";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
