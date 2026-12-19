
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  Baby,
  Syringe,
  CalendarDays,
  AlertCircle,
  Users,
  LayoutDashboard,
  FileText,
  MapPin,
  Menu,
  X,
} from "lucide-react";

const menu = [
  { name: "ড্যাশবোর্ড", icon: LayoutDashboard, href: "/" },
  { name: "শিশু নিবন্ধন", icon: Baby, href: "/children" },
  { name: "শিশুর তালিকা", icon: Users, href: "/children" },
  { name: "টিকাদান", icon: Syringe, href: null },
  { name: "টিকার সময়সূচি", icon: CalendarDays, href: null },
  { name: "বকেয়া টিকা", icon: AlertCircle, href: null },
  { name: "রিপোর্ট", icon: FileText, href: null },
  { name: "ওয়ার্ড ব্যবস্থাপনা", icon: MapPin, href: null },
];

export default function EpiLayout({ title, subtitle, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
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
            {menu.map((item) => {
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

      <main className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-30 flex h-20 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu />
          </button>

          <div>
            <h2 className="text-lg font-bold">{title}</h2>
            <p className="hidden text-xs text-slate-500 sm:block">
              EasyEPI / {subtitle || title}
            </p>
          </div>
        </header>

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

              <div className="px-4 py-6">
                <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
                  Main Menu
                </p>

                <nav className="space-y-1">
                  {menu.map((item) => {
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
              </div>
            </aside>
          </>
        )}

        <div className="p-3 sm:p-5">
          {children}
        </div>
      </main>
    </div>
  );
}
