
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import Child from "@/models/Child";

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

function isAllowedBlock(user, blockCode) {
  if (user.role === "admin") return true;

  return (
    user.role === "health_assistant" &&
    Array.isArray(user.assignedBlocks) &&
    user.assignedBlocks.includes(blockCode)
  );
}

function serializeChild(child) {
  const { _id, __v, ...rest } = child.toObject();

  return {
    ...rest,
    id: _id.toString(),
  };
}

// শিশুর মালিকানা ও ব্লকের অনুমতি যাচাই।
async function getAuthorizedChild(id, user) {
  if (!mongoose.isValidObjectId(id)) {
    return {
      error: "সঠিক আইডি পাওয়া যায়নি।",
      status: 400,
    };
  }

  await connectDB();

  let child;

  if (user.role === "admin") {
    // Admin সব শিশুর তথ্য পরিচালনা করতে পারবেন।
    child = await Child.findById(id);
  } else if (user.role === "health_assistant") {
    // স্বাস্থ্য সহকারী শুধু নিজের নিবন্ধিত শিশুর তথ্য পাবেন।
    child = await Child.findOne({
      _id: id,
      createdBy: user._id,
    });
  } else {
    return {
      error: "আপনার এই কাজের অনুমতি নেই।",
      status: 403,
    };
  }

  if (!child) {
    return {
      error: "শিশুর তথ্য পাওয়া যায়নি অথবা এটি আপনার নিবন্ধিত শিশু নয়।",
      status: 404,
    };
  }

  if (!isAllowedBlock(user, child.blockCode)) {
    return {
      error: "এই ব্লকে আপনার প্রবেশের অনুমতি নেই।",
      status: 403,
    };
  }

  return { child };
}

// PUT: শিশুর তথ্য এবং টিকার তারিখ আপডেট।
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
    const result = await getAuthorizedChild(id, user);

    if (result.error) {
      return NextResponse.json(
        {
          success: false,
          message: result.error,
        },
        { status: result.status }
      );
    }

    const { child } = result;
    const body = await request.json();

    // টিকার তারিখ আপডেট।
    if (
      body.vaccinations &&
      typeof body.vaccinations === "object" &&
      !Array.isArray(body.vaccinations)
    ) {
      for (const key of VACCINE_KEYS) {
        if (Object.hasOwn(body.vaccinations, key)) {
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

          child.vaccinations[key] = value;
        }
      }

      child.markModified("vaccinations");
    }

    const allowedFields = [
      "registerSerial",
      "registrationDate",
      "childName",
      "sex",
      "dateOfBirth",
      "guardianName",
      "village",
      "mobile",
      "holdingNumber",
      "remarks",
    ];

    const banglaFields = [
      ["registerSerial", "রেজি. নম্বর"],
      ["childName", "শিশুর নাম"],
      ["guardianName", "মা/পিতা/অভিভাবকের নাম"],
      ["village", "গ্রাম/পাড়া/মহল্লা"],
      ["holdingNumber", "বাড়ি/হোল্ডিং নম্বর"],
      ["remarks", "মন্তব্য"],
    ];

    // বাংলা লেখার ঘর যাচাই।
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
          [
            "registerSerial",
            "childName",
            "guardianName",
            "village",
          ].includes(field)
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

    // মোবাইল নম্বর যাচাই।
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

    // অনুমোদিত সাধারণ তথ্য সংরক্ষণ।
    // createdBy এবং blockCode এখানে পরিবর্তন করা যাবে না।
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

        child[field] = body[field].trim();
      }
    }

    await child.save();

    return NextResponse.json({
      success: true,
      message: "তথ্য সফলভাবে আপডেট হয়েছে।",
      child: serializeChild(child),
    });
  } catch (error) {
    console.error("Update child error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "তথ্য আপডেট করা যায়নি।",
      },
      { status: 500 }
    );
  }
}

// DELETE: শিশুর তথ্য মুছে ফেলা।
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
    const result = await getAuthorizedChild(id, user);

    if (result.error) {
      return NextResponse.json(
        {
          success: false,
          message: result.error,
        },
        { status: result.status }
      );
    }

    await result.child.deleteOne();

    return NextResponse.json({
      success: true,
      message: "শিশুর তথ্য সফলভাবে মুছে ফেলা হয়েছে।",
    });
  } catch (error) {
    console.error("Delete child error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "তথ্য মুছে ফেলা যায়নি।",
      },
      { status: 500 }
    );
  }
}
