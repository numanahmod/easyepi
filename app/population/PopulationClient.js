
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  Pencil,
  Trash2,
  Printer,
  ArrowLeft,
  RefreshCw,
  Save,
  X,
  UsersRound,
  UserRound,
  Baby,
  Filter,
  MapPin,
  CalendarDays,
  ClipboardList,
} from "lucide-react";

const BLOCKS = ["ক-১", "ক-২", "খ-১", "খ-২", "গ-১", "গ-২", "ঘ-১", "ঘ-২"];

const EMPTY_PERSON = {
  personSerial: "",
  householdNumber: "",
  personName: "",
  gender: "পুরুষ",
  dateOfBirth: "",
  guardianName: "",
  relationshipToHead: "",
  profession: "",
  village: "",
  mobile: "",
  remarks: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100";

const errorInputClass =
  "w-full rounded-xl border border-red-400 bg-red-50 px-3.5 py-3 text-sm text-slate-700 outline-none transition focus:border-red-500 focus:ring-4 focus:ring-red-100";

function todayString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return "";

  const birth = new Date(`${String(dateOfBirth).slice(0, 10)}T00:00:00`);
  const today = new Date();

  if (Number.isNaN(birth.getTime())) return "";

  let age = today.getFullYear() - birth.getFullYear();
  const monthDifference = today.getMonth() - birth.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birth.getDate())
  ) {
    age--;
  }

  return age < 0 ? "" : age;
}

function calculateAgeInMonths(dateOfBirth) {
  if (!dateOfBirth) return "";

  const birth = new Date(`${String(dateOfBirth).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(birth.getTime())) return "";

  const today = new Date();

  let months =
    (today.getFullYear() - birth.getFullYear()) * 12 +
    today.getMonth() -
    birth.getMonth();

  if (today.getDate() < birth.getDate()) {
    months--;
  }

  return months >= 0 ? months : "";
}

function toBanglaNumber(value) {
  if (value === "" || value === null || value === undefined) return "—";

  return String(value).replace(
    /[0-9]/g,
    (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)]
  );
}

function formatAge(dateOfBirth) {
  const months = calculateAgeInMonths(dateOfBirth);

  if (months === "") return "—";

  if (months < 24) {
    return `${toBanglaNumber(months)} মাস`;
  }

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (remainingMonths === 0) {
    return `${toBanglaNumber(years)} বছর`;
  }

  return `${toBanglaNumber(years)} বছর ${toBanglaNumber(
    remainingMonths
  )} মাস`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getErrorMessage(data, fallback) {
  return data?.message || data?.error || fallback;
}

function getArray(data, keys) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
}

function getPersonId(person) {
  return person?.id || person?._id || "";
}

function isBanglaText(value) {
  if (!String(value || "").trim()) return true;

  return /^[\u0980-\u09FF০-৯\s.,\-()/।]+$/.test(
    String(value).trim()
  );
}

function Field({
  label,
  children,
  required = false,
  error = "",
  className = "",
}) {
  return (
    <div className={className}>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {children}

      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function SectionTitle({ icon: Icon, children }) {
  return (
    <div className="mb-5 flex items-center gap-3 rounded-xl border border-teal-100 bg-gradient-to-r from-teal-50 to-white px-3 py-3">
      <div className="rounded-lg bg-teal-100 p-2 text-teal-700">
        <Icon size={19} />
      </div>

      <h3 className="font-bold text-slate-800">{children}</h3>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  const styles = {
    teal: "border-teal-200 bg-gradient-to-br from-teal-50 to-white text-teal-700",
    amber: "border-amber-200 bg-gradient-to-br from-amber-50 to-white text-amber-700",
    indigo: "border-indigo-200 bg-gradient-to-br from-indigo-50 to-white text-indigo-700",
    pink: "border-pink-200 bg-gradient-to-br from-pink-50 to-white text-pink-700",
  };

  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${styles[color]}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-600">{title}</p>

        <div className="rounded-xl bg-white p-2 shadow-sm">
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold text-slate-800 sm:text-3xl">
        {toBanglaNumber(value)}
      </p>
    </div>
  );
}

export default function PopulationClient() {
  const [block, setBlock] = useState("");
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [showPersonForm, setShowPersonForm] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [personForm, setPersonForm] = useState(EMPTY_PERSON);

  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("সব");
  const [ageFilter, setAgeFilter] = useState("সব");

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const loadData = useCallback(async () => {
    if (!block) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/population?block=${encodeURIComponent(block)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "ব্যক্তির তথ্য লোড করা যায়নি।")
        );
      }

      setPeople(getArray(data, ["people", "persons", "data", "results"]));
    } catch (error) {
      showMessage(error.message || "তথ্য লোড করতে সমস্যা হয়েছে।", "error");
    } finally {
      setLoading(false);
    }
  }, [block]);

  useEffect(() => {
    const savedBlock = sessionStorage.getItem(
      "easyepi_population_selected_block"
    );

    if (savedBlock && BLOCKS.includes(savedBlock)) {
      setBlock(savedBlock);
    }
  }, []);

  useEffect(() => {
    if (!block) return;

    sessionStorage.setItem("easyepi_population_selected_block", block);

    window.dispatchEvent(new Event("easyepi:population-block-change"));

    loadData();
  }, [block, loadData]);

  const selectBlock = (value) => {
    setBlock(value);

    sessionStorage.setItem("easyepi_population_selected_block", value);

    window.dispatchEvent(new Event("easyepi:population-block-change"));
  };

  const updatePersonField = (field, value) => {
    setPersonForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));
  };

  const touchField = (field) => {
    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));
  };

  const getFieldError = (field) => {
    const value = String(personForm[field] ?? "").trim();

    if (field === "personSerial") {
      if (!value) return "ব্যক্তির ক্রমিক নম্বর লিখুন।";
      if (!isBanglaText(value)) {
        return "বাংলা অঙ্ক বা বাংলা অক্ষরে লিখুন।";
      }
    }

    if (field === "householdNumber") {
      if (!value) return "পরিবার নম্বর লিখুন।";
      if (!isBanglaText(value)) {
        return "বাংলা অঙ্ক বা বাংলা অক্ষরে লিখুন।";
      }
    }

    if (field === "personName") {
      if (!value) return "ব্যক্তির নাম লিখুন।";
      if (!isBanglaText(value)) {
        return "নাম বাংলায় লিখুন।";
      }
    }

    if (field === "dateOfBirth") {
      if (!value) return "জন্মতারিখ নির্বাচন করুন.";

      if (value > todayString()) {
        return "জন্মতারিখ ভবিষ্যতের হতে পারে না।";
      }
    }

    if (field === "guardianName" && value && !isBanglaText(value)) {
      return "অভিভাবকের নাম বাংলায় লিখুন।";
    }

    if (
      field === "relationshipToHead" &&
      value &&
      !isBanglaText(value)
    ) {
      return "সম্পর্ক বাংলায় লিখুন।";
    }

    if (field === "profession" && value && !isBanglaText(value)) {
      return "পেশার নাম বাংলায় লিখুন।";
    }

    if (field === "village") {
      if (!value) return "গ্রামের নাম লিখুন।";
      if (!isBanglaText(value)) {
        return "গ্রামের নাম বাংলায় লিখুন।";
      }
    }

    if (field === "mobile" && value && !/^[0-9]{11}$/.test(value)) {
      return "মোবাইল নম্বর ১১ সংখ্যার ইংরেজি অঙ্কে লিখুন।";
    }

    if (field === "remarks" && value && !isBanglaText(value)) {
      return "মন্তব্য বাংলায় লিখুন।";
    }

    return "";
  };

  const fieldError = (field) => {
    if (!submitted && !touched[field]) return "";
    return getFieldError(field);
  };

  const fieldClass = (field) => {
    return fieldError(field) ? errorInputClass : inputClass;
  };

  const validateForm = () => {
    const fields = [
      "personSerial",
      "householdNumber",
      "personName",
      "dateOfBirth",
      "guardianName",
      "relationshipToHead",
      "profession",
      "village",
      "mobile",
      "remarks",
    ];

    const errors = {};

    fields.forEach((field) => {
      const error = getFieldError(field);
      if (error) errors[field] = error;
    });

    return errors;
  };

  const resetPersonForm = () => {
    setPersonForm(EMPTY_PERSON);
    setEditingId("");
    setShowPersonForm(false);
    setTouched({});
    setSubmitted(false);
  };

  const openNewPersonForm = () => {
    setPersonForm(EMPTY_PERSON);
    setEditingId("");
    setTouched({});
    setSubmitted(false);
    setShowPersonForm(true);
    setMessage("");
  };

  const openEditPersonForm = (person) => {
    setPersonForm({
      personSerial: person.personSerial || "",

      householdNumber:
        person.householdNumber ||
        person.householdId?.householdNumber ||
        "",

      personName: person.personName || "",
      gender: person.gender || "পুরুষ",

      dateOfBirth: person.dateOfBirth
        ? String(person.dateOfBirth).slice(0, 10)
        : "",

      guardianName: person.guardianName || "",
      relationshipToHead: person.relationshipToHead || "",
      profession: person.profession || "",
      village: person.village || "",
      mobile: person.mobile || "",
      remarks: person.remarks || "",
    });

    setEditingId(getPersonId(person));
    setTouched({});
    setSubmitted(false);
    setShowPersonForm(true);
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const savePerson = async (event) => {
    event.preventDefault();

    setSubmitted(true);

    const errors = validateForm();

    if (Object.keys(errors).length > 0) {
      setTouched((previous) => ({
        ...previous,
        ...Object.keys(errors).reduce((result, field) => {
          result[field] = true;
          return result;
        }, {}),
      }));

      showMessage("লাল চিহ্নিত ঘরগুলো সঠিকভাবে পূরণ করুন।", "error");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const payload = {
        ...personForm,
        personSerial: personForm.personSerial.trim(),
        householdNumber: personForm.householdNumber.trim(),
        personName: personForm.personName.trim(),
        guardianName: personForm.guardianName.trim(),
        relationshipToHead: personForm.relationshipToHead.trim(),
        profession: personForm.profession.trim(),
        village: personForm.village.trim(),
        mobile: personForm.mobile.trim(),
        remarks: personForm.remarks.trim(),
        blockCode: block,
      };

      delete payload.householdId;

      const response = await fetch(
        editingId ? `/api/population/${editingId}` : "/api/population",
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "ব্যক্তির তথ্য সংরক্ষণ করা যায়নি।")
        );
      }

      const wasEditing = Boolean(editingId);

      resetPersonForm();

      showMessage(
        wasEditing
          ? "ব্যক্তির তথ্য সফলভাবে আপডেট হয়েছে।"
          : "নতুন ব্যক্তির নিবন্ধন সম্পন্ন হয়েছে।"
      );

      await loadData();
    } catch (error) {
      showMessage(error.message || "সংরক্ষণ করতে সমস্যা হয়েছে।", "error");
    } finally {
      setSaving(false);
    }
  };

  const deletePerson = async (person) => {
    const personId = getPersonId(person);

    if (!personId) {
      showMessage("ব্যক্তির আইডি পাওয়া যায়নি।", "error");
      return;
    }

    const confirmed = window.confirm(
      `আপনি কি "${person.personName}"-এর তথ্য মুছে ফেলতে চান?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`/api/population/${personId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, "তথ্য মুছে ফেলা যায়নি।"));
      }

      showMessage("ব্যক্তির তথ্য মুছে ফেলা হয়েছে।");

      await loadData();
    } catch (error) {
      showMessage(error.message || "মুছতে সমস্যা হয়েছে।", "error");
    }
  };

  // পরিবার নম্বর অনুযায়ী সাজানো এবং একই পরিবারের মধ্যে
  // ব্যক্তির ক্রমিক নম্বর অনুযায়ী সাজানো।
  const filteredPeople = useMemo(() => {
    const query = search.trim().toLowerCase();

    const collator = new Intl.Collator("bn", {
      numeric: true,
      sensitivity: "base",
    });

    return people
      .filter((person) => {
        const age = calculateAge(person.dateOfBirth);
        const ageInMonths = calculateAgeInMonths(person.dateOfBirth);

        const matchesSearch =
          !query ||
          [
            person.personName,
            person.personSerial,
            person.householdNumber,
            person.householdId?.householdNumber,
            person.guardianName,
            person.village,
            person.mobile,
          ].some((value) =>
            String(value || "").toLowerCase().includes(query)
          );

        const matchesGender =
          genderFilter === "সব" || person.gender === genderFilter;

        let matchesAge = true;

        if (ageFilter === "শিশু (০-১৫ মাস)") {
          matchesAge = ageInMonths !== "" && ageInMonths <= 15;
        } else if (ageFilter === "প্রাপ্তবয়স্ক (১৮+)") {
          matchesAge = age !== "" && age >= 18;
        } else if (ageFilter === "০-৫") {
          matchesAge = age !== "" && age <= 5;
        } else if (ageFilter === "৬-১৭") {
          matchesAge = age !== "" && age >= 6 && age <= 17;
        } else if (ageFilter === "১৮-৪৯") {
          matchesAge = age !== "" && age >= 18 && age <= 49;
        } else if (ageFilter === "৫০-৫৯") {
          matchesAge = age !== "" && age >= 50 && age <= 59;
        } else if (ageFilter === "৬০+") {
          matchesAge = age !== "" && age >= 60;
        }

        return matchesSearch && matchesGender && matchesAge;
      })
      .sort((a, b) => {
        const familyA =
          a.householdNumber || a.householdId?.householdNumber || "";
        const familyB =
          b.householdNumber || b.householdId?.householdNumber || "";

        const familyCompare = collator.compare(
          String(familyA),
          String(familyB)
        );

        if (familyCompare !== 0) return familyCompare;

        return collator.compare(
          String(a.personSerial || ""),
          String(b.personSerial || "")
        );
      });
  }, [people, search, genderFilter, ageFilter]);

  const totalMale = people.filter(
    (person) => person.gender === "পুরুষ"
  ).length;

  const totalFemale = people.filter(
    (person) => person.gender === "মহিলা"
  ).length;

  const totalChildren = people.filter((person) => {
    const ageInMonths = calculateAgeInMonths(person.dateOfBirth);
    return ageInMonths !== "" && ageInMonths <= 15;
  }).length;

  const printList = () => window.print();

  if (!block) {
    return (
      <div className="mx-2 min-h-[70vh] rounded-2xl border border-teal-100 bg-gradient-to-br from-white via-teal-50/40 to-cyan-50/50 p-4 shadow-sm sm:mx-0 sm:p-7">
        <div className="mx-auto max-w-4xl">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-lg shadow-teal-200">
              <UsersRound size={36} />
            </div>

            <h1 className="text-2xl font-extrabold text-slate-800 sm:text-3xl">
              জনসংখ্যা তথ্যভান্ডার
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              পরিবার ও ব্যক্তিভিত্তিক সমন্বিত নিবন্ধন ব্যবস্থা
            </p>

            <p className="mt-1 text-sm font-medium text-teal-700">
              কাজ শুরু করার জন্য আপনার ব্লক নির্বাচন করুন
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {BLOCKS.map((item, index) => (
              <button
                key={item}
                onClick={() => selectBlock(item)}
                className="group rounded-2xl border border-teal-100 bg-white px-4 py-6 text-lg font-extrabold text-slate-700 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-teal-500 hover:bg-teal-600 hover:text-white hover:shadow-lg"
              >
                <span className="mb-2 block text-xs font-medium text-teal-600 group-hover:text-teal-100">
                  ব্লক {toBanglaNumber(index + 1)}
                </span>
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-3 py-4 sm:px-5 md:px-6 lg:px-8 xl:px-10">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }

          #population-print-area,
          #population-print-area * {
            visibility: visible;
          }

          #population-print-area {
            position: absolute;
            inset: 0;
            width: 100%;
          }

          .no-print {
            display: none !important;
          }

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th,
          td {
            border: 1px solid #777 !important;
            padding: 5px !important;
            font-size: 11px !important;
          }
        }
      `}</style>

      {/* Page Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 via-white to-cyan-50 p-4 shadow-sm sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-sm">
              <UsersRound size={23} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-slate-800 sm:text-2xl">
                জনসংখ্যা তথ্যভান্ডার
              </h1>

              <span className="mt-1 inline-flex rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-bold text-teal-700 shadow-sm">
                ব্লক {block}
              </span>
            </div>
          </div>

          <p className="mt-3 text-sm text-slate-500">
            ব্যক্তিভিত্তিক নিবন্ধন, পরিবার নম্বর অনুসন্ধান ও জনসংখ্যার হিসাব
          </p>
        </div>

        <button
          onClick={() => {
            setBlock("");
            sessionStorage.removeItem("easyepi_population_selected_block");

            window.dispatchEvent(
              new Event("easyepi:population-block-change")
            );
          }}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
        >
          <ArrowLeft size={17} />
          ব্লক পরিবর্তন
        </button>
      </div>

      {/* Message */}
      {message && (
        <div
          className={`no-print flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
            messageType === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          <span className="text-base">{messageType === "error" ? "⚠" : "✓"}</span>
          <span>{message}</span>
        </div>
      )}

      {/* Statistics */}
      <div className="no-print grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard
          title="মোট ব্যক্তি"
          value={people.length}
          icon={Users}
          color="teal"
        />

        <StatCard
          title="শিশু (০-১৫ মাস)"
          value={totalChildren}
          icon={Baby}
          color="amber"
        />

        <StatCard
          title="পুরুষ"
          value={totalMale}
          icon={UserRound}
          color="indigo"
        />

        <StatCard
          title="মহিলা"
          value={totalFemale}
          icon={UserRound}
          color="pink"
        />
      </div>

      {/* Search and List Controls */}
      {!showPersonForm && (
        <div className="no-print overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
                  <ClipboardList size={20} />
                </div>

                <h2 className="text-base font-bold text-slate-800 sm:text-lg">
                  ব্যক্তির নিবন্ধন ও তালিকা
                </h2>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                একই পরিবারের সদস্যদের জন্য একই পরিবার নম্বর ব্যবহার করুন।
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={loadData}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-60"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                রিফ্রেশ
              </button>

              <button
                onClick={openNewPersonForm}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-teal-800 hover:to-emerald-700 hover:shadow-md"
              >
                <UserPlus size={17} />
                নতুন ব্যক্তি
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3.5 top-3.5 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="নাম, পরিবার নম্বর, গ্রাম বা মোবাইল খুঁজুন"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100"
              />
            </div>

            <select
              value={genderFilter}
              onChange={(event) => setGenderFilter(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100"
            >
              <option value="সব">সকল লিঙ্গ</option>
              <option value="পুরুষ">পুরুষ</option>
              <option value="মহিলা">মহিলা</option>
            </select>

            <select
              value={ageFilter}
              onChange={(event) => setAgeFilter(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100"
            >
              <option value="সব">সকল বয়স</option>
              <option value="শিশু (০-১৫ মাস)">শিশু (০-১৫ মাস)</option>

              <option value="০-৫">০-৫ বছর</option>
              <option value="১০-১১">১০-১১ বছর</option>
              <option value="১৫-৪৯">১৫-৪৯ বছর</option>
              <option value="৫০-৫৯">৫০-৫৯ বছর</option>
              <option value="৬০+">৬০ বছর বা বেশি</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="rounded-lg bg-teal-50 p-1.5 text-teal-700">
                <Filter size={14} />
              </span>
              প্রদর্শিত ব্যক্তি:
              <span className="font-bold text-teal-700">
                {toBanglaNumber(filteredPeople.length)} জন
              </span>
            </p>

            <button
              onClick={() => {
                setSearch("");
                setGenderFilter("সব");
                setAgeFilter("সব");
              }}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-50"
            >
              ফিল্টার মুছুন
            </button>
          </div>
        </div>
      )}

      {/* Registration Form */}
      {showPersonForm && (
        <form
          onSubmit={savePerson}
          noValidate
          className="no-print overflow-hidden rounded-2xl border border-teal-100 bg-white p-4 shadow-md sm:p-6"
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-teal-100 p-2.5 text-teal-700">
                <UserPlus size={22} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-800 sm:text-xl">
                  {editingId ? "ব্যক্তির তথ্য সম্পাদনা" : "নতুন ব্যক্তির নিবন্ধন"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  প্রয়োজনীয় তথ্যগুলো পূরণ করে সংরক্ষণ করুন
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetPersonForm}
              title="ফর্ম বন্ধ করুন"
              className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <X size={20} />
            </button>
          </div>

          <SectionTitle icon={UserRound}>ব্যক্তিগত তথ্য</SectionTitle>

          <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field
              label="ব্যক্তির ক্রমিক নম্বর"
              required
              error={fieldError("personSerial")}
            >
              <input
                type="text"
                value={personForm.personSerial}
                onChange={(event) =>
                  updatePersonField("personSerial", event.target.value)
                }
                onBlur={() => touchField("personSerial")}
                placeholder="ব্যক্তির ক্রমিক নম্বর লিখুন"
                className={fieldClass("personSerial")}
              />
            </Field>

            <Field
              label="পরিবার নম্বর"
              required
              error={fieldError("householdNumber")}
            >
              <input
                type="text"
                value={personForm.householdNumber}
                onChange={(event) =>
                  updatePersonField("householdNumber", event.target.value)
                }
                onBlur={() => touchField("householdNumber")}
                placeholder="একই পরিবারের সবার একই নম্বর দিন"
                className={fieldClass("householdNumber")}
              />
            </Field>

            <Field
              label="ব্যক্তির নাম"
              required
              error={fieldError("personName")}
            >
              <input
                type="text"
                value={personForm.personName}
                onChange={(event) =>
                  updatePersonField("personName", event.target.value)
                }
                onBlur={() => touchField("personName")}
                placeholder="ব্যক্তির পূর্ণ নাম লিখুন"
                className={fieldClass("personName")}
              />
            </Field>

            <Field label="লিঙ্গ" required>
              <select
                value={personForm.gender}
                onChange={(event) =>
                  updatePersonField("gender", event.target.value)
                }
                className={inputClass}
              >
                <option value="পুরুষ">পুরুষ</option>
                <option value="মহিলা">মহিলা</option>
              </select>
            </Field>

            <Field
              label="জন্মতারিখ"
              required
              error={fieldError("dateOfBirth")}
            >
              <input
                type="date"
                value={personForm.dateOfBirth}
                max={todayString()}
                onChange={(event) =>
                  updatePersonField("dateOfBirth", event.target.value)
                }
                onBlur={() => touchField("dateOfBirth")}
                className={fieldClass("dateOfBirth")}
              />
            </Field>

            <Field
              label="পিতা/মাতা/অভিভাবকের নাম"
              error={fieldError("guardianName")}
            >
              <input
                type="text"
                value={personForm.guardianName}
                onChange={(event) =>
                  updatePersonField("guardianName", event.target.value)
                }
                onBlur={() => touchField("guardianName")}
                placeholder="অভিভাবকের নাম লিখুন"
                className={fieldClass("guardianName")}
              />
            </Field>

            <Field
              label="পরিবার প্রধানের সাথে সম্পর্ক"
              error={fieldError("relationshipToHead")}
            >
              <input
                type="text"
                value={personForm.relationshipToHead}
                onChange={(event) =>
                  updatePersonField("relationshipToHead", event.target.value)
                }
                onBlur={() => touchField("relationshipToHead")}
                placeholder="যেমন: নিজ, স্ত্রী, ছেলে, মেয়ে"
                className={fieldClass("relationshipToHead")}
              />
            </Field>

            <Field
              label="পেশা"
              error={fieldError("profession")}
            >
              <input
                type="text"
                value={personForm.profession}
                onChange={(event) =>
                  updatePersonField("profession", event.target.value)
                }
                onBlur={() => touchField("profession")}
                placeholder="পেশার নাম লিখুন"
                className={fieldClass("profession")}
              />
            </Field>

            <Field
              label="গ্রাম"
              required
              error={fieldError("village")}
            >
              <input
                type="text"
                value={personForm.village}
                onChange={(event) =>
                  updatePersonField("village", event.target.value)
                }
                onBlur={() => touchField("village")}
                placeholder="গ্রামের নাম লিখুন"
                className={fieldClass("village")}
              />
            </Field>

            <Field
              label="মোবাইল নম্বর"
              error={fieldError("mobile")}
            >
              <input
                type="tel"
                inputMode="numeric"
                value={personForm.mobile}
                onChange={(event) =>
                  updatePersonField("mobile", event.target.value)
                }
                onBlur={() => touchField("mobile")}
                placeholder="১১ সংখ্যার ইংরেজি নম্বর"
                maxLength={11}
                className={fieldClass("mobile")}
              />
            </Field>

            <Field
              label="মন্তব্য"
              error={fieldError("remarks")}
              className="sm:col-span-2 lg:col-span-3"
            >
              <textarea
                value={personForm.remarks}
                onChange={(event) =>
                  updatePersonField("remarks", event.target.value)
                }
                onBlur={() => touchField("remarks")}
                placeholder="প্রয়োজনীয় মন্তব্য লিখুন (ঐচ্ছিক)"
                rows={3}
                className={fieldClass("remarks")}
              />
            </Field>
          </div>

          <div className="mt-7 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={resetPersonForm}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <X size={16} />
              বাতিল
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-teal-800 hover:to-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={17} />
              {saving ? "সংরক্ষণ হচ্ছে..." : "তথ্য সংরক্ষণ"}
            </button>
          </div>
        </form>
      )}

      {/* Person List */}
      <div
        id="population-print-area"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-teal-100 bg-gradient-to-r from-teal-50 to-white p-4 sm:p-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-teal-100 p-2 text-teal-700">
                <ClipboardList size={19} />
              </div>

              <h2 className="font-bold text-slate-800 sm:text-lg">
                {showPersonForm ? "নিবন্ধিত ব্যক্তিদের তালিকা" : "ব্যক্তির তালিকা"}
              </h2>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <MapPin size={13} />
                ব্লক: {block}
              </span>

              <span className="flex items-center gap-1">
                <Users size={13} />
                মোট: {toBanglaNumber(filteredPeople.length)} জন
              </span>
            </div>
          </div>

          <button
            onClick={printList}
            className="no-print flex items-center gap-2 rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-semibold text-teal-700 shadow-sm transition hover:bg-teal-50"
          >
            <Printer size={16} />
            প্রিন্ট
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-gradient-to-r from-teal-800 to-emerald-700 text-xs font-semibold text-white">
              <tr>
                <th className="whitespace-nowrap px-4 py-4">ক্রমিক</th>
                <th className="whitespace-nowrap px-4 py-4">পরিবার নম্বর</th>
                <th className="whitespace-nowrap px-4 py-4">ব্যক্তির ক্রমিক</th>
                <th className="whitespace-nowrap px-4 py-4">নাম</th>
                <th className="whitespace-nowrap px-4 py-4">লিঙ্গ</th>
                <th className="whitespace-nowrap px-4 py-4">জন্মতারিখ</th>
                <th className="whitespace-nowrap px-4 py-4">বয়স</th>
                <th className="whitespace-nowrap px-4 py-4">অভিভাবক</th>
                <th className="whitespace-nowrap px-4 py-4">গ্রাম</th>
                <th className="whitespace-nowrap px-4 py-4">মোবাইল</th>
                <th className="no-print whitespace-nowrap px-4 py-4">কার্যক্রম</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="11"
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    <RefreshCw
                      size={22}
                      className="mx-auto mb-3 animate-spin text-teal-600"
                    />
                    তথ্য লোড হচ্ছে...
                  </td>
                </tr>
              ) : filteredPeople.length === 0 ? (
                <tr>
                  <td
                    colSpan="11"
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    <UsersRound
                      size={30}
                      className="mx-auto mb-3 text-slate-300"
                    />
                    <p className="font-semibold text-slate-600">
                      কোনো ব্যক্তির তথ্য পাওয়া যায়নি।
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      সার্চ বা ফিল্টার পরিবর্তন করে দেখুন।
                    </p>
                  </td>
                </tr>
              ) : (
                filteredPeople.map((person, index) => (
                  <tr
                    key={getPersonId(person) || index}
                    className="transition-colors odd:bg-white even:bg-slate-50/70 hover:bg-teal-50"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-500">
                      {toBanglaNumber(index + 1)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="rounded-lg bg-teal-50 px-2.5 py-1 font-bold text-teal-700">
                        {person.householdNumber ||
                          person.householdId?.householdNumber ||
                          "—"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {person.personSerial || "—"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-800">
                      {person.personName}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          person.gender === "পুরুষ"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-pink-50 text-pink-700"
                        }`}
                      >
                        {person.gender}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {formatDate(person.dateOfBirth)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-700">
                      {formatAge(person.dateOfBirth)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {person.guardianName || "—"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {person.village}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {person.mobile || "—"}
                    </td>

                    <td className="no-print whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openEditPersonForm(person)}
                          title="সম্পাদনা"
                          className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-600 transition hover:border-blue-300 hover:bg-blue-100"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => deletePerson(person)}
                          title="মুছে ফেলুন"
                          className="rounded-lg border border-red-100 bg-red-50 p-2 text-red-600 transition hover:border-red-300 hover:bg-red-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-4 py-3">
          <p className="text-xs text-slate-500">
            সর্বমোট প্রদর্শিত:{" "}
            <span className="font-bold text-teal-700">
              {toBanglaNumber(filteredPeople.length)}
            </span>{" "}
            জন
          </p>
        </div>
      </div>
    </div>
  );
}
