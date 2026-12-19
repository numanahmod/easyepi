
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import Person from "@/models/Person";
import Household from "@/models/Household";

const BLOCKS = ["ক-১", "ক-২", "খ-১", "খ-২", "গ-১", "গ-২", "ঘ-১", "ঘ-২"];

function allowedBlock(user, block) {
  return (
    user.role === "admin" ||
    (user.role === "health_assistant" &&
      Array.isArray(user.assignedBlocks) &&
      user.assignedBlocks.includes(block))
  );
}

function ageFromDOB(dob) {
  if (!dob) return null;

  const birth = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();

  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() &&
      today.getDate() < birth.getDate());

  if (beforeBirthday) age--;

  return age >= 0 ? age : null;
}

export async function GET(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "অনুগ্রহ করে Login করুন।" },
        { status: 401 }
      );
    }

    await connectDB();

    const { searchParams } = new URL(request.url);

    const block = searchParams.get("block");
    const village = searchParams.get("village");
    const gender = searchParams.get("gender");
    const minAge = searchParams.get("minAge");
    const maxAge = searchParams.get("maxAge");
    const category = searchParams.get("category");
    const search = searchParams.get("search");

    const filter = {};

    if (block) {
      if (!BLOCKS.includes(block) || !allowedBlock(user, block)) {
        return NextResponse.json(
          { success: false, message: "এই ব্লকে প্রবেশের অনুমতি নেই।" },
          { status: 403 }
        );
      }

      filter.blockCode = block;
    } else if (user.role === "health_assistant") {
      filter.blockCode = { $in: user.assignedBlocks || [] };
    }

    if (user.role === "health_assistant") {
      filter.createdBy = user._id;
    }

    if (village) filter.village = village;

    if (gender && ["পুরুষ", "মহিলা"].includes(gender)) {
      filter.gender = gender;
    }

    // নাম, ব্যক্তির ক্রমিক, পরিবার নম্বর, গ্রাম ও মোবাইল দিয়ে সার্চ।
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { personName: { $regex: escaped, $options: "i" } },
        { personSerial: { $regex: escaped, $options: "i" } },
        { householdNumber: { $regex: escaped, $options: "i" } },
        { village: { $regex: escaped, $options: "i" } },
        { mobile: { $regex: escaped, $options: "i" } },
      ];
    }

    const people = await Person.find(filter)
      .populate("householdId", "householdNumber village")
      .sort({ personName: 1 })
      .lean();

    const filtered = people.filter((person) => {
      const age = ageFromDOB(person.dateOfBirth);

      if (age === null) return false;

      if (minAge !== null && minAge !== "" && age < Number(minAge)) {
        return false;
      }

      if (maxAge !== null && maxAge !== "" && age > Number(maxAge)) {
        return false;
      }

      if (category === "child" && age > 17) return false;
      if (category === "adult" && age < 18) return false;

      return true;
    });

    return NextResponse.json({
      success: true,
      total: filtered.length,
      people: filtered.map((person) => ({
        ...person,

        // পুরোনো রেকর্ডে householdNumber না থাকলে
        // পুরোনো Household থেকে নম্বর দেখাবে।
        householdNumber:
          person.householdNumber ||
          person.householdId?.householdNumber ||
          "",

        id: String(person._id),
        age: ageFromDOB(person.dateOfBirth),
        _id: undefined,
        __v: undefined,
      })),
    });
  } catch (error) {
    console.error("Population GET:", error);

    return NextResponse.json(
      { success: false, message: "ব্যক্তির তথ্য পাওয়া যায়নি।" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "অনুগ্রহ করে Login করুন।" },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();

    const blockCode = String(body.blockCode || "").trim();
    const personSerial = String(body.personSerial || "").trim();
    const householdNumber = String(body.householdNumber || "").trim();
    const personName = String(body.personName || "").trim();
    const gender = String(body.gender || "").trim();
    const dateOfBirth = String(body.dateOfBirth || "").trim();
    const village = String(body.village || "").trim();
    const mobile = String(body.mobile || "").trim();

    if (!BLOCKS.includes(blockCode) || !allowedBlock(user, blockCode)) {
      return NextResponse.json(
        { success: false, message: "এই ব্লকে নিবন্ধনের অনুমতি নেই।" },
        { status: 403 }
      );
    }

    if (!personSerial || !personName || !dateOfBirth || !village) {
      return NextResponse.json(
        {
          success: false,
          message: "ব্যক্তির ক্রমিক, নাম, জন্মতারিখ ও গ্রামের নাম দিতে হবে।",
        },
        { status: 400 }
      );
    }

    if (!["পুরুষ", "মহিলা"].includes(gender)) {
      return NextResponse.json(
        { success: false, message: "সঠিক লিঙ্গ নির্বাচন করুন।" },
        { status: 400 }
      );
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
      Number.isNaN(new Date(`${dateOfBirth}T00:00:00`).getTime()) ||
      dateOfBirth > new Date().toISOString().slice(0, 10)
    ) {
      return NextResponse.json(
        { success: false, message: "সঠিক জন্মতারিখ দিন।" },
        { status: 400 }
      );
    }

    if (mobile && !/^[0-9]{11}$/.test(mobile)) {
      return NextResponse.json(
        {
          success: false,
          message: "মোবাইল নম্বর ইংরেজি সংখ্যায় ১১ ডিজিট হতে হবে।",
        },
        { status: 400 }
      );
    }

    // পুরোনো Household-এর সঙ্গে নতুন রেকর্ড যুক্ত করার প্রয়োজন নেই।
    const person = await Person.create({
      createdBy: user._id,
      householdId: null,
      blockCode,
      personSerial,
      householdNumber,
      personName,
      gender,
      dateOfBirth,
      guardianName: String(body.guardianName || "").trim(),
      relationshipToHead: String(body.relationshipToHead || "").trim(),
      profession: String(body.profession || "").trim(),
      village,
      mobile,
      remarks: String(body.remarks || "").trim(),
    });

    return NextResponse.json(
      {
        success: true,
        message: "ব্যক্তির তথ্য সফলভাবে নিবন্ধিত হয়েছে।",
        person: {
          ...person.toObject(),
          id: String(person._id),
          age: ageFromDOB(person.dateOfBirth),
          _id: undefined,
          __v: undefined,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Population POST:", error);

    return NextResponse.json(
      { success: false, message: "ব্যক্তির তথ্য নিবন্ধন করা যায়নি।" },
      { status: 500 }
    );
  }
}
