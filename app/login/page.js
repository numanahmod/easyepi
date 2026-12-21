
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Baby,
  ShieldCheck,
  Syringe,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ArrowRight,
  HeartPulse,
  CheckCircle2,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleLogin(e) {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setMessage(data.message || "Login সফল হয়নি।");
        return;
      }

      router.push("/");
      router.refresh();
    } catch (error) {
      setMessage("সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">

      {/* Background Decoration */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-200/40 rounded-full blur-3xl" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-200/40 rounded-full blur-3xl" />

      <div className="relative w-full max-w-6xl bg-white rounded-[28px] shadow-2xl shadow-slate-200/70 overflow-hidden grid lg:grid-cols-2 min-h-[620px]">

        {/* Left Information Section */}
        <section className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-blue-700 via-blue-800 to-emerald-800 text-white p-12 relative overflow-hidden">

          <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full translate-x-1/3 -translate-y-1/3" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-300/10 rounded-full -translate-x-1/3 translate-y-1/3" />

          <div className="relative z-10">

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center">
                <Activity size={27} />
              </div>

              <div>
                <h1 className="text-2xl font-extrabold tracking-wide">
                  EasyEPI
                </h1>
                <p className="text-blue-100 text-xs">
                  EPI Management System
                </p>
              </div>
            </div>

            <div className="mt-20">
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-2 text-sm text-blue-100">
                <ShieldCheck size={16} />
                Secure Health Management
              </span>

              <h2 className="text-4xl xl:text-5xl font-extrabold leading-tight mt-7">
                সহজ হোক
                <br />
                EPI কার্যক্রমের
                <br />
                <span className="text-emerald-300">
                  ডিজিটাল ব্যবস্থাপনা
                </span>
              </h2>

              <p className="text-blue-100 leading-8 mt-6 max-w-md">
                শিশুদের নিবন্ধন, টিকাদান কার্যক্রম,
                ট্যালি শিট এবং প্রয়োজনীয় রিপোর্ট
                ব্যবস্থাপনা করুন একটি প্ল্যাটফর্মে।
              </p>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-3 mt-12">

            <div className="bg-white/10 border border-white/10 rounded-2xl p-4">
              <Baby size={23} className="text-emerald-300 mb-3" />
              <p className="text-sm font-semibold">শিশু নিবন্ধন</p>
              <p className="text-xs text-blue-200 mt-1">Child Records</p>
            </div>

            <div className="bg-white/10 border border-white/10 rounded-2xl p-4">
              <Syringe size={23} className="text-emerald-300 mb-3" />
              <p className="text-sm font-semibold">টিকাদান</p>
              <p className="text-xs text-blue-200 mt-1">Vaccination</p>
            </div>

            <div className="bg-white/10 border border-white/10 rounded-2xl p-4">
              <Activity size={23} className="text-emerald-300 mb-3" />
              <p className="text-sm font-semibold">রিপোর্ট</p>
              <p className="text-xs text-blue-200 mt-1">EPI Reports</p>
            </div>

          </div>

          <p className="relative z-10 text-xs text-blue-200 mt-8">
            © © 2026 EasyEPI Management System
          </p>
        </section>

        {/* Right Login Section */}
        <section className="flex items-center justify-center p-6 sm:p-10 lg:p-12">

          <div className="w-full max-w-md">

            {/* Mobile Logo */}
            <div className="lg:hidden text-center mb-9">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-emerald-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-200">
                <Activity size={32} />
              </div>

              <h1 className="text-3xl font-extrabold text-slate-800 mt-4">
                EasyEPI
              </h1>

              <p className="text-slate-500 text-sm mt-1">
                EPI Management System
              </p>
            </div>

            <div className="mb-9">

              <div className="hidden lg:flex w-12 h-12 bg-blue-50 text-blue-600 rounded-xl items-center justify-center mb-6">
                <LockKeyhole size={25} />
              </div>

              <p className="text-blue-600 text-sm font-bold tracking-wide">
                WELCOME BACK
              </p>

              <h2 className="text-3xl font-extrabold text-slate-800 mt-2">
                Login করুন
              </h2>

              <p className="text-slate-500 mt-3 leading-7">
                আপনার অ্যাকাউন্টে প্রবেশ করতে ইমেইল
                ও পাসওয়ার্ড লিখুন।
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  ইমেইল ঠিকানা
                </label>

                <div className="relative">
                  <Mail
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="আপনার ইমেইল লিখুন"
                    autoComplete="username"
                    required
                    className="w-full border border-slate-200 bg-slate-50 rounded-xl pl-12 pr-4 py-4 text-sm text-slate-800 outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  পাসওয়ার্ড
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="আপনার পাসওয়ার্ড লিখুন"
                    autoComplete="current-password"
                    required
                    className="w-full border border-slate-200 bg-slate-50 rounded-xl pl-12 pr-12 py-4 text-sm text-slate-800 outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 transition"
                    aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {message && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
                  <span className="mt-0.5">⚠</span>
                  <p>{message}</p>
                </div>
              )}

              {/* Login Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-emerald-700 text-white font-bold rounded-xl py-4 shadow-lg shadow-blue-200 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    প্রবেশ করা হচ্ছে...
                  </>
                ) : (
                  <>
                    Login করুন
                    <ArrowRight size={19} />
                  </>
                )}
              </button>

            </form>

            {/* Security Information */}
            <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck size={16} className="text-emerald-500" />
              নিরাপদ ও সুরক্ষিত অ্যাকাউন্ট প্রবেশ
            </div>

            <div className="border-t border-slate-100 mt-8 pt-6 text-center">
              <div className="flex items-center justify-center gap-2 text-slate-400">
                <HeartPulse size={15} className="text-emerald-500" />
                <span className="text-xs">
                  <p>Developed By: Numan Ahmod </p>
                </span>
              </div>
            </div>

          </div>
        </section>
      </div>
    </main>
  );
}
