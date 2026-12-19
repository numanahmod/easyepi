
import { NextResponse, connection } from "next/server";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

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

export async function PATCH(request, { params }) {
  await connection();

  try {
    // শুধু সক্রিয় Admin এই কাজ করতে পারবেন।
    const admin = await getCurrentUser();

    if (!admin || admin.role !== "admin" || !admin.isActive) {
      return NextResponse.json(
        {
          success: false,
          message: "শুধু Admin এই কাজ করতে পারবেন।",
        },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "সঠিক User ID দেওয়া হয়নি।",
        },
        { status: 400 }
      );
    }

    const body = await request.json();

    await connectDB();

    const user = await User.findById(id);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "ব্যবহারকারী পাওয়া যায়নি।",
        },
        { status: 404 }
      );
    }

    // এই পেইজ থেকে শুধু Health Assistant অ্যাকাউন্ট পরিবর্তন করা যাবে।
    // Admin অ্যাকাউন্ট পরিবর্তন করা যাবে না।
    if (user.role !== "health_assistant") {
      return NextResponse.json(
        {
          success: false,
          message: "এই অ্যাকাউন্ট পরিবর্তন করা যাবে না।",
        },
        { status: 403 }
      );
    }

    const allowedFields = [
      "name",
      "assignedBlocks",
      "isActive",
      "password",
    ];

    const submittedFields = Object.keys(body);

    if (
      submittedFields.length === 0 ||
      submittedFields.some((field) => !allowedFields.includes(field))
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "পরিবর্তনের তথ্য সঠিক নয়।",
        },
        { status: 400 }
      );
    }

    if (Object.hasOwn(body, "name")) {
      if (typeof body.name !== "string") {
        return NextResponse.json(
          { success: false, message: "নাম সঠিক নয়।" },
          { status: 400 }
        );
      }

      const name = body.name.trim();

      if (!name || name.length > 100) {
        return NextResponse.json(
          { success: false, message: "নাম ১ থেকে ১০০ অক্ষরের মধ্যে হতে হবে।" },
          { status: 400 }
        );
      }

      user.name = name;
    }

    if (Object.hasOwn(body, "assignedBlocks")) {
      const assignedBlocks = body.assignedBlocks;

      if (
        !Array.isArray(assignedBlocks) ||
        assignedBlocks.length === 0 ||
        assignedBlocks.some((block) => !BLOCKS.includes(block)) ||
        new Set(assignedBlocks).size !== assignedBlocks.length
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "কমপক্ষে একটি সঠিক ওয়ার্ড নির্বাচন করুন।",
          },
          { status: 400 }
        );
      }

      user.assignedBlocks = assignedBlocks;
    }

    if (Object.hasOwn(body, "isActive")) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { success: false, message: "অ্যাকাউন্টের অবস্থা সঠিক নয়।" },
          { status: 400 }
        );
      }

      user.isActive = body.isActive;
    }

    if (Object.hasOwn(body, "password")) {
      if (
        typeof body.password !== "string" ||
        body.password.length < 12 ||
        body.password.length > 128
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "নতুন পাসওয়ার্ড ১২ থেকে ১২৮ অক্ষরের হতে হবে।",
          },
          { status: 400 }
        );
      }

      user.passwordHash = await bcrypt.hash(body.password, 12);
    }

    await user.save();

    return NextResponse.json({
      success: true,
      message: "ব্যবহারকারীর তথ্য সফলভাবে আপডেট হয়েছে।",
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        assignedBlocks: user.assignedBlocks || [],
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("User update error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "ব্যবহারকারীর তথ্য আপডেট করা যায়নি।",
      },
      { status: 500 }
    );
  }
}
