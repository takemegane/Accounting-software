import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { switchActiveBusiness } from "@/lib/tenant";

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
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

    const { businessId } = await req.json();

    if (!businessId) {
      return NextResponse.json(
        { error: "businessId is required" },
        { status: 400 }
      );
    }

    await switchActiveBusiness(clerkUserId, businessId);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Error switching business:", error);
    const message = error instanceof Error ? error.message : "Failed to switch business";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
