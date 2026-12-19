
import { NextResponse, connection } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import Child from "@/models/Child";

const BLOCKS = [
  "ক-১",
  "ক-২",
  "খ-১",
  "খ-২",
  "গ-১",
  "গ-২",
  "ঘ-১",
  "ঘ-২",
];

export async function GET() {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "অনুমতি নেই। Login করুন।",
        },
        { status: 401 }
      );
    }

    await connectDB();

    let filter = {};

    if (user.role === "admin") {
      // Admin সব স্বাস্থ্য সহকারীর নিবন্ধিত শিশু গণনা করবেন।
      filter = {};
    } else if (user.role === "health_assistant") {
      const assignedBlocks = (user.assignedBlocks || []).filter(
        (block) => BLOCKS.includes(block)
      );

      if (assignedBlocks.length === 0) {
        return NextResponse.json({
          success: true,
          totalRegisteredChildren: 0,
        });
      }

      // শুধু নিজের নিবন্ধিত শিশু এবং নিজের নির্ধারিত ব্লক।
      filter = {
        createdBy: user._id,
        blockCode: { $in: assignedBlocks },
      };
    } else {
      return NextResponse.json(
        {
          success: false,
          message: "অনুমতি নেই।",
        },
        { status: 403 }
      );
    }

    const totalRegisteredChildren =
      await Child.countDocuments(filter);

    return NextResponse.json({
      success: true,
      totalRegisteredChildren,
    });
  } catch (error) {
    console.error("Dashboard Summary Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Dashboard তথ্য লোড করা যায়নি।",
      },
      { status: 500 }
    );
  }
}
