import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import Household from "@/models/Household";
import Person from "@/models/Person";

const BLOCKS = ["ক-১", "ক-২", "খ-১", "খ-২", "গ-১", "গ-২", "ঘ-১", "ঘ-২"];

function allowedBlock(user, block) {
  return user.role === "admin" ||
    (user.role === "health_assistant" &&
      Array.isArray(user.assignedBlocks) &&
      user.assignedBlocks.includes(block));
}

function serialize(item) {
  const data = item.toObject();
  return { ...data, id: data._id.toString(), _id: undefined, __v: undefined };
}

export async function GET(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ success: false, message: "অনুগ্রহ করে Login করুন।" }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const block = searchParams.get("block");

    const filter = {};

    if (block) {
      if (!BLOCKS.includes(block) || !allowedBlock(user, block)) {
        return NextResponse.json({ success: false, message: "এই ব্লকে প্রবেশের অনুমতি নেই।" }, { status: 403 });
      }
      filter.blockCode = block;
    } else if (user.role === "health_assistant") {
      filter.blockCode = { $in: user.assignedBlocks || [] };
    }

    if (user.role === "health_assistant") {
      filter.createdBy = user._id;
    }

    const households = await Household.find(filter).sort({ householdNumber: 1 }).lean();

    const ids = households.map((item) => item._id);
    const counts = await Person.aggregate([
      { $match: { householdId: { $in: ids } } },
      { $group: { _id: "$householdId", total: { $sum: 1 } } },
    ]);

    const countMap = new Map(counts.map((item) => [String(item._id), item.total]));

    return NextResponse.json({
      success: true,
      households: households.map((item) => ({
        ...item,
        id: String(item._id),
        memberCount: countMap.get(String(item._id)) || 0,
        _id: undefined,
        __v: undefined,
      })),
    });
  } catch (error) {
    console.error("Household GET:", error);
    return NextResponse.json({ success: false, message: "পরিবারের তথ্য পাওয়া যায়নি।" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ success: false, message: "অনুগ্রহ করে Login করুন।" }, { status: 401 });
    }

    const body = await request.json();

    const blockCode = String(body.blockCode || "").trim();
    const householdNumber = String(body.householdNumber || "").trim();
    const village = String(body.village || "").trim();
    const mobile = String(body.mobile || "").trim();

    if (!BLOCKS.includes(blockCode) || !allowedBlock(user, blockCode)) {
      return NextResponse.json({ success: false, message: "এই ব্লকে নিবন্ধনের অনুমতি নেই।" }, { status: 403 });
    }

    if (!householdNumber || !village) {
      return NextResponse.json({ success: false, message: "পরিবার নম্বর ও গ্রামের নাম দিতে হবে।" }, { status: 400 });
    }

    if (mobile && !/^[0-9]{11}$/.test(mobile)) {
      return NextResponse.json({ success: false, message: "মোবাইল নম্বর ইংরেজি সংখ্যায় ১১ ডিজিট হতে হবে।" }, { status: 400 });
    }

    const household = await Household.create({
      createdBy: user._id,
      blockCode,
      householdNumber,
      village,
      holdingNumber: String(body.holdingNumber || "").trim(),
      address: String(body.address || "").trim(),
      mobile,
      remarks: String(body.remarks || "").trim(),
    });

    return NextResponse.json({
      success: true,
      message: "পরিবার সফলভাবে নিবন্ধিত হয়েছে।",
      household: serialize(household),
    }, { status: 201 });
  } catch (error) {
    console.error("Household POST:", error);
    return NextResponse.json({ success: false, message: "পরিবার নিবন্ধন করা যায়নি।" }, { status: 500 });
  }
}
