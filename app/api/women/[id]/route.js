
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import Woman from "@/models/Woman";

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
  const data = woman.toObject();
  const { _id, __v, ...rest } = data;

  return {
    ...rest,
    id: _id.toString(),
  };
}

function isValidDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function calculateAgeAtDate(person, referenceDate) {
  if (person.dateOfBirth) {
    if (!isValidDateString(person.dateOfBirth)) return null;
    if (!isValidDateString(referenceDate)) return null;

    const birth = new Date(`${person.dateOfBirth}T00:00:00.000Z`);
    const reference = new Date(`${referenceDate}T00:00:00.000Z`);

    if (birth > reference) return null;

    let age = reference.getUTCFullYear() - birth.getUTCFullYear();

    const monthDifference =
      reference.getUTCMonth() - birth.getUTCMonth();

    if (
      monthDifference < 0 ||
      (monthDifference === 0 &&
        reference.getUTCDate() < birth.getUTCDate())
    ) {
      age--;
    }

    return age >= 0 ? age : null;
  }

  const ageText = String(person.age || "").replace(/[০-৯]/g, (digit) =>
    String("০১২৩৪৫৬৭৮৯".indexOf(digit))
  );

  const age = Number.parseInt(ageText, 10);

  return Number.isFinite(age) ? age : null;
}

function addMonths(dateString, months) {
  if (!isValidDateString(dateString)) return null;

  const date = new Date(`${dateString}T00:00:00.000Z`);
  const originalDay = date.getUTCDate();

  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);

  const lastDay = new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  date.setUTCDate(Math.min(originalDay, lastDay));

  return date.toISOString().slice(0, 10);
}

// সম্পূর্ণ HPV ও Td ডোজের নিয়ম যাচাই।
function validateVaccinations(person, vaccinations) {
  const today = new Date().toISOString().slice(0, 10);

  for (const key of VACCINE_KEYS) {
    const doseDate = vaccinations[key];

    if (!doseDate) continue;

    if (!isValidDateString(doseDate)) {
      return "টিকার তারিখ সঠিক নয়।";
    }

    if (doseDate > today) {
      return "ভবিষ্যতের টিকা প্রদানের তারিখ দেওয়া যাবে না।";
    }
  }

  // HPV: টিকা দেওয়ার তারিখে বয়স ১০–১৪ বছর হতে হবে।
  if (vaccinations.hpv) {
    const hpvAge = calculateAgeAtDate(person, vaccinations.hpv);

    if (hpvAge === null || hpvAge < 10 || hpvAge > 14) {
      return "HPV টিকার তারিখ দেওয়ার সময় বয়স ১০–১৪ বছর হতে হবে।";
    }
  }

  // Td: প্রতিটি ডোজ দেওয়ার তারিখে বয়স ১৫–৪৯ বছর হতে হবে।
  const tdSchedule = [
    { key: "td1", previous: null, months: 0 },
    { key: "td2", previous: "td1", months: 1 },
    { key: "td3", previous: "td2", months: 6 },
    { key: "td4", previous: "td3", months: 12 },
    { key: "td5", previous: "td4", months: 12 },
  ];

  for (const dose of tdSchedule) {
    const doseDate = vaccinations[dose.key];

    if (!doseDate) continue;

    const doseAge = calculateAgeAtDate(person, doseDate);

    if (doseAge === null || doseAge < 15 || doseAge > 49) {
      return `${dose.key.toUpperCase()} দেওয়ার তারিখে বয়স ১৫–৪৯ বছর হতে হবে।`;
    }

    if (dose.previous) {
      const previousDate = vaccinations[dose.previous];

      if (!previousDate) {
        return `${dose.key.toUpperCase()} দেওয়ার আগে ${dose.previous.toUpperCase()}-এর তারিখ দিতে হবে।`;
      }

      const earliestDate = addMonths(
        previousDate,
        dose.months
      );

      if (!earliestDate || doseDate < earliestDate) {
        return `${dose.key.toUpperCase()} দেওয়ার তারিখ আগের ডোজের নির্ধারিত ব্যবধান অনুযায়ী হতে হবে।`;
      }
    }
  }

  return "";
}

async function getAuthorizedWoman(id, user) {
  if (!mongoose.isValidObjectId(id)) {
    return {
      error: "সঠিক আইডি পাওয়া যায়নি।",
      status: 400,
    };
  }

  await connectDB();

  let woman;

  if (user.role === "admin") {
    woman = await Woman.findById(id);
  } else if (user.role === "health_assistant") {
    woman = await Woman.findOne({
      _id: id,
      createdBy: user._id,
    });
  } else {
    return {
      error: "আপনার এই কাজের অনুমতি নেই।",
      status: 403,
    };
  }

  if (!woman) {
    return {
      error: "নিবন্ধনের তথ্য পাওয়া যায়নি অথবা এটি আপনার নিবন্ধিত তথ্য নয়।",
      status: 404,
    };
  }

  if (!isAllowedBlock(user, woman.blockCode)) {
    return {
      error: "এই ব্লকে আপনার প্রবেশের অনুমতি নেই।",
      status: 403,
    };
  }

  return { woman };
}

// PUT: মহিলা/কিশোরীর তথ্য ও টিকার তারিখ আপডেট
export async function PUT(request, { params }) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "অনুগ্রহ করে Login করুন।",
        },
        { status: 401 }
      );
    }

    const { id } = await params;
    const result = await getAuthorizedWoman(id, user);

    if (result.error) {
      return NextResponse.json(
        {
          success: false,
          message: result.error,
        },
        { status: result.status }
      );
    }

    const { woman } = result;
    const body = await request.json();

    // গর্ভবতী হওয়ার তথ্য আপডেট
    if (Object.hasOwn(body, "pregnancyStatus")) {
      if (typeof body.pregnancyStatus !== "boolean") {
        return NextResponse.json(
          {
            success: false,
            message: "গর্ভবতী হওয়ার তথ্য সঠিক নয়।",
          },
          { status: 400 }
        );
      }

      woman.pregnancyStatus = body.pregnancyStatus;
    }

    // টিকার তারিখ আপডেট: আগে সম্পূর্ণ ডোজের নিয়ম যাচাই।
    if (
      body.vaccinations &&
      typeof body.vaccinations === "object" &&
      !Array.isArray(body.vaccinations)
    ) {
      const nextVaccinations = {
        ...(woman.vaccinations?.toObject?.() || woman.vaccinations || {}),
      };

      for (const key of VACCINE_KEYS) {
        if (!Object.hasOwn(body.vaccinations, key)) continue;

        const value = body.vaccinations[key];

        if (typeof value !== "string") {
          return NextResponse.json(
            {
              success: false,
              message: "টিকার তারিখ সঠিক নয়।",
            },
            { status: 400 }
          );
        }

        nextVaccinations[key] = value;
      }

      const vaccineError = validateVaccinations(
        woman,
        nextVaccinations
      );

      if (vaccineError) {
        return NextResponse.json(
          {
            success: false,
            message: vaccineError,
          },
          { status: 400 }
        );
      }

      for (const key of VACCINE_KEYS) {
        woman.vaccinations[key] = nextVaccinations[key] || "";
      }

      woman.markModified("vaccinations");
    }

    // স্ক্রিনিংয়ের তারিখ আপডেট
    if (
      body.screening &&
      typeof body.screening === "object" &&
      !Array.isArray(body.screening)
    ) {
      const screeningKeys = [
        "cervicalCancerDate",
        "breastCancerDate",
      ];

      for (const key of screeningKeys) {
        if (Object.hasOwn(body.screening, key)) {
          if (typeof body.screening[key] !== "string") {
            return NextResponse.json(
              {
                success: false,
                message: "স্ক্রিনিংয়ের তারিখ সঠিক নয়।",
              },
              { status: 400 }
            );
          }

          const value = body.screening[key];

          if (value && !isValidDateString(value)) {
            return NextResponse.json(
              {
                success: false,
                message: "স্ক্রিনিংয়ের তারিখ সঠিক নয়।",
              },
              { status: 400 }
            );
          }

          if (value && value > new Date().toISOString().slice(0, 10)) {
            return NextResponse.json(
              {
                success: false,
                message: "ভবিষ্যতের স্ক্রিনিংয়ের তারিখ দেওয়া যাবে না।",
              },
              { status: 400 }
            );
          }

          woman.screening[key] = value;
        }
      }

      woman.markModified("screening");
    }

    const allowedFields = [
      "registerSerial",
      "registrationDate",
      "coupleNumber",
      "womanName",
      "eTikaId",
      "dateOfBirth",
      "age",
      "guardianName",
      "village",
      "mobile",
      "adverseReaction",
      "remarks",
    ];

    const requiredBanglaFields = [
      "registerSerial",
      "womanName",
      "guardianName",
      "village",
    ];

    const banglaFields = [
      ["registerSerial", "রেজিস্ট্রেশন নম্বর"],
      ["womanName", "কিশোরী/নারীর নাম"],
      ["guardianName", "মা/বাবা/স্বামী/অভিভাবকের নাম"],
      ["village", "গ্রাম/পাড়া/মহল্লা"],
      ["remarks", "মন্তব্য"],
    ];

    for (const [field, label] of banglaFields) {
      if (Object.hasOwn(body, field)) {
        const value = body[field];

        if (typeof value !== "string") {
          return NextResponse.json(
            {
              success: false,
              message: "তথ্যের ধরন সঠিক নয়।",
            },
            { status: 400 }
          );
        }

        const trimmedValue = value.trim();

        if (
          !trimmedValue &&
          requiredBanglaFields.includes(field)
        ) {
          return NextResponse.json(
            {
              success: false,
              message: `${label} লিখতে হবে।`,
            },
            { status: 400 }
          );
        }

        if (trimmedValue && !isBanglaText(trimmedValue)) {
          return NextResponse.json(
            {
              success: false,
              message: `${label} অবশ্যই বাংলায় লিখতে হবে।`,
            },
            { status: 400 }
          );
        }
      }
    }

    // মোবাইল নম্বর যাচাই
    if (Object.hasOwn(body, "mobile")) {
      if (
        typeof body.mobile !== "string" ||
        !isEnglishMobile(body.mobile)
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "মোবাইল নম্বর অবশ্যই ইংরেজি সংখ্যায় ঠিক ১১ ডিজিট হতে হবে।",
          },
          { status: 400 }
        );
      }
    }

    // অনুমোদিত সাধারণ তথ্য সংরক্ষণ
    for (const field of allowedFields) {
      if (Object.hasOwn(body, field)) {
        if (typeof body[field] !== "string") {
          return NextResponse.json(
            {
              success: false,
              message: "তথ্যের ধরন সঠিক নয়।",
            },
            { status: 400 }
          );
        }

        woman[field] = body[field].trim();
      }
    }

    // জন্মতারিখ অথবা বয়স—অন্তত একটি থাকতে হবে
    if (
      !String(woman.dateOfBirth || "").trim() &&
      !String(woman.age || "").trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "জন্মতারিখ অথবা বয়স থাকতে হবে।",
        },
        { status: 400 }
      );
    }

    // বয়স/জন্মতারিখ পরিবর্তন করলেও সংরক্ষিত ডোজের নিয়ম যাচাই।
    const finalVaccineError = validateVaccinations(
      woman,
      woman.vaccinations?.toObject?.() || woman.vaccinations || {}
    );

    if (finalVaccineError) {
      return NextResponse.json(
        {
          success: false,
          message: finalVaccineError,
        },
        { status: 400 }
      );
    }

    await woman.save();

    return NextResponse.json({
      success: true,
      message: "মহিলা/কিশোরীর তথ্য সফলভাবে আপডেট হয়েছে।",
      woman: serializeWoman(woman),
    });
  } catch (error) {
    console.error("Update woman error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "তথ্য আপডেট করা যায়নি।",
      },
      { status: 500 }
    );
  }
}

// DELETE: মহিলা/কিশোরীর নিবন্ধন মুছে ফেলা
export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "অনুগ্রহ করে Login করুন।",
        },
        { status: 401 }
      );
    }

    const { id } = await params;
    const result = await getAuthorizedWoman(id, user);

    if (result.error) {
      return NextResponse.json(
        {
          success: false,
          message: result.error,
        },
        { status: result.status }
      );
    }

    await result.woman.deleteOne();

    return NextResponse.json({
      success: true,
      message: "মহিলা/কিশোরীর তথ্য সফলভাবে মুছে ফেলা হয়েছে।",
    });
  } catch (error) {
    console.error("Delete woman error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "তথ্য মুছে ফেলা যায়নি।",
      },
      { status: 500 }
    );
  }
}
