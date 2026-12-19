
import { NextResponse } from "next/server";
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

const VACCINE_KEYS = [
  "bcg",
  "opv0",
  "penta1",
  "pcv1",
  "opv1",
  "penta2",
  "pcv2",
  "opv2",
  "penta3",
  "pcv3",
  "opv3",
  "ipv1",
  "ipv2",
  "mr1",
  "mr2",
  "tcv",
];

function isBanglaText(value) {
  return /^[\u0980-\u09FF\s.,\-()/]+$/u.test(
    String(value || "").trim()
  );
}

function isEnglishMobile(value) {
  return /^[0-9]{11}$/.test(String(value || "").trim());
}

function serializeChild(child) {
  const { _id, __v, ...rest } = child;

  return {
    ...rest,
    id: _id.toString(),
  };
}

function isAllowedBlock(user, blockCode) {
  if (user.role === "admin") return true;

  return (
    user.role === "health_assistant" &&
    Array.isArray(user.assignedBlocks) &&
    user.assignedBlocks.includes(blockCode)
  );
}

function validateBanglaFields(body) {
  const banglaFields = [
    ["registerSerial", "রেজি. নম্বর"],
    ["childName", "শিশুর নাম"],
    ["guardianName", "মা/পিতা/অভিভাবকের নাম"],
    ["village", "গ্রাম/পাড়া/মহল্লা"],
    ["holdingNumber", "বাড়ি/হোল্ডিং নম্বর"],
    ["remarks", "মন্তব্য"],
  ];

  for (const [field, label] of banglaFields) {
    const value = String(body[field] || "").trim();

    if (
      !value &&
      [
        "registerSerial",
        "childName",
        "guardianName",
        "village",
      ].includes(field)
    ) {
      return `${label} লিখতে হবে।`;
    }

    if (value && !isBanglaText(value)) {
      return `${label} অবশ্যই বাংলায় লিখতে হবে।`;
    }
  }

  return null;
}

// GET: নির্দিষ্ট ব্লকের শিশুদের তালিকা।
export async function GET(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "অনুগ্রহ করে Login করুন।" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const blockCode = searchParams.get("block");

    if (!BLOCKS.includes(blockCode)) {
      return NextResponse.json(
        { success: false, message: "সঠিক ব্লক নির্বাচন করুন।" },
        { status: 400 }
      );
    }

    if (!isAllowedBlock(user, blockCode)) {
      return NextResponse.json(
        {
          success: false,
          message: "এই ব্লকে আপনার প্রবেশের অনুমতি নেই।",
        },
        { status: 403 }
      );
    }

    await connectDB();

    // Admin সব শিশুর তথ্য দেখতে পারবেন।
    // স্বাস্থ্য সহকারী শুধু নিজের নিবন্ধিত শিশু দেখতে পারবেন।
    const filter = { blockCode };

    if (user.role !== "admin") {
      filter.createdBy = user._id;
    }

    const children = await Child.find(filter)
      .sort({ registerSerial: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      children: children.map(serializeChild),
    });
  } catch (error) {
    console.error("Get children error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "শিশুদের তথ্য লোড করা যায়নি।",
      },
      { status: 500 }
    );
  }
}

// POST: নতুন শিশু নিবন্ধন।
export async function POST(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "অনুগ্রহ করে Login করুন।" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const blockCode = body.blockCode;

    if (!BLOCKS.includes(blockCode)) {
      return NextResponse.json(
        { success: false, message: "সঠিক ব্লক নির্বাচন করুন।" },
        { status: 400 }
      );
    }

    if (!isAllowedBlock(user, blockCode)) {
      return NextResponse.json(
        {
          success: false,
          message: "এই ব্লকে নিবন্ধনের অনুমতি নেই।",
        },
        { status: 403 }
      );
    }

    const requiredFields = [
      "registerSerial",
      "registrationDate",
      "childName",
      "sex",
      "dateOfBirth",
      "guardianName",
      "village",
      "mobile",
    ];

    for (const field of requiredFields) {
      if (
        body[field] === undefined ||
        body[field] === null ||
        String(body[field]).trim() === ""
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "সব প্রয়োজনীয় তথ্য পূরণ করুন।",
          },
          { status: 400 }
        );
      }
    }

    const banglaError = validateBanglaFields(body);

    if (banglaError) {
      return NextResponse.json(
        { success: false, message: banglaError },
        { status: 400 }
      );
    }

    if (!isEnglishMobile(body.mobile)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "মোবাইল নম্বর অবশ্যই ইংরেজি সংখ্যায় ঠিক ১১ ডিজিট হতে হবে।",
        },
        { status: 400 }
      );
    }

    const vaccinations = {};

    for (const key of VACCINE_KEYS) {
      vaccinations[key] = body.vaccinations?.[key] || "";
    }

    await connectDB();

    const child = await Child.create({
      // লগইন করা ইউজারের পরিচয় সার্ভার থেকে নেওয়া হচ্ছে।
      // Request body থেকে createdBy গ্রহণ করা হচ্ছে না।
      createdBy: user._id,

      blockCode,
      registerSerial: String(body.registerSerial).trim(),
      registrationDate: String(body.registrationDate),
      childName: String(body.childName).trim(),
      sex: String(body.sex),
      dateOfBirth: String(body.dateOfBirth),
      guardianName: String(body.guardianName).trim(),
      village: String(body.village).trim(),
      mobile: String(body.mobile).trim(),
      holdingNumber: String(body.holdingNumber || "").trim(),
      remarks: String(body.remarks || "").trim(),
      vaccinations,
    });

    return NextResponse.json(
      {
        success: true,
        message: "শিশুর তথ্য সফলভাবে সংরক্ষণ হয়েছে।",
        child: serializeChild(child),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create child error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "শিশুর তথ্য সংরক্ষণ করা যায়নি।",
      },
      { status: 500 }
    );
  }
}
