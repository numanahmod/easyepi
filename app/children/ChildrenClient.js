
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const BLOCKS = ["ক-১", "ক-২", "খ-১", "খ-২", "গ-১", "গ-২", "ঘ-১", "ঘ-২"];
 
const DOSES = [
  { key: "bcg", label: "BCG", group: "BCG", days: 0 },
  { key: "opv0", label: "০", group: "OPV", days: 0 },
  { key: "penta1", label: "১ম", group: "Penta", days: 42 },
  { key: "pcv1", label: "১ম", group: "PCV", days: 42 },
  { key: "opv1", label: "১ম", group: "bOPV", days: 42 },
  { key: "penta2", label: "২য়", group: "Penta", days: 70 },
  { key: "pcv2", label: "২য়", group: "PCV", days: 70 },
  { key: "opv2", label: "২য়", group: "bOPV", days: 70 },
  { key: "penta3", label: "৩য়", group: "Penta", days: 98 },
  { key: "pcv3", label: "৩য়", group: "PCV", days: 98 },
  { key: "opv3", label: "৩য়", group: "bOPV", days: 98 },
  { key: "ipv1", label: "১ম", group: "IPV", days: 98 },
  { key: "ipv2", label: "২য়", group: "IPV", days: 154 },
  { key: "mr1", label: "১ম", group: "MR", days: 270 },
  { key: "mr2", label: "২য়", group: "MR", days: 450 },
  { key: "tcv", label: "১ ডোজ", group: "TCV", days: 450 },
];

function toBanglaNumber(number) {
  return String(number).replace(/[0-9]/g, (digit) =>
    "০১২৩৪৫৬৭৮৯"[Number(digit)]
  );
}

const EMPTY = {
  registerSerial: "",
  registrationDate: "",
  childName: "",
  sex: "ছেলে",
  dateOfBirth: "",
  guardianName: "",
  village: "",
  mobile: "",
  holdingNumber: "",
  remarks: "",
  vaccinations: {},
};

const inputClass =
  "w-full min-w-0 rounded border border-slate-300 bg-white px-2 py-2 text-sm text-slate-900";

// বাংলা লেখা যাচাই।
function isBanglaText(value) {
  return /^[\u0980-\u09FF\s.,\-()/]+$/u.test(
    String(value || "").trim()
  );
}

// ইংরেজি সংখ্যায় ১১ ডিজিটের মোবাইল নম্বর যাচাই।
function isEnglishMobile(value) {
  return /^[0-9]{11}$/.test(String(value || ""));
}

// বাংলা ঘরের জন্য সতর্কবার্তা।
function BanglaHint({ value }) {
  if (!value || isBanglaText(value)) return null;

  return (
    <p className="mt-1 text-xs font-semibold text-red-600">
      অনুগ্রহ করে বাংলায় লিখুন।
    </p>
  );
}

// মোবাইল নম্বরের জন্য সতর্কবার্তা।
function MobileHint({ value }) {
  if (!value) return null;

  if (!/^[0-9]*$/.test(value)) {
    return (
      <p className="mt-1 text-xs font-semibold text-red-600">
        মোবাইল নম্বর ইংরেজি সংখ্যায় লিখুন। 
      </p>
    );
  }

  if (value.length < 11) {
    return (
      <p className="mt-1 text-xs font-semibold text-amber-600">
        আরও {11 - value.length}টি সংখ্যা লিখতে হবে।
      </p>
    );
  }

  if (value.length > 11) {
    return (
      <p className="mt-1 text-xs font-semibold text-red-600">
        মোবাইল নম্বর ১১ সংখ্যার বেশি হতে পারবে না।
      </p>
    );
  }

  return null;
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateAfter(date, days) {
  if (!date) return "";

  const d = new Date(`${date}T12:00:00`);
  if (Number.isNaN(d.getTime())) return "";

  d.setDate(d.getDate() + days);
  return localDateString(d);
}

function daysBetween(startDate, endDate) {
  if (!startDate || !endDate) return -1;

  const start = new Date(`${startDate}T12:00:00`);
  const end = new Date(`${endDate}T12:00:00`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    return -1;
  }

  return Math.floor((end - start) / 86400000);
}

// Penta, PCV ও bOPV-এর পরবর্তী ডোজ আগের ডোজের প্রকৃত তারিখ থেকে গণনা।
function getDoseDueDate(child, dose) {
  if (!child?.dateOfBirth) return "";

  const vaccinations = child.vaccinations || {};

  const sequentialSeries = {
    penta1: { previous: null },
    penta2: { previous: "penta1" },
    penta3: { previous: "penta2" },
    pcv1: { previous: null },
    pcv2: { previous: "pcv1" },
    pcv3: { previous: "pcv2" },
    opv1: { previous: null },
    opv2: { previous: "opv1" },
    opv3: { previous: "opv2" },
  };

  const rule = sequentialSeries[dose.key];

  if (rule) {
    if (!rule.previous) {
      return dateAfter(child.dateOfBirth, 42);
    }

    const previousDate = vaccinations[rule.previous];

    if (!previousDate) return "";

    return dateAfter(previousDate, 28);
  }

  return dateAfter(child.dateOfBirth, dose.days);
}

// প্রথমে রেজিস্ট্রেশনের তারিখ, এরপর রেজি. নম্বর অনুযায়ী সাজানো।
function compareRegistrationOrder(a, b) {
  const dateA = String(a.registrationDate || "");
  const dateB = String(b.registrationDate || "");

  if (dateA !== dateB) {
    return dateA.localeCompare(dateB);
  }

  return String(a.registerSerial || "").localeCompare(
    String(b.registerSerial || ""),
    "bn",
    { numeric: true }
  );
}

function bdDate(value) {
  if (!value) return "";

  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function getAge(date, todayString) {
  if (!date || !todayString) return "";

  const birth = new Date(`${date}T12:00:00`);
  const today = new Date(`${todayString}T12:00:00`);

  if (Number.isNaN(birth.getTime())) return "";

  const days = Math.floor((today - birth) / 86400000);

  if (days < 0) return "ভুল জন্মতারিখ";
  if (days < 30) return `${days} দিন`;

  let months =
    (today.getFullYear() - birth.getFullYear()) * 12 +
    today.getMonth() -
    birth.getMonth();

  if (today.getDate() < birth.getDate()) months--;

  if (months < 12) return `${Math.max(0, months)} মাস`;

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  return `${years} বছর ${remainingMonths} মাস`;
}

const VACCINE_GROUPS = DOSES.reduce((groups, dose) => {
  const last = groups[groups.length - 1];

  if (last && last.name === dose.group) {
    last.count++;
  } else {
    groups.push({
      name: dose.group,
      count: 1,
      id: `${dose.group}-${groups.length}`,
    });
  }

  return groups;
}, []);

function getTallyPriority(row, sessionDate) {
  const keys = row.due.map((dose) => dose.key);
  const has = (key) => keys.includes(key);

  if (has("mr2") || has("tcv")) return 1;
  if (has("mr1") || has("ipv2")) return 2;

  if (
    has("penta3") ||
    has("pcv3") ||
    has("opv3") ||
    has("ipv1")
  ) {
    return 3;
  }

  if (has("penta2") || has("pcv2") || has("opv2")) {
    return 4;
  }

  const ageDays = daysBetween(row.child.dateOfBirth, sessionDate);

  if (has("penta1") || has("pcv1") || has("opv1")) {
    return 5;
  }

  if (
    ageDays > 14 &&
    ageDays < 42 &&
    has("bcg") &&
    !has("opv0")
  ) {
    return 6;
  }

  if (
    ageDays >= 0 &&
    ageDays <= 14 &&
    (has("bcg") || has("opv0"))
  ) {
    return 7;
  }

  return 8;
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}

export default function ChildrenPage() {
  const [block, setBlock] = useState("");
  const [blockReady, setBlockReady] = useState(false);

  const [children, setChildren] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const [today, setToday] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [showTally, setShowTally] = useState(false);

  // আজকের তারিখ নির্ধারণ।
  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;

      const todayDate = localDateString();

      setToday(todayDate);
      setSessionDate(todayDate);

      setForm((old) => ({
        ...old,
        registrationDate: old.registrationDate || todayDate,
      }));
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // রিফ্রেশের পর একই ট্যাবে আগের নির্বাচিত ব্লক ফিরিয়ে আনা।
  useEffect(() => {
    let cancelled = false;
    let savedBlock = "";

    try {
      savedBlock = sessionStorage.getItem("easyepi_selected_block") || "";
    } catch (error) {
      console.error("Block restore error:", error);
    }

    queueMicrotask(() => {
      if (cancelled) return;

      if (BLOCKS.includes(savedBlock)) {
        setBlock(savedBlock);
      }

      setBlockReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // ব্লক নির্বাচন পরিবর্তন হলে একই ট্যাবে সংরক্ষণ।
  useEffect(() => {
    if (!blockReady) return;

    try {
      if (block) {
        sessionStorage.setItem("easyepi_selected_block", block);
      } else {
        sessionStorage.removeItem("easyepi_selected_block");
      }
    } catch (error) {
      console.error("Block save error:", error);
    }
  }, [block, blockReady]);

  // MongoDB থেকে নির্বাচিত ব্লকের শিশুদের তথ্য লোড।
  const loadData = useCallback(async () => {
    if (!block) {
      setChildren([]);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `/api/children?block=${encodeURIComponent(block)}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "তথ্য লোড করা যায়নি।");
      }

      const data = Array.isArray(result.children)
        ? result.children
        : [];

      data.sort(compareRegistrationOrder);

      setChildren(data);
    } catch (error) {
      console.error("Load error:", error);
      setMessage(error.message || "তথ্য লোড করতে সমস্যা হয়েছে।");
      setChildren([]);
    } finally {
      setLoading(false);
    }
  }, [block]);

  // ব্লক পরিবর্তন হলে MongoDB থেকে তথ্য লোড।
  useEffect(() => {
    if (!blockReady) return;

    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) {
        loadData();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [loadData, blockReady]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((old) => ({
      ...old,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm({
      ...EMPTY,
      registrationDate: today,
    });

    setEditing(null);
  }

  // নতুন নিবন্ধন অথবা MongoDB-তে তথ্য আপডেট।
  async function saveChild(event) {
    event.preventDefault();
    setMessage("");

    if (!form.registerSerial.trim()) {
      setMessage("রেজিস্টার নম্বর লিখতে হবে।");
      return;
    }

    if (!form.registrationDate) {
      setMessage("রেজিস্ট্রেশনের তারিখ দিতে হবে।");
      return;
    }

    if (!form.childName.trim()) {
      setMessage("শিশুর নাম লিখতে হবে।");
      return;
    }

    if (!form.sex) {
      setMessage("ছেলে/মেয়ে নির্বাচন করতে হবে।");
      return;
    }

    if (!form.dateOfBirth) {
      setMessage("শিশুর জন্মতারিখ দিতে হবে।");
      return;
    }

    if (!form.guardianName.trim()) {
      setMessage("বাবা/মা/অভিভাবকের নাম লিখতে হবে।");
      return;
    }

    if (!form.village.trim()) {
      setMessage("গ্রাম/পাড়া/মহল্লার নাম দিতে হবে।");
      return;
    }

    if (!form.mobile.trim()) {
      setMessage("মোবাইল নম্বর লিখতে হবে।");
      return;
    }

    // মোবাইল নম্বর অবশ্যই ইংরেজি সংখ্যায় ১১ ডিজিট হতে হবে।
    if (!isEnglishMobile(form.mobile.trim())) {
      setMessage(
        "মোবাইল নম্বর অবশ্যই ইংরেজি সংখ্যায় ঠিক ১১ ডিজিট হতে হবে।"
      );
      return;
    }

    if (form.dateOfBirth > today) {
      setMessage("জন্মতারিখ ভবিষ্যতের হতে পারে না।");
      return;
    }

    if (form.registrationDate > today) {
      setMessage("রেজিস্ট্রেশনের তারিখ ভবিষ্যতের হতে পারে না।");
      return;
    }

    // নির্দিষ্ট তথ্যগুলো বাংলায় লেখা বাধ্যতামূলক।
    const banglaFields = [
      ["registerSerial", "রেজি. নম্বর"],
      ["childName", "শিশুর নাম"],
      ["guardianName", "মা/পিতা/অভিভাবকের নাম"],
      ["village", "গ্রাম/পাড়া/মহল্লা"],
      ["holdingNumber", "বাড়ি/হোল্ডিং নম্বর"],
      ["remarks", "মন্তব্য"],
    ];

    for (const [key, label] of banglaFields) {
      const value = String(form[key] || "").trim();

      if (
        !value &&
        ["registerSerial", "childName", "guardianName", "village"].includes(key)
      ) {
        setMessage(`${label} লিখতে হবে।`);
        return;
      }

      if (value && !isBanglaText(value)) {
        setMessage(`${label} অবশ্যই বাংলায় লিখতে হবে।`);
        return;
      }
    }

    const oldChild = editing
      ? children.find((child) => child.id === editing)
      : null;

    const data = {
      registerSerial: form.registerSerial.trim(),
      registrationDate: form.registrationDate,
      childName: form.childName.trim(),
      sex: form.sex,
      dateOfBirth: form.dateOfBirth,
      guardianName: form.guardianName.trim(),
      village: form.village.trim(),
      mobile: form.mobile.trim(),
      holdingNumber: form.holdingNumber || "",
      remarks: form.remarks || "",
      blockCode: block,
      vaccinations: oldChild?.vaccinations || form.vaccinations || {},
    };

    try {
      const response = await fetch(
        editing
          ? `/api/children/${encodeURIComponent(editing)}`
          : "/api/children",
        {
          method: editing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "তথ্য সংরক্ষণ করা যায়নি।");
      }

      setMessage(
        editing
          ? "শিশুর তথ্য আপডেট হয়েছে।"
          : "নতুন শিশু নিবন্ধন সম্পন্ন হয়েছে।"
      );

      resetForm();
      await loadData();
    } catch (error) {
      console.error("Save error:", error);
      setMessage(error.message || "তথ্য সংরক্ষণ করা যায়নি।");
    }
  }

  function editChild(child) {
    setEditing(child.id);

    setForm({
      ...EMPTY,
      ...child,
      vaccinations: child.vaccinations || {},
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // MongoDB-তে টিকার প্রকৃত তারিখ সংরক্ষণ।
 
async function saveDose(child, key, value) {
  try {
    const vaccinations = {
      ...(child.vaccinations || {}),
      [key]: value,
    };

    const response = await fetch(
      `/api/children/${encodeURIComponent(child.id)}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ vaccinations }),
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "টিকার তারিখ সংরক্ষণ করা যায়নি।"
      );
    }

    // শুধু সংশ্লিষ্ট শিশুর তথ্য আপডেট হবে।
    setChildren((previousChildren) =>
      previousChildren.map((item) =>
        item.id === child.id
          ? {
              ...item,
              vaccinations:
                result.child?.vaccinations || vaccinations,
            }
          : item
      )
    );

    setMessage("টিকার প্রকৃত তারিখ সংরক্ষণ হয়েছে।");
  } catch (error) {
    console.error("Vaccine save error:", error);
    setMessage(
      error.message || "টিকার তারিখ সংরক্ষণ করা যায়নি।"
    );
  }
}


  // MongoDB থেকে শিশুর তথ্য মুছে ফেলা।
  async function removeChild(child) {
    const confirmed = window.confirm(
      `${child.childName} - এই তথ্য মুছে ফেলতে চাও?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/children/${encodeURIComponent(child.id)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "তথ্য মুছে ফেলা যায়নি।");
      }

      await loadData();
      setMessage("শিশুর তথ্য মুছে ফেলা হয়েছে।");
    } catch (error) {
      console.error("Delete error:", error);
      setMessage(error.message || "তথ্য মুছে ফেলা যায়নি।");
    }
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return children;

    return children.filter((child) =>
      [
        child.registerSerial,
        child.childName,
        child.guardianName,
        child.village,
        child.mobile,
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      )
    );
  }, [children, search]);

  // সেশনের তারিখ অনুযায়ী প্রাপ্য ডোজ।
  const tally = useMemo(() => {
    if (!sessionDate) return [];

    const rows = children
      .map((child) => {
        const ageDays = daysBetween(child.dateOfBirth, sessionDate);

        if (ageDays < 0) {
          return { child, due: [] };
        }

        const vaccinations = child.vaccinations || {};

        const ordinaryDue = DOSES.filter((dose) => {
          if (dose.key === "bcg" || dose.key === "opv0") {
            return false;
          }

          const dueDate = getDoseDueDate(child, dose);
          const actualDate = vaccinations[dose.key];

          return Boolean(
            dueDate &&
              dueDate <= sessionDate &&
              !actualDate
          );
        });

        const due = [...ordinaryDue];

        const bcgMissing = !vaccinations.bcg;
        const opv0Missing = !vaccinations.opv0;

        const hasFirstDose = ordinaryDue.some((dose) =>
          ["penta1", "pcv1", "opv1"].includes(dose.key)
        );

        if (ageDays <= 14) {
          if (bcgMissing) {
            due.push(DOSES.find((dose) => dose.key === "bcg"));
          }

          if (opv0Missing) {
            due.push(DOSES.find((dose) => dose.key === "opv0"));
          }
        } else if (ageDays < 42) {
          if (bcgMissing) {
            due.push(DOSES.find((dose) => dose.key === "bcg"));
          }
        } else if (hasFirstDose && bcgMissing) {
          due.push(DOSES.find((dose) => dose.key === "bcg"));
        }

        const orderedDue = DOSES.filter((dose) =>
          due.some((item) => item.key === dose.key)
        );

        return {
          child,
          due: orderedDue,
        };
      })
      .filter((row) => row.due.length > 0);

    rows.sort((a, b) => {
      const priorityA = getTallyPriority(a, sessionDate);
      const priorityB = getTallyPriority(b, sessionDate);

      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }

      return compareRegistrationOrder(a.child, b.child);
    });

    return rows;
  }, [children, sessionDate]);

  // ব্লক লোড হওয়া পর্যন্ত অপেক্ষা।
  if (!blockReady) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-5 text-slate-900">
        <p className="rounded-lg bg-white p-5 shadow">
          লোড হচ্ছে...
        </p>
      </main>
    );
  }

  // ব্লক নির্বাচন।
  if (!block) {
    return (
      <main className="min-h-screen bg-slate-100 p-5 text-slate-900">
        <div className="mx-auto max-w-4xl rounded-xl bg-white p-6 shadow">
          <h1 className="text-3xl font-bold text-blue-800">
            EasyEPI
          </h1>

          <h2 className="mt-6 text-xl font-bold">
            শিশু নিবন্ধন — ব্লক নির্বাচন
          </h2>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {BLOCKS.map((item) => (
              <button
                key={item}
                onClick={() => {
                  setBlock(item);
                  sessionStorage.setItem("easyepi_selected_block", item);
                  window.dispatchEvent(new Event("easyepi:block-change"));
                }}
                className="rounded-lg border-2 border-blue-200 bg-blue-50 p-6 text-xl font-bold text-blue-800 hover:bg-blue-100"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-3 text-slate-900 sm:p-5">
      <div className="mx-auto max-w-full space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow">
          <div>
            <h1 className="text-2xl font-bold text-blue-800">
              ইপিআই — নবজাতক শিশুদের রেজিস্ট্রেশন ও টিকাদান তথ্য
            </h1>

            <p className="mt-1 font-semibold">
              নির্বাচিত ব্লক: {block}
            </p>
          </div>

          <button
            onClick={() => {
              setBlock("");
              sessionStorage.removeItem("easyepi_selected_block");
              window.dispatchEvent(new Event("easyepi:block-change"));
              resetForm();
              setShowTally(false);
            }}
            className="rounded bg-slate-700 px-4 py-2 text-white"
          >
            ব্লক পরিবর্তন
          </button>
        </header>

        {message && (
          <div className="rounded border border-blue-200 bg-blue-50 p-3 text-blue-900">
            {message}
          </div>
        )}

        <section className="rounded-xl bg-white p-5 shadow">
          <h2 className="mb-4 text-xl font-bold">
            {editing ? "শিশুর তথ্য সংশোধন" : "নতুন শিশু নিবন্ধন"}
          </h2>

          <form
            onSubmit={saveChild}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <Field label="রেজিস্টার নম্বর *">
              <input
                className={inputClass}
                name="registerSerial"
                value={form.registerSerial}
                onChange={updateField}
                required
              />
              <BanglaHint value={form.registerSerial} />
            </Field>

            <Field label="রেজিস্ট্রেশনের তারিখ *">
              <input
                className={inputClass}
                type="date"
                name="registrationDate"
                value={form.registrationDate}
                onChange={updateField}
                max={today || undefined}
                required
              />
            </Field>

            <Field label="শিশুর নাম *">
              <input
                className={inputClass}
                name="childName"
                value={form.childName}
                onChange={updateField}
                required
              />
              <BanglaHint value={form.childName} />
            </Field>

            <Field label="ছেলে/মেয়ে *">
              <select
                className={inputClass}
                name="sex"
                value={form.sex}
                onChange={updateField}
                required
              >
                <option>ছেলে</option>
                <option>মেয়ে</option>
              </select>
            </Field>

            <Field label="জন্ম তারিখ *">
              <input
                className={inputClass}
                type="date"
                name="dateOfBirth"
                value={form.dateOfBirth}
                onChange={updateField}
                max={today || undefined}
                required
              />
            </Field>

            <Field label="মা/পিতা/অভিভাবকের নাম *">
              <input
                className={inputClass}
                name="guardianName"
                value={form.guardianName}
                onChange={updateField}
                required
              />
              <BanglaHint value={form.guardianName} />
            </Field>

            <Field label="গ্রাম/পাড়া/মহল্লা *">
              <input
                className={inputClass}
                name="village"
                value={form.village}
                onChange={updateField}
                required
              />
              <BanglaHint value={form.village} />
            </Field>

            <Field label="মোবাইল নম্বর *">
              <input
                className={inputClass}
                name="mobile"
                type="tel"
                inputMode="numeric"
                maxLength={11}
                placeholder=""
                value={form.mobile}
                onChange={updateField}
                required
              />
              <MobileHint value={form.mobile} />
            </Field>

            <Field label="বাড়ি/হোল্ডিং নম্বর">
              <input
                className={inputClass}
                name="holdingNumber"
                value={form.holdingNumber}
                onChange={updateField}
              />
              <BanglaHint value={form.holdingNumber} />
            </Field>

            <Field label="মন্তব্য">
              <input
                className={inputClass}
                name="remarks"
                value={form.remarks}
                onChange={updateField}
              />
              <BanglaHint value={form.remarks} />
            </Field>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={!today}
                className="rounded bg-blue-700 px-5 py-2 font-bold text-white disabled:opacity-50"
              >
                {editing ? "আপডেট সংরক্ষণ" : "নিবন্ধন সংরক্ষণ"}
              </button>

              {editing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded bg-slate-200 px-4 py-2"
                >
                  বাতিল
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="register-print rounded-xl bg-white p-4 shadow">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">
                নবজাতক শিশুদের রেজিস্ট্রেশন ও টিকাদান তথ্য
              </h2>

              <p className="text-sm text-slate-600">
                ব্লক: {block} | মোট শিশু: {children.length} জন
              </p>
            </div>

            <div className="no-print flex flex-wrap gap-2">
              <input
                className={`${inputClass} w-64`}
                placeholder="নাম বা রেজিস্টার নম্বর খুঁজুন"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <button
                onClick={() => window.print()}
                className="rounded bg-green-700 px-4 py-2 text-white"
              >
                রেজিস্টার প্রিন্ট
              </button>
            </div>
          </div>

          {loading ? (
            <p className="p-5 text-center">তথ্য লোড হচ্ছে...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="register-table min-w-[1900px] w-full border-collapse text-center text-xs">
                <thead>
                  <tr className="bg-blue-100">
                    <th rowSpan="3">রেজি. নং</th>
                    <th rowSpan="3">রেজি. তারিখ</th>
                    <th rowSpan="3">শিশুর নাম</th>
                    <th rowSpan="3">ছেলে/মেয়ে</th>
                    <th rowSpan="3">জন্ম তারিখ</th>
                    <th rowSpan="3">মা/পিতা/অভিভাবকের নাম</th>
                    <th rowSpan="3">গ্রাম/পাড়া/মহল্লা</th>
                    <th rowSpan="3">মোবাইল নম্বর</th>
                    <th rowSpan="3">বাড়ি/হোল্ডিং নম্বর</th>
                    <th rowSpan="3">শিশুর বয়স</th>
                    <th colSpan="3">টিকার নির্ধারিত তারিখ</th>
                    <th colSpan={DOSES.length}>টিকা প্রদানের তারিখ</th>
                    <th rowSpan="3">মন্তব্য</th>
                    <th rowSpan="3" className="no-print">কাজ</th>
                  </tr>

                  <tr className="bg-blue-50">
                    <th rowSpan="2">Penta-1</th>
                    <th rowSpan="2">MR-1</th>
                    <th rowSpan="2">MR-2 / TCV</th>

                    {VACCINE_GROUPS.map((group) => (
                      <th key={group.id} colSpan={group.count}>
                        {group.name}
                      </th>
                    ))}
                  </tr>

                  <tr className="bg-blue-50">
                    {DOSES.map((dose) => (
                      <th key={dose.key}>{dose.label}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((child, index) => (
                    <tr
                      key={child.id}
                      className={index % 2 ? "bg-slate-50" : "bg-white"}
                    >
                      <td>{child.registerSerial}</td>
                      <td>{bdDate(child.registrationDate)}</td>
                      <td>{child.childName}</td>
                      <td>{child.sex}</td>
                      <td>{bdDate(child.dateOfBirth)}</td>
                      <td>{child.guardianName}</td>
                      <td>{child.village}</td>
                      <td>{child.mobile}</td>
                      <td>{child.holdingNumber}</td>
                      <td>{getAge(child.dateOfBirth, today)}</td>

                      <td>
                        {bdDate(
                          getDoseDueDate(
                            child,
                            DOSES.find((dose) => dose.key === "penta1")
                          )
                        )}
                      </td>

                      <td>{bdDate(dateAfter(child.dateOfBirth, 270))}</td>
                      <td>{bdDate(dateAfter(child.dateOfBirth, 450))}</td>

                      {DOSES.map((dose) => (
                        <td key={dose.key}>
                          <input
                            aria-label={`${child.childName} ${dose.group} ${dose.label}`}
                            type="date"
                            className="dose-input"
                            value={child.vaccinations?.[dose.key] || ""}
                            onChange={(event) =>
                              saveDose(child, dose.key, event.target.value)
                            }
                          />
                        </td>
                      ))}

                      <td>{child.remarks}</td>

                      <td className="no-print">
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => editChild(child)}
                            className="rounded bg-amber-100 px-2 py-1 text-amber-900"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => removeChild(child)}
                            className="rounded bg-red-100 px-2 py-1 text-red-800"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={DOSES.length + 17} className="p-6">
                        কোনো শিশু পাওয়া যায়নি।
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-3 text-xs text-slate-500">
            টিকার ঘরে প্রকৃত টিকা প্রদানের তারিখ লিখবে। তারিখ পরিবর্তন করলে সংরক্ষিত হবে।
          </p>
        </section>

        <section className="rounded-xl bg-white p-5 shadow">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">দৈনিক EPI ট্যালি শিট</h2>

            <button
              onClick={() => setShowTally((old) => !old)}
              className="rounded bg-indigo-700 px-4 py-2 text-white"
            >
              {showTally ? "বন্ধ করো" : "ট্যালি তৈরি করো"}
            </button>
          </div>

          {showTally && (
            <div className="mt-4">
              <div className="no-print mb-4">
                <label className="block font-semibold">
                  সেশনের তারিখ
                </label>

                <input
                  className={`${inputClass} mt-2 max-w-xs`}
                  type="date"
                  value={sessionDate}
                  onChange={(event) => setSessionDate(event.target.value)}
                />
              </div>

              <div className="tally-print">
                <div className="mb-4 text-center">
                  <h2 className="text-2xl font-bold text-slate-900">
                    দৈনিক EPI ট্যালি শিট
                  </h2>

                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    ব্লক: {block}　 |　 ট্যালির তারিখ: {bdDate(sessionDate)}
                  </p>
                </div>

                <div className="mb-3 flex flex-wrap justify-between gap-2 text-sm font-semibold text-slate-800">
                  <span>মোট শিশু: {tally.length} জন</span>
                  <span>
                    মোট প্রাপ্য টিকা:{" "}
                    {tally.reduce(
                      (total, row) => total + row.due.length,
                      0
                    )}{" "}
                    ডোজ
                  </span>
                </div>

                {(() => {
                  const dueDoseColumns = DOSES.filter((dose) =>
                    tally.some((row) =>
                      row.due.some((item) => item.key === dose.key)
                    )
                  );

                  return (
                    <div className="overflow-x-auto">
                      <table className="tally-table w-full border-collapse text-sm">
                        <thead>
                          <tr>
                            <th>ক্রমিক নং</th>
                            <th>রেজি. নং</th>
                            <th>রেজি. তারিখ</th>
                            <th>শিশুর নাম</th>
                            <th>জন্ম তারিখ</th>
                            <th>বাবা/মায়ের নাম</th>
                            <th>মোবাইল নম্বর</th>

                            {dueDoseColumns.map((dose) => (
                              <th key={dose.key}>
                                {dose.group} {dose.label}
                              </th>
                            ))}
                          </tr>
                        </thead>

                        <tbody>
                          {tally.map((row, index) => (
                            <tr key={row.child.id}>
                              <td>{toBanglaNumber(index + 1)}</td>
                              <td>{row.child.registerSerial || ""}</td>
                              <td>{bdDate(row.child.registrationDate)}</td>
                              <td className="tally-child-name">
                                {row.child.childName}
                              </td>
                              <td>{bdDate(row.child.dateOfBirth)}</td>
                              <td>{row.child.guardianName || ""}</td>
                              <td>{row.child.mobile || ""}</td>

                              {dueDoseColumns.map((dose) => (
                                <td key={dose.key}>
                                  {row.due.some(
                                    (item) => item.key === dose.key
                                  )
                                    ? "○"
                                    : ""}
                                </td>
                              ))}
                            </tr>
                          ))}

                          {tally.length === 0 && (
                            <tr>
                              <td
                                colSpan={7 + dueDoseColumns.length}
                                className="py-6 text-center"
                              >
                                এই তারিখে কোনো শিশুর টিকা প্রাপ্য পাওয়া যায়নি।
                              </td>
                            </tr>
                          )}
                        </tbody>

                        {tally.length > 0 && (
                          <tfoot>
                            <tr>
                              <th colSpan={7}>মোট প্রাপ্য</th>

                              {dueDoseColumns.map((dose) => (
                                <th key={dose.key}>
                                  {tally.reduce(
                                    (count, row) =>
                                      count +
                                      (row.due.some(
                                        (item) => item.key === dose.key
                                      )
                                        ? 1
                                        : 0),
                                    0
                                  )}
                                </th>
                              ))}
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  );
                })()}

                <div className="mt-10 flex justify-between gap-8 text-sm text-slate-900">
                  <div className="text-center">
                    ______________________
                    <p>টিকাদানকারীর স্বাক্ষর</p>
                  </div>

                  <div className="text-center">
                    ______________________
                    <p>স্বাস্থ্য সহকারীর স্বাক্ষর</p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  document.body.classList.add("print-tally");

                  const cleanup = () =>
                    document.body.classList.remove("print-tally");

                  window.addEventListener("afterprint", cleanup, {
                    once: true,
                  });

                  window.print();
                }}
                className="no-print mt-4 rounded bg-green-700 px-5 py-2 font-semibold text-white"
              >
                ট্যালি প্রিন্ট
              </button>
            </div>
          )}
        </section>
      </div>

      <style jsx global>{`
        .register-table th,
        .register-table td {
          border: 1px solid #475569;
          padding: 5px 4px;
          vertical-align: middle;
          min-width: 65px;
        }

        .register-table th {
          font-weight: 700;
          white-space: normal;
          line-height: 1.5;
        }

        .register-table td {
          height: 48px;
        }

        .dose-input {
          width: 105px;
          font-size: 10px;
          color: #111827;
          background: white;
        }

        .tally-table th,
        .tally-table td {
          border: 1px solid #334155;
          padding: 7px 6px;
          color: #111827;
          text-align: center;
          vertical-align: middle;
        }

        .tally-table th {
          background: #e8eefc;
          font-weight: 700;
          white-space: nowrap;
        }

        .tally-table tbody tr:nth-child(even) {
          background: #f8fafc;
        }

        .tally-child-name {
          min-width: 130px;
          font-weight: 600;
          text-align: left !important;
        }

        @media print {
          @page {
            size: A3 landscape;
            margin: 7mm;
          }

          body:not(.print-tally) * {
            visibility: hidden;
          }

          body:not(.print-tally) .register-print,
          body:not(.print-tally) .register-print * {
            visibility: visible;
          }

          body:not(.print-tally) .register-print {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            box-shadow: none !important;
          }

          body:not(.print-tally) .register-table {
            width: 100%;
            min-width: 0 !important;
            font-size: 7px !important;
          }

          body:not(.print-tally) .register-table th,
          body:not(.print-tally) .register-table td {
            padding: 2px !important;
          }

          body:not(.print-tally) .dose-input {
            border: 0;
            width: 55px;
          }

          body.print-tally * {
            visibility: hidden !important;
          }

          body.print-tally .tally-print,
          body.print-tally .tally-print * {
            visibility: visible !important;
          }

          body.print-tally .tally-print {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
          }

          body.print-tally .tally-table {
            width: 100% !important;
            table-layout: auto;
            font-size: 9px !important;
          }

          body.print-tally .tally-table th,
          body.print-tally .tally-table td {
            padding: 4px 3px !important;
          }

          body.print-tally .no-print {
            display: none !important;
          }
        }
      `}</style>
    </main>
  );
}
