
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  RefreshCw,
  Pencil,
  ShieldCheck,
  ShieldOff,
  Save,
  X,
  LockKeyhole,
  Mail,
  User,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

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

const initialForm = {
  name: "",
  email: "",
  password: "",
  assignedBlocks: [],
};

// ব্লক নির্বাচন Component
function BlockSelector({ selected, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {BLOCKS.map((block) => {
        const checked = selected.includes(block);

        return (
          <label
            key={block}
            className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 transition ${
              checked
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => {
                const updated = checked
                  ? selected.filter((item) => item !== block)
                  : [...selected, block];

                onChange(updated);
              }}
              className="h-4 w-4 accent-blue-600"
            />

            <span className="text-sm font-semibold">{block}</span>
          </label>
        );
      })}
    </div>
  );
}

export default function UsersClient() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(initialForm);

  const [editingUser, setEditingUser] = useState(null);

  const [editForm, setEditForm] = useState({
    name: "",
    assignedBlocks: [],
    password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // ব্যবহারকারীর তালিকা লোড
  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/users", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        window.location.href = "/";
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "ব্যবহারকারীর তালিকা লোড করা যায়নি।"
        );
      }

      setUsers(result.users || []);
    } catch (err) {
      setError(err.message || "একটি সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, []);

  // প্রথমবার পেজ চালু হলে ব্যবহারকারী লোড
  useEffect(() => {
    let cancelled = false;

    async function fetchInitialUsers() {
      try {
        const response = await fetch("/api/users", {
          method: "GET",
          cache: "no-store",
        });

        const result = await response.json();

        if (cancelled) return;

        if (response.status === 401 || response.status === 403) {
          window.location.href = "/";
          return;
        }

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "ব্যবহারকারীর তালিকা লোড করা যায়নি।"
          );
        }

        setUsers(result.users || []);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "একটি সমস্যা হয়েছে।");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchInitialUsers();

    return () => {
      cancelled = true;
    };
  }, []);

  // নতুন ব্যবহারকারী তৈরি
  async function createUser(event) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!form.name.trim()) {
      setError("ব্যবহারকারীর নাম লিখুন।");
      return;
    }

    if (form.assignedBlocks.length === 0) {
      setError("অন্তত একটি ব্লক নির্বাচন করুন।");
      return;
    }

    if (form.password.length < 12 || form.password.length > 128) {
      setError("পাসওয়ার্ড ১২ থেকে ১২৮ অক্ষরের হতে হবে।");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "অ্যাকাউন্ট তৈরি করা যায়নি।"
        );
      }

      setForm(initialForm);
      setMessage("নতুন Health Assistant অ্যাকাউন্ট তৈরি হয়েছে।");

      await loadUsers();
    } catch (err) {
      setError(err.message || "অ্যাকাউন্ট তৈরি করতে সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  // Edit শুরু
  function startEditing(user) {
    setMessage("");
    setError("");

    setEditingUser(user);

    setEditForm({
      name: user.name || "",
      assignedBlocks: user.assignedBlocks || [],
      password: "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Edit সংরক্ষণ
  async function saveUser(event) {
    event.preventDefault();

    if (!editingUser) return;

    setMessage("");
    setError("");

    if (!editForm.name.trim()) {
      setError("ব্যবহারকারীর নাম লিখুন।");
      return;
    }

    if (editForm.assignedBlocks.length === 0) {
      setError("অন্তত একটি ব্লক নির্বাচন করুন।");
      return;
    }

    if (
      editForm.password &&
      (editForm.password.length < 12 ||
        editForm.password.length > 128)
    ) {
      setError("নতুন পাসওয়ার্ড ১২ থেকে ১২৮ অক্ষরের হতে হবে।");
      return;
    }

    const payload = {
      name: editForm.name.trim(),
      assignedBlocks: editForm.assignedBlocks,
    };

    if (editForm.password) {
      payload.password = editForm.password;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `/api/users/${encodeURIComponent(editingUser.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "তথ্য আপডেট করা যায়নি।"
        );
      }

      setEditingUser(null);

      setEditForm({
        name: "",
        assignedBlocks: [],
        password: "",
      });

      setMessage("ব্যবহারকারীর তথ্য সফলভাবে আপডেট হয়েছে।");

      await loadUsers();
    } catch (err) {
      setError(err.message || "আপডেট করতে সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  // Active / Inactive
  async function toggleStatus(user) {
    const newStatus = !user.isActive;

    const confirmed = window.confirm(
      `${user.name} অ্যাকাউন্টটি ${
        newStatus ? "Active" : "Inactive"
      } করতে চান?`
    );

    if (!confirmed) return;

    setMessage("");
    setError("");
    setSaving(true);

    try {
      const response = await fetch(
        `/api/users/${encodeURIComponent(user.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            isActive: newStatus,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "অ্যাকাউন্টের অবস্থা পরিবর্তন করা যায়নি।"
        );
      }

      setMessage(
        newStatus
          ? "অ্যাকাউন্ট Active করা হয়েছে।"
          : "অ্যাকাউন্ট Inactive করা হয়েছে।"
      );

      await loadUsers();
    } catch (err) {
      setError(err.message || "একটি সমস্যা হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
              <Users size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                ব্যবহারকারী ব্যবস্থাপনা
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Health Assistant অ্যাকাউন্ট তৈরি ও পরিচালনা করুন।
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadUsers}
            disabled={loading || saving}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            রিফ্রেশ
          </button>
        </div>

        {/* Messages */}
        {message && (
          <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={19} />
            {message}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} />
            {error}
          </div>
        )}

        {/* Create User */}
        {!editingUser && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-green-100 p-2 text-green-700">
                <UserPlus size={21} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  নতুন Health Assistant তৈরি
                </h2>

                <p className="text-xs text-slate-500">
                  নতুন ব্যবহারকারীর তথ্য ও দায়িত্বপ্রাপ্ত ব্লক নির্ধারণ করুন।
                </p>
              </div>
            </div>

            <form onSubmit={createUser} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    <User size={15} className="mr-1 inline" />
                    সম্পূর্ণ নাম
                  </label>

                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={form.name}
                    onChange={(e) =>
                      setForm((previous) => ({
                        ...previous,
                        name: e.target.value,
                      }))
                    }
                    placeholder="Health Assistant-এর নাম"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    <Mail size={15} className="mr-1 inline" />
                    ইমেইল
                  </label>

                  <input
                    type="email"
                    required
                    maxLength={254}
                    value={form.email}
                    onChange={(e) =>
                      setForm((previous) => ({
                        ...previous,
                        email: e.target.value,
                      }))
                    }
                    placeholder="example@email.com"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    <LockKeyhole size={15} className="mr-1 inline" />
                    প্রাথমিক পাসওয়ার্ড
                  </label>

                  <input
                    type="password"
                    required
                    minLength={12}
                    maxLength={128}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) =>
                      setForm((previous) => ({
                        ...previous,
                        password: e.target.value,
                      }))
                    }
                    placeholder="কমপক্ষে ১২ অক্ষরের পাসওয়ার্ড"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                  <p className="mt-1 text-xs text-slate-500">
                    পাসওয়ার্ড ১২–১২৮ অক্ষরের হতে হবে।
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-3 block text-sm font-bold text-slate-700">
                  দায়িত্বপ্রাপ্ত ব্লক নির্বাচন করুন
                </label>

                <BlockSelector
                  selected={form.assignedBlocks}
                  onChange={(blocks) =>
                    setForm((previous) => ({
                      ...previous,
                      assignedBlocks: blocks,
                    }))
                  }
                />

                <p className="mt-2 text-xs text-slate-500">
                  নির্বাচিত ব্লক: {form.assignedBlocks.length}টি
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <UserPlus size={18} />
                {saving ? "তৈরি হচ্ছে..." : "অ্যাকাউন্ট তৈরি করুন"}
              </button>
            </form>
          </section>
        )}

        {/* Edit User */}
        {editingUser && (
          <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  ব্যবহারকারীর তথ্য পরিবর্তন
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingUser.email}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                title="বন্ধ করুন"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveUser} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  ব্যবহারকারীর নাম
                </label>

                <input
                  type="text"
                  required
                  maxLength={100}
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm((previous) => ({
                      ...previous,
                      name: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-3 block text-sm font-bold text-slate-700">
                  দায়িত্বপ্রাপ্ত ব্লক
                </label>

                <BlockSelector
                  selected={editForm.assignedBlocks}
                  onChange={(blocks) =>
                    setEditForm((previous) => ({
                      ...previous,
                      assignedBlocks: blocks,
                    }))
                  }
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে)
                </label>

                <input
                  type="password"
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  value={editForm.password}
                  onChange={(e) =>
                    setEditForm((previous) => ({
                      ...previous,
                      password: e.target.value,
                    }))
                  }
                  placeholder="খালি রাখলে আগের পাসওয়ার্ড থাকবে"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                <p className="mt-1 text-xs text-slate-500">
                  নতুন পাসওয়ার্ড না দিলে বর্তমান পাসওয়ার্ড অপরিবর্তিত থাকবে।
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <Save size={17} />
                  {saving ? "সংরক্ষণ হচ্ছে..." : "পরিবর্তন সংরক্ষণ"}
                </button>

                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <X size={17} />
                  বাতিল
                </button>
              </div>
            </form>
          </section>
        )}

        {/* User List */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                সকল ব্যবহারকারী
              </h2>

              <p className="text-sm text-slate-500">
                মোট {users.length}টি অ্যাকাউন্ট
              </p>
            </div>

            <div className="flex gap-3 text-xs">
              <span className="rounded-full bg-green-100 px-3 py-1.5 font-semibold text-green-700">
                Active: {users.filter((u) => u.isActive).length}
              </span>

              <span className="rounded-full bg-red-100 px-3 py-1.5 font-semibold text-red-700">
                Inactive: {users.filter((u) => !u.isActive).length}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
              <RefreshCw size={18} className="animate-spin" />
              ব্যবহারকারীর তালিকা লোড হচ্ছে...
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center">
              <Users
                size={35}
                className="mx-auto mb-3 text-slate-300"
              />

              <p className="font-semibold text-slate-600">
                এখনো কোনো Health Assistant অ্যাকাউন্ট নেই।
              </p>

              <p className="mt-1 text-sm text-slate-400">
                উপরের ফর্ম থেকে নতুন অ্যাকাউন্ট তৈরি করুন।
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex flex-col gap-4 p-5 transition hover:bg-slate-50 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-slate-800">
                        {user.name}
                      </h3>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          user.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>

                      <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                        {user.role === "admin"
                          ? "Admin"
                          : "Health Assistant"}
                      </span>
                    </div>

                    <p className="mt-1 break-all text-sm text-slate-500">
                      {user.email}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500">
                        দায়িত্বপ্রাপ্ত ব্লক:
                      </span>

                      {(user.assignedBlocks || []).map((block) => (
                        <span
                          key={block}
                          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                        >
                          {block}
                        </span>
                      ))}

                      {(!user.assignedBlocks ||
                        user.assignedBlocks.length === 0) && (
                        <span className="text-xs text-slate-400">
                          কোনো ব্লক নির্ধারিত নেই
                        </span>
                      )}
                    </div>
                  </div>

                  {user.role === "health_assistant" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => startEditing(user)}
                        disabled={saving}
                        className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      >
                        <Pencil size={16} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleStatus(user)}
                        disabled={saving}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50 ${
                          user.isActive
                            ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                            : "border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                        }`}
                      >
                        {user.isActive ? (
                          <>
                            <ShieldOff size={16} />
                            Inactive করুন
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={16} />
                            Active করুন
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Security Notice */}
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>নিরাপত্তা:</strong> Inactive করা অ্যাকাউন্ট দিয়ে আর Login করা যাবে না। তবে ওই ব্যবহারকারীর আগের তথ্য ও রেকর্ড ডাটাবেজে সংরক্ষিত থাকবে। কোনো অ্যাকাউন্ট স্থায়ীভাবে Delete করা হয় না।
        </div>
      </div>
    </div>
  );
}
