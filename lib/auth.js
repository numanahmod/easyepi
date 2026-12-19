
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

const COOKIE_NAME = "easyepi_session";

function getSecret() {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error("AUTH_SECRET is missing from .env.local");
  }

  return new TextEncoder().encode(secret);
}

// Login-এর পর নিরাপদ Session Token তৈরি
export async function createSessionToken(userId) {
  return await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime("7d")
    .setIssuer("easyepi")
    .setAudience("easyepi-users")
    .sign(getSecret());
}

// বর্তমান Login করা ব্যবহারকারী যাচাই
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  let payload;

  try {
    const result = await jwtVerify(token, getSecret(), {
      issuer: "easyepi",
      audience: "easyepi-users",
    });

    payload = result.payload;
  } catch {
    return null;
  }

  if (!payload.sub) {
    return null;
  }

  await connectDB();

  const user = await User.findById(payload.sub);

  if (!user || !user.isActive) {
    return null;
  }

  return user;
}

export { COOKIE_NAME };
