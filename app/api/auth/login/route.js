
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { createSessionToken, COOKIE_NAME } from "@/lib/auth";



export async function POST(request) {
  try {
    const body = await request.json();

    const email = body.email?.trim().toLowerCase();
    const password = body.password;

    if (!email || !password || typeof password !== "string") {
      return NextResponse.json(
        { success: false, message: "ইমেইল ও পাসওয়ার্ড দিন।" },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user || !user.isActive) {
      return NextResponse.json(
        { success: false, message: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 }
      );
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!isPasswordCorrect) {
      return NextResponse.json(
        { success: false, message: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 }
      );
    }

    const token = await createSessionToken(user._id);

    const response = NextResponse.json({
      success: true,
      message: "Login সফল হয়েছে।",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        assignedBlocks: user.assignedBlocks,
      },
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      { success: false, message: "Login করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
