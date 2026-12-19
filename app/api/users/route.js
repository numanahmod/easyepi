
import { NextResponse, connection } from "next/server";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import User from "@/models/User";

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

async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user || user.role !== "admin" || !user.isActive) {
    return null;
  }

  return user;
}

// সব ব্যবহারকারীর তালিকা: শুধু Admin
export async function GET() {
  await connection();

  try {
    const admin = await requireAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "শুধু Admin এই কাজ করতে পারবেন।" },
        { status: 403 }
      );
    }

    await connectDB();

    const users = await User.find({})
      .select("name email role assignedBlocks isActive createdAt")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      users: users.map((user) => ({
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        assignedBlocks: user.assignedBlocks || [],
        isActive: user.isActive,
        createdAt: user.createdAt,
      })),
    });
  } catch (error) {
    console.error("Users GET error:", error);

    return NextResponse.json(
      { success: false, message: "ব্যবহারকারীদের তালিকা পাওয়া যায়নি।" },
      { status: 500 }
    );
  }
}

// নতুন Health Assistant তৈরি: শুধু Admin
export async function POST(request) {
  await connection();

  try {
    const admin = await requireAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "শুধু Admin এই কাজ করতে পারবেন।" },
        { status: 403 }
      );
    }

    const body = await request.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password = body.password;

    const assignedBlocks = body.assignedBlocks;

    if (!name || !email || typeof password !== "string") {
      return NextResponse.json(
        { success: false, message: "নাম, ইমেইল ও পাসওয়ার্ড দিন।" },
        { status: 400 }
      );
    }

    if (name.length > 100 || email.length > 254) {
      return NextResponse.json(
        { success: false, message: "নাম বা ইমেইল অনেক বড়।" },
        { status: 400 }
      );
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { success: false, message: "সঠিক ইমেইল ঠিকানা দিন।" },
        { status: 400 }
      );
    }

    if (password.length < 12 || password.length > 128) {
      return NextResponse.json(
        {
          success: false,
          message: "পাসওয়ার্ড ১২ থেকে ১২৮ অক্ষরের হতে হবে।",
        },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(assignedBlocks) ||
      assignedBlocks.length === 0 ||
      assignedBlocks.some((block) => !BLOCKS.includes(block)) ||
      new Set(assignedBlocks).size !== assignedBlocks.length
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "কমপক্ষে একটি বৈধ ব্লক নির্বাচন করুন।",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          message: "এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে।",
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const newUser = await User.create({
      name,
      email,
      passwordHash,
      role: "health_assistant",
      assignedBlocks,
      isActive: true,
    });

    return NextResponse.json(
      {
        success: true,
        message: "নতুন Health Assistant অ্যাকাউন্ট তৈরি হয়েছে।",
        user: {
          id: newUser._id.toString(),
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          assignedBlocks: newUser.assignedBlocks,
          isActive: newUser.isActive,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: "এই ইমেইল দিয়ে অ্যাকাউন্ট রয়েছে।" },
        { status: 409 }
      );
    }

    console.error("Users POST error:", error);

    return NextResponse.json(
      { success: false, message: "অ্যাকাউন্ট তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }
}
