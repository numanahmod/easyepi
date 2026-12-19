
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import Person from "@/models/Person";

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

  if (
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() &&
      today.getDate() < birth.getDate())
  ) {
    age--;
  }

  return age >= 0 ? age : null;
}

async function getAuthorizedPerson(id, user) {
  if (!mongoose.isValidObjectId(id)) {
    return { error: "সঠিক আইডি পাওয়া যায়নি।", status: 400 };
  }

  await connectDB();

  const filter = { _id: id };

  if (user.role === "health_assistant") {
    filter.createdBy = user._id;
  } else if (user.role !== "admin") {
    return { error: "আপনার এই কাজের অনুমতি নেই।", status: 403 };
  }

  const person = await Person.findOne(filter);

  if (!person) {
    return {
      error: "ব্যক্তির তথ্য পাওয়া যায়নি অথবা এটি আপনার নিবন্ধিত তথ্য নয়।",
      status: 404,
    };
  }

  if (!allowedBlock(user, person.blockCode)) {
    return { error: "এই ব্লকে আপনার প্রবেশের অনুমতি নেই।", status: 403 };
  }

  return { person };
}

export async function PUT(request, { params }) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "অনুগ্রহ করে Login করুন।" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const result = await getAuthorizedPerson(id, user);

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    const { person } = result;
    const body = await request.json();

    const allowedFields = [
      "personSerial",
      "householdNumber",
      "personName",
      "gender",
      "dateOfBirth",
      "guardianName",
      "relationshipToHead",
      "profession",
      "village",
      "mobile",
      "remarks",
    ];

    for (const field of allowedFields) {
      if (!Object.hasOwn(body, field)) continue;

      if (typeof body[field] !== "string") {
        return NextResponse.json(
          { success: false, message: "তথ্যের ধরন সঠিক নয়।" },
          { status: 400 }
        );
      }

      person[field] = body[field].trim();
    }

    if (
      !person.personSerial ||
      !person.personName ||
      !person.dateOfBirth ||
      !person.village
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "ব্যক্তির ক্রমিক, নাম, জন্মতারিখ ও গ্রামের নাম দিতে হবে।",
        },
        { status: 400 }
      );
    }

    if (!["পুরুষ", "মহিলা"].includes(person.gender)) {
      return NextResponse.json(
        { success: false, message: "সঠিক লিঙ্গ নির্বাচন করুন।" },
        { status: 400 }
      );
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(person.dateOfBirth) ||
      Number.isNaN(new Date(`${person.dateOfBirth}T00:00:00`).getTime()) ||
      person.dateOfBirth > new Date().toISOString().slice(0, 10)
    ) {
      return NextResponse.json(
        { success: false, message: "সঠিক জন্মতারিখ দিন।" },
        { status: 400 }
      );
    }

    if (person.mobile && !/^[0-9]{11}$/.test(person.mobile)) {
      return NextResponse.json(
        {
          success: false,
          message: "মোবাইল নম্বর ইংরেজি সংখ্যায় ১১ ডিজিট হতে হবে।",
        },
        { status: 400 }
      );
    }

    await person.save();

    return NextResponse.json({
      success: true,
      message: "ব্যক্তির তথ্য সফলভাবে আপডেট হয়েছে।",
      person: {
        ...person.toObject(),
        id: String(person._id),
        age: ageFromDOB(person.dateOfBirth),
        _id: undefined,
        __v: undefined,
      },
    });
  } catch (error) {
    console.error("Population PUT:", error);

    return NextResponse.json(
      { success: false, message: "ব্যক্তির তথ্য আপডেট করা যায়নি।" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "অনুগ্রহ করে Login করুন।" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const result = await getAuthorizedPerson(id, user);

    if (result.error) {
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    await result.person.deleteOne();

    return NextResponse.json({
      success: true,
      message: "ব্যক্তির তথ্য সফলভাবে মুছে ফেলা হয়েছে।",
    });
  } catch (error) {
    console.error("Population DELETE:", error);

    return NextResponse.json(
      { success: false, message: "ব্যক্তির তথ্য মুছে ফেলা যায়নি।" },
      { status: 500 }
    );
  }
}
