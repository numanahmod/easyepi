
"use client";

import { useState } from "react";

export default function SetupAdminPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    setupSecret: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const response = await fetch("/api/auth/setup-admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      setMessage(data.message || "একটি সমস্যা হয়েছে।");

      if (data.success) {
        setSuccess(true);
        setForm({
          name: "",
          email: "",
          password: "",
          setupSecret: "",
        });
      }
    } catch {
      setMessage("সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-7">
        <h1 className="text-2xl font-bold text-gray-800 text-center">
          EasyEPI Admin Setup
        </h1>

        <p className="text-sm text-gray-500 text-center mt-2 mb-6">
          প্রথম Admin অ্যাকাউন্ট তৈরি করুন
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Admin-এর নাম
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              maxLength={100}
              autoComplete="name"
              className="w-full border rounded-lg p-3"
              placeholder="আপনার নাম"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              ইমেইল
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              maxLength={254}
              autoComplete="email"
              className="w-full border rounded-lg p-3"
              placeholder="admin@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              পাসওয়ার্ড
            </label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              className="w-full border rounded-lg p-3"
              placeholder="কমপক্ষে ১২ অক্ষর"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Admin Setup Secret
            </label>
            <input
              type="password"
              name="setupSecret"
              value={form.setupSecret}
              onChange={handleChange}
              required
              autoComplete="off"
              className="w-full border rounded-lg p-3"
              placeholder="আপনার Setup Secret"
            />
          </div>

          <button
            type="submit"
            disabled={loading || success}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg p-3 disabled:opacity-50"
          >
            {loading ? "তৈরি হচ্ছে..." : "Admin অ্যাকাউন্ট তৈরি করুন"}
          </button>
        </form>

        {message && (
          <p
            className={`mt-4 text-center text-sm font-medium ${
              success ? "text-green-600" : "text-red-600"
            }`}
          >
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
