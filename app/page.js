
"use client";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Baby,
  Syringe,
  CalendarDays,
  AlertCircle,
  Users,
  ContactRound,
  LayoutDashboard,
  FileText,
  MapPin,
  Search,
  Bell,
  Menu,
  X,
  ArrowUpRight,
  CheckCircle2,
  LogOut,
  UserCircle,
  ShieldCheck,
  ChevronDown,
  LoaderCircle,
  UserCog,
} from "lucide-react";

const menu = [
  { name: "ড্যাশবোর্ড", icon: LayoutDashboard, href: "/" },
  { name: "শিশু নিবন্ধন/তালিকা", icon: Baby, href: "/children" },
  { name: "মহিলা ও কিশোরী নিবন্ধন", icon: Users, href: "/women" },
  { name: "জনসংখ্যা তথ্যভান্ডার", icon: ContactRound, href: "/population" },
  { name: "টিকাদান", icon: Syringe, href: null },
  { name: "টিকার সময়সূচি", icon: CalendarDays, href: null },
  { name: "বকেয়া টিকা", icon: AlertCircle, href: null },
  { name: "রিপোর্ট", icon: FileText, href: null },
  { name: "ওয়ার্ড ব্যবস্থাপনা", icon: MapPin, href: null },
  {
    name: "ব্যবহারকারী ব্যবস্থাপনা",
    icon: UserCog,
    href: "/users",
    adminOnly: true,
  },
];

const vaccineSchedule = [
  {
    age: "জন্মের পর",
    title: "জন্মকালীন টিকা",
    vaccines: ["BCG", "OPV-0"],
    description: "যক্ষ্মা ও পোলিও প্রতিরোধে।",
    color: "blue",
  },
  {
    age: "৬ সপ্তাহ",
    title: "প্রথম ডোজ",
    vaccines: ["Penta-1", "OPV-1", "PCV-1", ],
    description: "প্রাথমিক টিকাদান শুরু।",
    color: "teal",
  },
  {
    age: "১০ সপ্তাহ",
    title: "দ্বিতীয় ডোজ",
    vaccines: ["Penta-2", "OPV-2", "PCV-2"],
    description: "প্রথম ডোজের ধারাবাহিকতা।",
    color: "indigo",
  },
  {
    age: "১৪ সপ্তাহ",
    title: "তৃতীয় ডোজ",
    vaccines: ["Penta-3", "OPV-3", "PCV-3", "fIPV-1" ],
    description: "প্রাথমিক সিরিজ সম্পন্ন।",
    color: "purple",
  },
  {
    age: "৯ মাস",
    title: "হাম-রুবেলা",
    vaccines: ["MR-1", "fIPV-2"],
    description: "হাম ও রুবেলা প্রতিরোধে।",
    color: "orange",
  },
  {
    age: "১৫ মাস",
    title: "শেষ ধাপ",
    vaccines: ["MR-2", "TCV"],
    description: "হাম-রুবেলার দ্বিতীয় ডোজ ও টাইফয়েড টিকা।",
    color: "pink",
  },
];

const colorClasses = {
  blue: "bg-blue-50 text-blue-700 border-blue-100",
  teal: "bg-teal-50 text-teal-700 border-teal-100",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-100",
  purple: "bg-purple-50 text-purple-700 border-purple-100",
  orange: "bg-orange-50 text-orange-700 border-orange-100",
  pink: "bg-pink-50 text-pink-700 border-pink-100",
};

export default function Home() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [totalChildren, setTotalChildren] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const response = await fetch("/api/dashboard/summary", {
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "তথ্য লোড করা যায়নি।");
      }

      setTotalChildren(data.totalRegisteredChildren);
      setError("");
    } catch (err) {
      setError(err.message || "Dashboard তথ্য পাওয়া যায়নি।");
    }
  }, [router]);

  useEffect(() => {
    let active = true;

    async function checkLogin() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        if (!response.ok) {
          router.replace("/login");
          return;
        }

        const data = await response.json();

        if (!data.success || !data.user) {
          router.replace("/login");
          return;
        }

     if (!active) return;

setUser(data.user);
setLoggingOut(false);

const summaryResponse = await fetch(
          "/api/dashboard/summary",
          { cache: "no-store" }
        );

        if (summaryResponse.status === 401) {
          router.replace("/login");
          return;
        }

        const summaryData = await summaryResponse.json();

        if (!summaryResponse.ok || !summaryData.success) {
          throw new Error(
            summaryData.message || "Dashboard তথ্য পাওয়া যায়নি।"
          );
        }

        if (active) {
          setTotalChildren(summaryData.totalRegisteredChildren);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "সংযোগে সমস্যা হয়েছে।");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    checkLogin();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Logout করা যায়নি।");
      }

      router.replace("/login");
      router.refresh();
    } catch (err) {
      setError(err.message || "Logout করতে সমস্যা হয়েছে।");
      setLoggingOut(false);
    }
  }

  const roleName =
    user?.role === "admin" ? "Administrator" : "Health Assistant";

  const assignedBlocks =
    user?.role === "admin"
      ? "সকল ব্লক"
      : user?.assignedBlocks?.length
        ? user.assignedBlocks.join(", ")
        : "কোনো ব্লক বরাদ্দ নেই";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <LoaderCircle
            size={38}
            className="mx-auto animate-spin text-teal-600"
          />
          <p className="mt-4 text-sm text-slate-600">
            EasyEPI লোড হচ্ছে...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-slate-950 text-white lg:block">
        <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
          <div className="rounded-xl bg-teal-500 p-2">
            <Activity size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">EasyEPI</h1>
            <p className="text-xs text-slate-400">
              EPI Management System
            </p>
          </div>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Main Menu
          </p>

          <nav className="space-y-1">
            {menu
              .filter((item) => !item.adminOnly || user?.role === "admin")
              .map((item) => {
                const Icon = item.icon;

                return item.href ? (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
                  >
                    <Icon size={19} />
                    {item.name}
                  </Link>
                ) : (
                  <div
                    key={item.name}
                    title="এই পেজটি এখনো তৈরি হয়নি"
                    className="flex cursor-not-allowed items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-500"
                  >
                    <Icon size={19} />
                    {item.name}
                  </div>
                );
              })}
          </nav>
        </div>

        <div className="absolute bottom-5 left-4 right-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm font-semibold">EasyEPI</p>
          <p className="mt-1 text-xs text-slate-400">
            স্বাস্থ্যসেবা ডিজিটালাইজেশনের পথে
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-h-screen lg:ml-64">

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">

          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu />
            </button>

            <div>
              <h2 className="text-lg font-bold">ড্যাশবোর্ড</h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                EasyEPI / ড্যাশবোর্ড
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center rounded-xl border bg-slate-50 px-3 md:flex">
              <Search size={17} className="text-slate-400" />
              <input
                placeholder="খুঁজুন..."
                className="w-36 bg-transparent px-2 py-2 text-sm outline-none"
              />
            </div>

            <button
              aria-label="Notifications"
              className="relative rounded-xl border p-2.5"
            >
              <Bell size={19} />
            </button>

{user?.role === "admin" && (
  <Link
    href="/users"
    className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700 transition hover:bg-teal-100"
  >
    <UserCog size={18} />
    <span className="hidden sm:inline">Users</span>
  </Link>
)}
            {/* Profile */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 p-2 hover:bg-slate-50"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 font-bold text-teal-700">
                  {user.name?.charAt(0) || "U"}
                </div>

                <div className="hidden text-left sm:block">
                  <p className="max-w-32 truncate text-sm font-semibold">
                    {user.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {roleName}
                  </p>
                </div>

                <ChevronDown size={16} className="text-slate-500" />
              </button>

              {profileOpen && (
                <>
                  <button
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setProfileOpen(false)}
                    aria-label="Close profile menu"
                  />

                  <div className="absolute right-0 top-14 z-50 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                    <div className="border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-100 text-lg font-bold text-teal-700">
                          {user.name?.charAt(0) || "U"}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate font-bold">
                            {user.name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {user.email}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 space-y-3 text-sm">
                        <div className="flex items-center gap-2 text-slate-600">
                          <ShieldCheck size={16} className="text-teal-600" />
                          {roleName}
                        </div>

                        <div className="flex items-start gap-2 text-slate-600">
                          <MapPin size={16} className="mt-0.5 text-teal-600" />
                          <span>বরাদ্দকৃত ব্লক: {assignedBlocks}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                    >
                      {loggingOut ? (
                        <LoaderCircle size={17} className="animate-spin" />
                      ) : (
                        <LogOut size={17} />
                      )}
                      {loggingOut ? "Logout হচ্ছে..." : "Logout"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Sidebar */}
        {mobileOpen && (
          <>
            <button
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 lg:hidden"
              aria-label="Close menu overlay"
            />

            <aside className="fixed inset-y-0 left-0 z-50 w-72 bg-slate-950 text-white lg:hidden">
              <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-teal-500 p-2">
                    <Activity size={25} />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold">EasyEPI</h1>
                    <p className="text-xs text-slate-400">
                      EPI Management System
                    </p>
                  </div>
                </div>

                <button onClick={() => setMobileOpen(false)}>
                  <X />
                </button>
              </div>

              <nav className="space-y-1 px-4 py-6">
                {menu
                  .filter((item) => !item.adminOnly || user?.role === "admin")
                  .map((item) => {
                    const Icon = item.icon;

                    return item.href ? (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
                      >
                        <Icon size={19} />
                        {item.name}
                      </Link>
                    ) : (
                      <div
                        key={item.name}
                        className="flex cursor-not-allowed items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-500"
                      >
                        <Icon size={19} />
                        {item.name}
                      </div>
                    );
                  })}
              </nav>

              <div className="border-t border-slate-800 p-5">
                <p className="font-semibold">{user.name}</p>
                <p className="mt-1 text-xs text-slate-400">{roleName}</p>
                <button
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white"
                >
                  <LogOut size={17} />
                  {loggingOut ? "Logout হচ্ছে..." : "Logout"}
                </button>
              </div>
            </aside>
          </>
        )}

        {/* Dashboard Content */}
        <div className="p-4 sm:p-8">

          {/* Welcome */}
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                স্বাগতম, {user.name}!
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                আপনার EPI কার্যক্রমের সারসংক্ষেপ এখানে দেখুন।
              </p>
            </div>

            <Link
              href="/children"
              className="flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Baby size={18} />
              নতুন শিশু নিবন্ধন
            </Link>
          </div>

          {/* Creator Profile */}
          <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col items-center gap-5 p-5 sm:flex-row sm:p-6">
             <Image
  src="/numan-ahmod.jpg"
  alt="Numan Ahmod"
  width={128}
  height={128}
  loading="eager"
  className="h-32 w-32 rounded-2xl border-4 border-teal-50 object-cover object-top shadow-sm"
/>

              <div className="text-center sm:text-left">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-600">
                  EasyEPI System Creator
                </p>

                <h2 className="mt-2 text-2xl font-bold text-slate-900">
                  Numan Ahmod
                </h2>

                <p className="mt-1 font-medium text-slate-600">
                  HA, Nabiganj
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  <a
                    href="mailto:numanahmod96@gmail.com"
                    className="hover:text-blue-600 transition-colors"
                  >
                    numanahmod96@gmail.com
                  </a>
                </p>
              </div>
            </div>
          </section>

          {/* Error */}
          {error && (
            <div className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <span>{error}</span>
              <button
                onClick={() => {
                  setError("");
                  loadDashboard();
                }}
                className="font-semibold underline"
              >
                আবার চেষ্টা
              </button>
            </div>
          )}

          {/* Statistics */}
          <div className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <Baby size={24} />
                </div>
                <ArrowUpRight size={19} className="text-slate-300" />
              </div>

              <p className="mt-5 text-sm text-slate-500">
                মোট নিবন্ধিত শিশু
              </p>

              <h3 className="mt-1 text-3xl font-bold text-slate-900">
                {totalChildren === null
                  ? "..."
                  : totalChildren.toLocaleString("bn-BD")}
              </h3>

              <p className="mt-2 text-xs text-green-600">
                <CheckCircle2 size={13} className="mr-1 inline" />
                MongoDB-এর প্রকৃত তথ্য
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-teal-50 p-3 text-teal-600">
                  <Users size={24} />
                </div>
                <ShieldCheck size={19} className="text-slate-300" />
              </div>

              <p className="mt-5 text-sm text-slate-500">
                আপনার দায়িত্বপ্রাপ্ত ব্লক
              </p>

              <h3 className="mt-2 text-xl font-bold text-slate-900">
                {user.role === "admin"
                  ? "সকল ব্লক"
                  : user.assignedBlocks?.length || 0}
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                {assignedBlocks}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                  <UserCircle size={24} />
                </div>
              </div>

              <p className="mt-5 text-sm text-slate-500">
                ব্যবহারকারীর ধরন
              </p>

              <h3 className="mt-2 text-xl font-bold text-slate-900">
                {roleName}
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                {user.email}
              </p>
            </div>
          </div>

          {/* Vaccine Rules */}
          <section className="mb-8">
            <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  শিশুর টিকার নিয়ম ও সময়সূচি
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  বাংলাদেশ EPI-এর নিয়মিত টিকাদান সূচি
                </p>
              </div>

              <span className="text-xs text-slate-400">
                জন্ম থেকে ১৫ মাস
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {vaccineSchedule.map((item) => (
                <div
                  key={item.age}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-full border px-3 py-1 text-sm font-bold ${colorClasses[item.color]}`}
                    >
                      {item.age}
                    </span>

                    <Syringe size={21} className="text-slate-400" />
                  </div>

                  <h3 className="mt-4 font-bold text-slate-900">
                    {item.title}
                  </h3>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.vaccines.map((vaccine) => (
                      <span
                        key={vaccine}
                        className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        {vaccine}
                      </span>
                    ))}
                  </div>

                  <p className="mt-4 text-sm text-slate-500">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <p className="font-semibold">
                গুরুত্বপূর্ণ নির্দেশনা
              </p>
              <p className="mt-1">
                শিশুর EPI কার্ড ও স্বাস্থ্যকর্মীর নির্দেশনা অনুযায়ী
                টিকা প্রদান করতে হবে। কোনো ডোজ বাদ পড়লে পরবর্তী
                করণীয় জানতে EPI কেন্দ্রের সঙ্গে যোগাযোগ করুন।
              </p>
            </div>
          </section>

          {/* Quick Actions */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-bold text-slate-900">
              দ্রুত কার্যক্রম
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              প্রয়োজনীয় কাজ নির্বাচন করুন
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/children"
                className="flex items-center justify-between rounded-xl border border-slate-100 p-4 text-sm hover:border-teal-200 hover:bg-teal-50"
              >
                <span className="flex items-center gap-3">
                  <Baby size={19} className="text-teal-600" />
                  শিশু নিবন্ধন
                </span>
                <ArrowUpRight size={16} />
              </Link>

              <div className="flex cursor-not-allowed items-center gap-3 rounded-xl border border-slate-100 p-4 text-sm text-slate-400">
                <Syringe size={19} />
                টিকা প্রদান
              </div>

              <div className="flex cursor-not-allowed items-center gap-3 rounded-xl border border-slate-100 p-4 text-sm text-slate-400">
                <FileText size={19} />
                রিপোর্ট তৈরি
              </div>

              <div className="flex cursor-not-allowed items-center gap-3 rounded-xl border border-slate-100 p-4 text-sm text-slate-400">
                <MapPin size={19} />
                ওয়ার্ড তথ্য
              </div>
            </div>
          </section>

          {/* System Status */}
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="text-teal-600" />
              <h3 className="font-bold">সিস্টেম প্রস্তুত</h3>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              আপনি Login অবস্থায় আছেন। আপনার অ্যাকাউন্টের
              অনুমোদিত তথ্য অনুযায়ী Dashboard প্রদর্শিত হচ্ছে।
            </p>
          </section>

          <footer className="py-8 text-center text-xs text-slate-400">
            EasyEPI Management System
            <span className="text-xs">
                  <p>Developed By: Numan Ahmod </p>
                </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
