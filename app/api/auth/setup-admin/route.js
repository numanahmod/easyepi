
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import crypto from "crypto";
import bcrypt from "bcryptjs";

import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";



function safeCompare(a, b) {
  const first = Buffer.from(a);
  const second = Buffer.from(b);

  if (first.length !== second.length) {
    return false;
  }

  return crypto.timingSafeEqual(first, second);
}

export async function POST(request) {
  let lockCreated = false;
  let adminCreated = false;

  try {
    const body = await request.json();

    const name = body.name?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password;
    const setupSecret = body.setupSecret;

    if (
      !name ||
      !email ||
      typeof password !== "string" ||
      typeof setupSecret !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "সব তথ্য সঠিকভাবে দিন।" },
        { status: 400 }
      );
    }

    if (password.length < 12) {
      return NextResponse.json(
        {
          success: false,
          message: "পাসওয়ার্ড কমপক্ষে ১২ অক্ষরের হতে হবে।",
        },
        { status: 400 }
      );
    }

    if (
      name.length > 100 ||
      email.length > 254 ||
      password.length > 128
    ) {
      return NextResponse.json(
        { success: false, message: "তথ্যের দৈর্ঘ্য বেশি।" },
        { status: 400 }
      );
    }

    const expectedSecret = process.env.ADMIN_SETUP_SECRET;

    if (
      !expectedSecret ||
      !safeCompare(setupSecret, expectedSecret)
    ) {
      return NextResponse.json(
        { success: false, message: "Setup Secret সঠিক নয়।" },
        { status: 403 }
      );
    }

    await connectDB();

    // একবারই Admin Setup চালু করার জন্য স্থায়ী Lock
    const locks = mongoose.connection.collection("systemLocks");

    await locks.insertOne({
      _id: "initial-admin-setup",
      createdAt: new Date(),
    });

    lockCreated = true;

    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      await locks.deleteOne({ _id: "initial-admin-setup" });
      lockCreated = false;

      return NextResponse.json(
        {
          success: false,
          message: "Admin ইতিমধ্যে তৈরি করা হয়েছে।",
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await User.create({
      name,
      email,
      passwordHash,
      role: "admin",
      assignedBlocks: [],
      isActive: true,
    });

    adminCreated = true;

    return NextResponse.json({
      success: true,
      message: "প্রথম Admin অ্যাকাউন্ট তৈরি হয়েছে।",
    });
  } catch (error) {
    // Admin তৈরি ব্যর্থ হলে Lock সরিয়ে Setup আবার চালানোর সুযোগ
    if (lockCreated && !adminCreated) {
      try {
        await mongoose.connection
          .collection("systemLocks")
          .deleteOne({ _id: "initial-admin-setup" });
      } catch (cleanupError) {
        console.error("Setup lock cleanup error:", cleanupError);
      }
    }

    if (error.code === 11000) {
      return NextResponse.json(
        {
          success: false,
          message: "Admin Setup ইতিমধ্যে সম্পন্ন বা চালু হয়েছে।",
        },
        { status: 409 }
      );
    }

    console.error("Admin setup error:", error);

    return NextResponse.json(
      { success: false, message: "Admin তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }
}
