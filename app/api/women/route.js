import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import Woman from "@/models/Woman";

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

const VACCINE_KEYS = ["hpv", "td1", "td2", "td3", "td4", "td5"];

function isBanglaText(value) {
  return /^[\u0980-\u09FF\s.,\-()/]+$/u.test(
    String(value || "").trim()
  );
}

function isEnglishMobile(value) {
  return /^[0-9]{11}$/.test(String(value || "").trim());
}

function isAllowedBlock(user, blockCode) {
  if (user.role === "admin") return true;

  return (
    user.role === "health_assistant" &&
    Array.isArray(user.assignedBlocks) &&
    user.assignedBlocks.includes(blockCode)
  );
}

function serializeWoman(woman) {
  const { _id, __v, ...rest } = woman;

  return {
    ...rest,
    id: _id.toString(),
  };
}

function validateBanglaFields(body) {
  const fields = [
    ["registerSerial", "রেজিস্ট্রেশন নম্বর"],
    ["womanName", "কিশোরী/নারীর নাম"],
    ["guardianName", "মা/বাবা/স্বামী/অভিভাবকের নাম"],
    ["village", "গ্রাম/পাড়া/মহল্লা"],
    ["remarks", "মন্তব্য"],
  ];

  for (const [field, label] of fields) {
    const value = String(body[field] || "").trim();

    if (
      !value &&
      ["registerSerial", "womanName", "guardianName", "village"].includes(field)
    ) {
      return `${label} লিখতে হবে।`;
    }

    if (value && !isBanglaText(value)) {
      return `${label} অবশ্যই বাংলায় লিখতে হবে।`;
    }
  }

  return null;
}

// GET: নির্দিষ্ট ব্লকের মহিলা/কিশোরীদের তালিকা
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

    const filter = { blockCode };

    if (user.role !== "admin") {
      filter.createdBy = user._id;
    }

    const women = await Woman.find(filter)
      .sort({ registerSerial: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      women: women.map(serializeWoman),
    });
  } catch (error) {
    console.error("Get women error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "মহিলা/কিশোরীদের তথ্য লোড করা যায়নি।",
      },
      { status: 500 }
    );
  }
}

// POST: নতুন মহিলা/কিশোরী নিবন্ধন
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
      "womanName",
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

    if (
      !String(body.dateOfBirth || "").trim() &&
      !String(body.age || "").trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "জন্মতারিখ অথবা বয়স লিখুন।",
        },
        { status: 400 }
      );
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

    if (
      body.pregnancyStatus !== undefined &&
      typeof body.pregnancyStatus !== "boolean"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "গর্ভবতী হওয়ার তথ্য সঠিক নয়।",
        },
        { status: 400 }
      );
    }

    const vaccinations = {};

    for (const key of VACCINE_KEYS) {
      vaccinations[key] = body.vaccinations?.[key] || "";
    }

    const screening = {
      cervicalCancerDate:
        body.screening?.cervicalCancerDate || "",
      breastCancerDate:
        body.screening?.breastCancerDate || "",
    };

    await connectDB();

    const woman = await Woman.create({
      createdBy: user._id,
      blockCode,
      registerSerial: String(body.registerSerial).trim(),
      registrationDate: String(body.registrationDate),
      coupleNumber: String(body.coupleNumber || "").trim(),
      womanName: String(body.womanName).trim(),
      eTikaId: String(body.eTikaId || "").trim(),
      dateOfBirth: String(body.dateOfBirth || ""),
      age: String(body.age || "").trim(),
      guardianName: String(body.guardianName).trim(),
      village: String(body.village).trim(),
      mobile: String(body.mobile).trim(),
      pregnancyStatus: body.pregnancyStatus ?? false,
      vaccinations,
      adverseReaction: String(body.adverseReaction || "").trim(),
      screening,
      remarks: String(body.remarks || "").trim(),
    });

    return NextResponse.json(
      {
        success: true,
        message: "মহিলা/কিশোরীর তথ্য সফলভাবে সংরক্ষণ হয়েছে।",
        woman: serializeWoman(woman),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create woman error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "মহিলা/কিশোরীর তথ্য সংরক্ষণ করা যায়নি।",
      },
      { status: 500 }
    );
  }
}
