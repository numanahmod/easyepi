
import { NextResponse, connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "আপনি Login করা নেই।",
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        assignedBlocks: user.assignedBlocks,
      },
    });
  } catch (error) {
    console.error("Current user API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "ব্যবহারকারীর তথ্য পাওয়া যায়নি।",
      },
      { status: 500 }
    );
  }
}
