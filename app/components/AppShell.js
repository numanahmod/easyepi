
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  Menu,
  X,
  Bell,
  Search,
  LogOut,
  ShieldCheck,
  ChevronDown,
  LoaderCircle,
  House,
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

export default function AppShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);

  // শিশু, মহিলা ও জনসংখ্যা পেইজে ব্লক নির্বাচন অনুযায়ী Sidebar দেখানো/লুকানো।
  useEffect(() => {
    function updateSidebar() {
      let selectedBlock = "";

      try {
        if (pathname === "/children") {
          selectedBlock =
            sessionStorage.getItem("easyepi_selected_block") || "";
        } else if (pathname === "/women") {
          selectedBlock =
            sessionStorage.getItem("easyepi_women_selected_block") || "";
        } else if (pathname === "/population") {
          selectedBlock =
            sessionStorage.getItem("easyepi_population_selected_block") || "";
        } else {
          setShowSidebar(true);
          setMobileOpen(false);
          return;
        }
      } catch (error) {
        console.error("Sidebar state error:", error);
      }

      setShowSidebar(!selectedBlock);
      setMobileOpen(false);
    }

    updateSidebar();

    window.addEventListener("easyepi:block-change", updateSidebar);
    window.addEventListener("easyepi:women-block-change", updateSidebar);
    window.addEventListener("easyepi:population-block-change", updateSidebar);

    return () => {
      window.removeEventListener("easyepi:block-change", updateSidebar);
      window.removeEventListener("easyepi:women-block-change", updateSidebar);
      window.removeEventListener("easyepi:population-block-change", updateSidebar);
    };
  }, [pathname]);

  // Login যাচাই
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

        if (active) {
          setUser(data.user);
          setLoggingOut(false);

          // Health Assistant সরাসরি /users খুলতে পারবে না।
          if (
            pathname.startsWith("/users") &&
            data.user.role !== "admin"
          ) {
            router.replace("/");
          }
        }
      } catch (error) {
        console.error("Authentication error:", error);
        router.replace("/login");
      } finally {
        if (active) setLoading(false);
      }
    }

    checkLogin();

    return () => {
      active = false;
    };
  }, [router, pathname]);

  // Logout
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
    } catch (error) {
      console.error("Logout error:", error);
      alert(error.message || "Logout করতে সমস্যা হয়েছে।");
      setLoggingOut(false);
    }
  }

  const roleName =
    user?.role === "admin"
      ? "Administrator"
      : "Health Assistant";

  const assignedBlocks =
    user?.role === "admin"
      ? "সকল ব্লক"
      : user?.assignedBlocks?.length
        ? user.assignedBlocks.join(", ")
        : "কোনো ব্লক বরাদ্দ নেই";

  const pageTitle =
    pathname === "/children"
      ? "শিশু নিবন্ধন"
      : pathname.startsWith("/women")
        ? "মহিলা ও কিশোরী নিবন্ধন"
        : pathname.startsWith("/population")
          ? "জনসংখ্যা তথ্যভান্ডার"
          : pathname.startsWith("/users")
            ? "ব্যবহারকারী ব্যবস্থাপনা"
            : "EasyEPI";

  function renderMenu(mobile = false) {
    return menu
      .filter((item) => !item.adminOnly || user?.role === "admin")
      .map((item) => {
        const Icon = item.icon;

        const active =
          item.href === "/users"
            ? pathname.startsWith("/users")
            : item.href === "/women"
              ? pathname.startsWith("/women")
              : item.href === "/population"
                ? pathname.startsWith("/population")
                : item.href === "/children"
                  ? pathname.startsWith("/children")
                  : item.href === pathname;

        if (item.href) {
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => {
                if (mobile) setMobileOpen(false);
              }}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                active
                  ? "bg-teal-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon size={19} />
              {item.name}
            </Link>
          );
        }

        return (
          <div
            key={item.name}
            title="এই পেজটি এখনো তৈরি হয়নি"
            className="flex cursor-not-allowed items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-500"
          >
            <Icon size={19} />
            {item.name}
          </div>
        );
      });
  }

  if (loading || !user) {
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">

      {/* Desktop Sidebar */}
      {showSidebar && (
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
              {renderMenu()}
            </nav>
          </div>

          <div className="absolute bottom-5 left-4 right-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-sm font-semibold">EasyEPI</p>
            <p className="mt-1 text-xs text-slate-400">
              স্বাস্থ্যসেবা ডিজিটালাইজেশনের পথে
            </p>
          </div>
        </aside>
      )}

      {/* Main Area */}
      <main className={`min-h-screen ${showSidebar ? "lg:ml-64" : ""}`}>

        {/* Navbar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">

          {/* বাম পাশ */}
          <div className="flex min-w-0 items-center gap-3">

            {pathname !== "/" && (
              <Link
                href="/"
                title="ড্যাশবোর্ডে ফিরে যান"
                className="flex shrink-0 items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700 transition hover:bg-teal-100"
              >
                <House size={19} />
                <span>হোম</span>
              </Link>
            )}

            {showSidebar && (
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
                aria-label="Open menu"
              >
                <Menu />
              </button>
            )}

            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">
                {pageTitle}
              </h2>

              <p className="hidden text-xs text-slate-500 sm:block">
                EasyEPI / {pageTitle}
              </p>
            </div>
          </div>

          {/* ডান পাশ */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">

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
                <span className="hidden sm:inline">ব্যবহারকারী</span>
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
                      <p className="font-bold">{user.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {user.email}
                      </p>

                      <div className="mt-4 space-y-3 text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                          <ShieldCheck size={16} className="text-teal-600" />
                          {roleName}
                        </div>

                        <div className="flex items-start gap-2">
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

        {/* Page Content */}
        <div className="min-w-0">
          {children}
        </div>
      </main>

      {/* Mobile Sidebar */}
      {showSidebar && mobileOpen && (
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
              {renderMenu(true)}
            </nav>

            <div className="border-t border-slate-800 p-5">
              <p className="font-semibold">{user.name}</p>
              <p className="mt-1 text-xs text-slate-400">
                {roleName}
              </p>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                <LogOut size={17} />
                {loggingOut ? "Logout হচ্ছে..." : "Logout"}
              </button>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
