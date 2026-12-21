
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
  ClipboardList,
  RefreshCw,
  Save,
  X,
  FileSpreadsheet,
} from "lucide-react";

const BLOCKS = ["ক-১", "ক-২", "খ-১", "খ-২", "গ-১", "গ-২", "ঘ-১", "ঘ-২"];

const VACCINES = [
  { key: "hpv", label: "HPV" },
  { key: "td1", label: "Td-1" },
  { key: "td2", label: "Td-2" },
  { key: "td3", label: "Td-3" },
  { key: "td4", label: "Td-4" },
  { key: "td5", label: "Td-5" },
];

const emptyForm = {
  registerSerial: "",
  registrationDate: "",
  coupleNumber: "",
  womanName: "",
  eTikaId: "",
  dateOfBirth: "",
  age: "",
  guardianName: "",
  village: "",
  mobile: "",
  pregnancyStatus: false,
  vaccinations: {
    hpv: "",
    td1: "",
    td2: "",
    td3: "",
    td4: "",
    td5: "",
  },
  adverseReaction: "",
  screening: {
    cervicalCancerDate: "",
    breastCancerDate: "",
  },
  remarks: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100";

const errorInputClass =
  "w-full rounded-xl border border-red-400 bg-red-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100";

function todayString() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

function toBanglaNumber(value) {
  return String(value ?? "").replace(/[0-9]/g, (digit) =>
    "০১২৩৪৫৬৭৮৯"[Number(digit)]
  );
}

function toEnglishNumber(value) {
  return String(value ?? "").replace(/[০-৯]/g, (digit) =>
    String("০১২৩৪৫৬৭৮৯".indexOf(digit))
  );
}

// বাংলা/ইংরেজি যেকোনো সংখ্যা থেকে শুধু ডিজিট নেওয়া।
function getEnglishDigits(value) {
  return toEnglishNumber(value).replace(/[^0-9]/g, "");
}

// তারিখের ইনপুট DD/MM/YYYY ফরম্যাটে সাজানো।
function formatManualDate(value) {
  const digits = getEnglishDigits(value).slice(0, 8);

  let result = digits;

  if (digits.length > 2) {
    result = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  if (digits.length > 4) {
    result = `${digits.slice(0, 2)}/${digits.slice(
      2,
      4
    )}/${digits.slice(4)}`;
  }

  return toBanglaNumber(result);
}

// DD/MM/YYYY তারিখ যাচাই করে YYYY-MM-DD তৈরি।
function parseManualDate(value) {
  const digits = getEnglishDigits(value);

  if (digits.length !== 8) return "";

  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));

  if (year < 1000 || year > 9999) return "";
  if (month < 1 || month > 12) return "";
  if (day < 1 || day > 31) return "";

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "";
  }

  return `${year}-${String(month).padStart(2, "0")}-${String(
    day
  ).padStart(2, "0")}`;
}

// ডেটাবেজের YYYY-MM-DD তারিখকে ইনপুটের DD/MM/YYYY-এ দেখানো।
function isoToManualDate(value) {
  if (!value) return "";

  const text = String(value).slice(0, 10);
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) return "";

  return toBanglaNumber(`${match[3]}/${match[2]}/${match[1]}`);
}

// তারিখ লেখার জন্য পুনর্ব্যবহারযোগ্য ইনপুট।
// deferIncomplete=true হলে সম্পূর্ণ তারিখ না হওয়া পর্যন্ত API-তে কিছু পাঠায় না।
function ManualDateInput({
  value = "",
  onChange,
  onBlur,
  className = "",
  title = "",
  placeholder = "দিন/মাস/বছর",
  deferIncomplete = false,
}) {
  const [text, setText] = useState(isoToManualDate(value));

  useEffect(() => {
    setText(isoToManualDate(value));
  }, [value]);

  function handleChange(event) {
    const formatted = formatManualDate(event.target.value);

    setText(formatted);

    const digits = getEnglishDigits(formatted);

    if (digits.length === 8) {
      const parsed = parseManualDate(formatted);

      if (parsed) {
        onChange?.(parsed);
      } else if (!deferIncomplete) {
        onChange?.("");
      }

      return;
    }

    if (!deferIncomplete) {
      onChange?.("");
    } else if (digits.length === 0) {
      onChange?.("");
    }
  }

  return (
    <input
      type="text"
      value={text}
      onChange={handleChange}
      onBlur={onBlur}
      className={className}
      title={title || "তারিখ লিখুন: দিন/মাস/বছর"}
      placeholder={placeholder}
      inputMode="numeric"
      autoComplete="off"
    />
  );
}

function formatDate(value) {
  if (!value) return "";

  const parts = String(value).slice(0, 10).split("-");

  if (parts.length !== 3) return value;

  return `${toBanglaNumber(parts[2])}/${toBanglaNumber(
    parts[1]
  )}/${toBanglaNumber(parts[0])}`;
}

function calculateAge(dob, referenceDate = todayString()) {
  if (!dob) return null;

  const birth = new Date(`${dob}T00:00:00`);
  const reference = new Date(`${referenceDate}T00:00:00`);

  if (
    Number.isNaN(birth.getTime()) ||
    Number.isNaN(reference.getTime()) ||
    birth > reference
  ) {
    return null;
  }

  let age = reference.getFullYear() - birth.getFullYear();

  const monthDifference = reference.getMonth() - birth.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && reference.getDate() < birth.getDate())
  ) {
    age--;
  }

  return age >= 0 ? age : null;
}

function getPersonAge(person, referenceDate = todayString()) {
  if (person.dateOfBirth) {
    return calculateAge(person.dateOfBirth, referenceDate);
  }

  const ageText = toEnglishNumber(person.age);
  const age = Number.parseInt(ageText, 10);

  return Number.isFinite(age) ? age : null;
}

// আগের ডোজের তারিখের সঙ্গে নির্দিষ্ট মাস যোগ করে।
function addMonths(dateString, months) {
  if (!dateString) return null;

  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) return null;

  const originalDay = date.getDate();

  date.setDate(1);
  date.setMonth(date.getMonth() + months);

  const lastDay = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  ).getDate();

  date.setDate(Math.min(originalDay, lastDay));

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// টিকার তারিখ দেওয়ার আগে বয়স, ডোজের ক্রম ও নির্ধারিত বিরতি যাচাই।
function getVaccineScheduleError(person, vaccinations) {
  const today = todayString();

  // HPV: ১০–১৪ বছর বয়সে এক ডোজ।
  if (vaccinations.hpv) {
    if (vaccinations.hpv > today) {
      return {
        key: "hpv",
        message: "HPV টিকার তারিখ ভবিষ্যতের হতে পারে না।",
      };
    }

    const hpvAge = getPersonAge(person, vaccinations.hpv);

    if (hpvAge === null || hpvAge < 10 || hpvAge > 14) {
      return {
        key: "hpv",
        message: "HPV টিকার তারিখে বয়স ১০–১৪ বছরের মধ্যে হতে হবে।",
      };
    }
  }

  const tdSchedule = [
    { key: "td1", previous: null, months: 0 },
    { key: "td2", previous: "td1", months: 1 },
    { key: "td3", previous: "td2", months: 6 },
    { key: "td4", previous: "td3", months: 12 },
    { key: "td5", previous: "td4", months: 12 },
  ];

  for (const dose of tdSchedule) {
    const doseDate = vaccinations[dose.key];

    if (!doseDate) continue;

    if (doseDate > today) {
      return {
        key: dose.key,
        message: `${dose.key.toUpperCase()} টিকার তারিখ ভবিষ্যতের হতে পারে না।`,
      };
    }

    const doseAge = getPersonAge(person, doseDate);

    if (doseAge === null || doseAge < 15 || doseAge > 49) {
      return {
        key: dose.key,
        message: "Td টিকার তারিখে বয়স ১৫–৪৯ বছরের মধ্যে হতে হবে।",
      };
    }

    if (dose.previous) {
      const previousDate = vaccinations[dose.previous];

      if (!previousDate) {
        return {
          key: dose.key,
          message: `${dose.key.toUpperCase()} দেওয়ার আগে ${
            dose.previous.toUpperCase()
          }-এর তারিখ দিতে হবে।`,
        };
      }

      const eligibleDate = addMonths(previousDate, dose.months);

      if (doseDate < eligibleDate) {
        return {
          key: dose.key,
          message: `${dose.key.toUpperCase()}-এর তারিখ ${
            dose.previous.toUpperCase()
          } দেওয়ার পর অন্তত ${dose.months} মাস হতে হবে।`,
        };
      }
    }
  }

  return null;
}

// নির্বাচিত সেশনের তারিখ অনুযায়ী কোন টিকা পাওয়ার যোগ্য তা নির্ধারণ।
function getEligibleVaccines(person, referenceDate) {
  const age = getPersonAge(person, referenceDate);
  const vaccinations = person.vaccinations || {};
  const eligible = [];

  if (
    age !== null &&
    age >= 10 &&
    age <= 14 &&
    !vaccinations.hpv
  ) {
    eligible.push(VACCINES.find((vaccine) => vaccine.key === "hpv"));
  }

  if (age === null || age < 15 || age > 49) {
    return eligible.filter(Boolean);
  }

  const tdSchedule = [
    { key: "td1", previous: null, months: 0 },
    { key: "td2", previous: "td1", months: 1 },
    { key: "td3", previous: "td2", months: 6 },
    { key: "td4", previous: "td3", months: 12 },
    { key: "td5", previous: "td4", months: 12 },
  ];

  for (const dose of tdSchedule) {
    if (vaccinations[dose.key]) continue;

    if (!dose.previous) {
      eligible.push(
        VACCINES.find((vaccine) => vaccine.key === dose.key)
      );
      break;
    }

    const previousDate = vaccinations[dose.previous];

    if (!previousDate) break;

    const eligibleDate = addMonths(previousDate, dose.months);

    if (eligibleDate && eligibleDate <= referenceDate) {
      eligible.push(
        VACCINES.find((vaccine) => vaccine.key === dose.key)
      );
    }

    break;
  }

  return eligible.filter(Boolean);
}

function isBanglaText(value) {
  if (!String(value || "").trim()) return true;

  return /^[\u0980-\u09FF০-৯\s.,\-()/।]+$/.test(value.trim());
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
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {children}

      {error && (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600">
          <span className="mt-0.5">●</span>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <h3 className="mb-4 border-b border-slate-200 pb-2 text-base font-bold text-slate-800">
      {children}
    </h3>
  );
}

export default function WomenClient() {
  const [block, setBlock] = useState("");
  const [women, setWomen] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [showForm, setShowForm] = useState(false);
  const [showTally, setShowTally] = useState(false);
  const [sessionDate, setSessionDate] = useState(todayString());

  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const loadWomen = useCallback(async (selectedBlock) => {
    if (!selectedBlock) return;

    setLoading(true);

    try {
      const response = await fetch(
        `/api/women?block=${encodeURIComponent(selectedBlock)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "তথ্য লোড করা যায়নি।");
      }

      setWomen(data.women || []);
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedBlock = sessionStorage.getItem(
      "easyepi_women_selected_block"
    );

    if (BLOCKS.includes(savedBlock)) {
      setBlock(savedBlock);
    }

    const handleBlockChange = (event) => {
      const nextBlock = event.detail?.block;

      if (BLOCKS.includes(nextBlock)) {
        setBlock(nextBlock);
      }
    };

    window.addEventListener(
      "easyepi:women-block-change",
      handleBlockChange
    );

    return () => {
      window.removeEventListener(
        "easyepi:women-block-change",
        handleBlockChange
      );
    };
  }, []);

  useEffect(() => {
    if (!block) return;

    sessionStorage.setItem("easyepi_women_selected_block", block);
    loadWomen(block);
  }, [block, loadWomen]);

  function selectBlock(selectedBlock) {
    setBlock(selectedBlock);

    sessionStorage.setItem(
      "easyepi_women_selected_block",
      selectedBlock
    );

    window.dispatchEvent(
      new CustomEvent("easyepi:women-block-change", {
        detail: { block: selectedBlock },
      })
    );
  }

  function touchField(field) {
    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));
  }

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setTouched((previous) => ({
      ...previous,
      [field]: true,
      ...(field === "dateOfBirth" || field === "age"
        ? {
            dateOfBirth: true,
            age: true,
          }
        : {}),
    }));
  }

  function updateVaccine(key, value) {
    setForm((previous) => ({
      ...previous,
      vaccinations: {
        ...previous.vaccinations,
        [key]: value,
      },
    }));

    touchField(`vaccinations.${key}`);
  }

  function updateScreening(key, value) {
    setForm((previous) => ({
      ...previous,
      screening: {
        ...previous.screening,
        [key]: value,
      },
    }));

    touchField(`screening.${key}`);
  }

  function getFieldError(field) {
    const value = form[field];
    const today = todayString();

    if (field === "registerSerial") {
      if (!String(value || "").trim()) {
        return "রেজিস্ট্রেশন নম্বর লিখুন।";
      }

      if (!isBanglaText(value)) {
        return "বাংলা সংখ্যা/অক্ষরে রেজিস্ট্রেশন নম্বর লিখুন।";
      }
    }

    if (field === "registrationDate") {
      if (!value) return "রেজিস্ট্রেশনের তারিখ লিখুন।";

      if (value > today) {
        return "ভবিষ্যতের তারিখ দেওয়া যাবে না।";
      }
    }

    if (field === "womanName") {
      if (!String(value || "").trim()) {
        return "কিশোরী/নারীর নাম লিখুন।";
      }

      if (!isBanglaText(value)) {
        return "নাম বাংলায় লিখুন।";
      }
    }

    if (field === "dateOfBirth") {
      if (!value && !String(form.age || "").trim()) {
        return "জন্মতারিখ অথবা বয়স—যেকোনো একটি দিন।";
      }

      if (value && value > today) {
        return "জন্মতারিখ ভবিষ্যতের হতে পারে না।";
      }
    }

    if (field === "age") {
      if (!String(value || "").trim() && !form.dateOfBirth) {
        return "জন্মতারিখ অথবা বয়স—যেকোনো একটি দিন।";
      }

      if (String(value || "").trim()) {
        const ageValue = toEnglishNumber(String(value).trim());

        if (!/^[0-9]{1,3}$/.test(ageValue)) {
          return "বয়স শুধু সংখ্যা দিয়ে লিখুন। যেমন: ১০ বা ২৫।";
        }

        if (Number(ageValue) > 120) {
          return "বয়স ১২০ বছরের বেশি হতে পারে না।";
        }
      }
    }

    if (field === "guardianName") {
      if (!String(value || "").trim()) {
        return "মা/পিতা/স্বামী/অভিভাবকের নাম লিখুন।";
      }

      if (!isBanglaText(value)) {
        return "অভিভাবকের নাম বাংলায় লিখুন।";
      }
    }

    if (field === "village") {
      if (!String(value || "").trim()) {
        return "গ্রাম/পাড়া/মহল্লার নাম লিখুন।";
      }

      if (!isBanglaText(value)) {
        return "গ্রাম/পাড়া/মহল্লার নাম বাংলায় লিখুন।";
      }
    }

    if (field === "mobile") {
      const mobile = getEnglishDigits(value);

      if (!mobile) {
        return "মোবাইল নম্বর লিখুন।";
      }

      if (!/^[0-9]{11}$/.test(mobile)) {
        return "বাংলা সংখ্যায় ১১ ডিজিটের মোবাইল নম্বর লিখুন।";
      }
    }

    if (field.startsWith("vaccinations.")) {
      const key = field.split(".")[1];
      const scheduleError = getVaccineScheduleError(
        {
          dateOfBirth: form.dateOfBirth,
          age: form.age,
        },
        form.vaccinations
      );

      if (scheduleError?.key === key) {
        return scheduleError.message;
      }

      const vaccineDate = form.vaccinations[key];

      if (vaccineDate && vaccineDate > today) {
        return "টিকা প্রদানের তারিখ ভবিষ্যতের হতে পারে না।";
      }
    }

    if (field.startsWith("screening.")) {
      const key = field.split(".")[1];
      const screeningDate = form.screening[key];

      if (screeningDate && screeningDate > today) {
        return "স্ক্রিনিংয়ের তারিখ ভবিষ্যতের হতে পারে না।";
      }
    }

    if (field === "remarks" && value && !isBanglaText(value)) {
      return "বিশেষ মন্তব্য বাংলায় লিখুন।";
    }

    return "";
  }

  function fieldError(field) {
    if (!submitted && !touched[field]) return "";
    return getFieldError(field);
  }

  function fieldClass(field) {
    return fieldError(field) ? errorInputClass : inputClass;
  }

  function validateForm() {
    const fields = [
      "registerSerial",
      "registrationDate",
      "womanName",
      "dateOfBirth",
      "age",
      "guardianName",
      "village",
      "mobile",
    ];

    const errors = fields
      .map((field) => ({
        field,
        error: getFieldError(field),
      }))
      .filter((item) => item.error);

    const vaccineErrors = VACCINES.map((vaccine) => ({
      field: `vaccinations.${vaccine.key}`,
      error: getFieldError(`vaccinations.${vaccine.key}`),
    })).filter((item) => item.error);

    const screeningErrors = [
      "cervicalCancerDate",
      "breastCancerDate",
    ]
      .map((key) => ({
        field: `screening.${key}`,
        error: getFieldError(`screening.${key}`),
      }))
      .filter((item) => item.error);

    const remarkError = getFieldError("remarks");

    return [
      ...errors,
      ...vaccineErrors,
      ...screeningErrors,
      ...(remarkError
        ? [{ field: "remarks", error: remarkError }]
        : []),
    ];
  }

  function openNewForm() {
    setForm({
      ...emptyForm,
      registrationDate: todayString(),
    });

    setEditingId("");
    setTouched({});
    setSubmitted(false);
    setShowForm(true);
    setShowTally(false);
    setMessage("");
  }

  function openEditForm(person) {
    setForm({
      ...emptyForm,
      ...person,
      mobile: toBanglaNumber(
        getEnglishDigits(person.mobile || "")
      ),
      age: person.age ? toBanglaNumber(person.age) : "",
      pregnancyStatus: person.pregnancyStatus === true,
      vaccinations: {
        ...emptyForm.vaccinations,
        ...(person.vaccinations || {}),
      },
      screening: {
        ...emptyForm.screening,
        ...(person.screening || {}),
      },
    });

    setEditingId(person.id);
    setTouched({});
    setSubmitted(false);
    setShowForm(true);
    setShowTally(false);
    setMessage("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingId("");
    setForm(emptyForm);
    setTouched({});
    setSubmitted(false);
  }

  async function saveWoman(event) {
    event.preventDefault();
    setSubmitted(true);

    const errors = validateForm();

    if (errors.length > 0) {
      setTouched((previous) => ({
        ...previous,
        ...Object.fromEntries(
          errors.map((item) => [item.field, true])
        ),
      }));

      showMessage(
        "লাল চিহ্ন দেওয়া ঘরগুলোর তথ্য ঠিক করে আবার সংরক্ষণ করুন।",
        "error"
      );

      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const payload = {
        ...form,
        mobile: getEnglishDigits(form.mobile),
        age: form.age ? toEnglishNumber(form.age) : "",
        blockCode: block,
      };

      const url = editingId
        ? `/api/women/${editingId}`
        : "/api/women";

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "তথ্য সংরক্ষণ করা যায়নি।");
      }

      await loadWomen(block);
      closeForm();

      showMessage(
        editingId
          ? "তথ্য সফলভাবে আপডেট হয়েছে।"
          : "নতুন নিবন্ধন সফলভাবে সংরক্ষণ হয়েছে।"
      );
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteWoman(person) {
    const confirmed = window.confirm(
      `${person.womanName}-এর নিবন্ধন মুছে ফেলতে চান?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`/api/women/${person.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "মুছে ফেলা যায়নি।");
      }

      await loadWomen(block);
      showMessage("নিবন্ধন সফলভাবে মুছে ফেলা হয়েছে।");
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  // টিকার তারিখ সংরক্ষণ: তালিকা রিফ্রেশ না করে শুধু সংশ্লিষ্ট রেকর্ড আপডেট।
  async function saveVaccineDate(person, key, value) {
    const updatedVaccinations = {
      ...(person.vaccinations || {}),
      [key]: value,
    };

    const scheduleError = getVaccineScheduleError(
      person,
      updatedVaccinations
    );

    if (scheduleError) {
      showMessage(scheduleError.message, "error");
      return;
    }

    if (value && value > todayString()) {
      showMessage(
        "ভবিষ্যতের টিকা প্রদানের তারিখ দেওয়া যাবে না।",
        "error"
      );
      return;
    }

    try {
      const response = await fetch(`/api/women/${person.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vaccinations: {
            [key]: value,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "টিকার তারিখ সংরক্ষণ হয়নি।");
      }

      const updatedWoman = data.woman || {
        ...person,
        vaccinations: updatedVaccinations,
      };

      setWomen((previous) =>
        previous.map((item) =>
          item.id === person.id ? updatedWoman : item
        )
      );

      showMessage("টিকার তারিখ সংরক্ষণ হয়েছে।");
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  const filteredWomen = useMemo(() => {
    const term = search.trim().toLowerCase();
    const englishTerm = toEnglishNumber(term);

    if (!term) return women;

    return women.filter((person) =>
      [
        person.registerSerial,
        person.womanName,
        person.guardianName,
        person.village,
        person.mobile,
        person.eTikaId,
      ].some((value) => {
        const text = String(value || "").toLowerCase();

        return (
          text.includes(term) ||
          toEnglishNumber(text).includes(englishTerm)
        );
      })
    );
  }, [women, search]);

  const tallyPeople = useMemo(() => {
    return women
      .map((person) => {
        const age = getPersonAge(person, sessionDate);
        const eligibleVaccines = getEligibleVaccines(
          person,
          sessionDate
        );

        return {
          ...person,
          sessionAge: age,
          eligibleVaccines,
        };
      })
      .filter((person) => person.eligibleVaccines.length > 0);
  }, [women, sessionDate]);

  const tally = useMemo(() => {
    const result = {
      hpv: 0,
      pregnant: [0, 0, 0, 0, 0],
      general: [0, 0, 0, 0, 0],
      cervical: 0,
      breast: 0,
      adverse: 0,
    };

    for (const person of tallyPeople) {
      for (const vaccine of person.eligibleVaccines) {
        if (vaccine.key === "hpv") {
          result.hpv++;
        } else {
          const index = Number(vaccine.key.replace("td", "")) - 1;

          if (person.pregnancyStatus === true) {
            result.pregnant[index]++;
          } else {
            result.general[index]++;
          }
        }
      }
    }

    for (const person of women) {
      if (person.screening?.cervicalCancerDate === sessionDate) {
        result.cervical++;
      }

      if (person.screening?.breastCancerDate === sessionDate) {
        result.breast++;
      }

      const receivedVaccineOnSessionDate = VACCINES.some(
        (vaccine) =>
          person.vaccinations?.[vaccine.key] === sessionDate
      );

      if (
        receivedVaccineOnSessionDate &&
        person.adverseReaction?.trim()
      ) {
        result.adverse++;
      }
    }

    return result;
  }, [women, tallyPeople, sessionDate]);

  const totalPregnant = tally.pregnant.reduce(
    (sum, value) => sum + value,
    0
  );

  const totalGeneral = tally.general.reduce(
    (sum, value) => sum + value,
    0
  );

  const totalVaccinated = tally.hpv + totalPregnant + totalGeneral;

  function printTally() {
    window.print();
  }

  if (!block) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 rounded-2xl bg-gradient-to-r from-teal-700 to-cyan-700 p-6 text-white shadow-lg">
            <div className="flex items-center gap-3">
              <Users size={34} />
              <div>
                <h1 className="text-2xl font-bold">
                  মহিলা ও কিশোরী নিবন্ধন
                </h1>
                <p className="mt-1 text-sm text-teal-50">
                  EPI Management System
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="mb-2 text-xl font-bold text-slate-800">
              ব্লক নির্বাচন করুন
            </h2>

            <p className="mb-6 text-sm text-slate-500">
              যে ব্লকের মহিলা/কিশোরীদের তথ্য ব্যবস্থাপনা করবেন, সেটি নির্বাচন করুন।
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {BLOCKS.map((item) => (
                <button
                  key={item}
                  onClick={() => selectBlock(item)}
                  className="rounded-xl border-2 border-teal-100 bg-teal-50 px-4 py-5 text-lg font-bold text-teal-800 transition hover:border-teal-500 hover:bg-teal-100"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-5">
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-5 rounded-2xl bg-gradient-to-r from-teal-700 to-cyan-700 p-5 text-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Users size={32} />
              <div>
                <h1 className="text-xl font-bold sm:text-2xl">
                  মহিলা ও কিশোরী নিবন্ধন
                </h1>
                <p className="text-sm text-teal-50">
                  নির্বাচিত ব্লক: {block}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setBlock("");
                sessionStorage.removeItem(
                  "easyepi_women_selected_block"
                );
                setShowForm(false);
                setShowTally(false);
              }}
              className="flex items-center gap-2 rounded-lg bg-white/15 px-3 py-2 text-sm hover:bg-white/25"
            >
              <ArrowLeft size={17} />
              ব্লক পরিবর্তন
            </button>
          </div>
        </div>

        {message && (
          <div
            className={`mb-4 flex items-start justify-between gap-3 rounded-xl border p-3 text-sm ${
              messageType === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-green-200 bg-green-50 text-green-700"
            }`}
          >
            <span>{message}</span>

            <button onClick={() => setMessage("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {!showForm && !showTally && (
          <>
            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Users size={18} />
                  মোট নিবন্ধিত
                </div>

                <p className="mt-2 text-3xl font-bold text-teal-700">
                  {toBanglaNumber(women.length)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <UserPlus size={18} />
                  গর্ভবতী নারী
                </div>

                <p className="mt-2 text-3xl font-bold text-rose-600">
                  {toBanglaNumber(
                    women.filter((person) => person.pregnancyStatus).length
                  )}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <ClipboardList size={18} />
                  বর্তমান ব্লক
                </div>

                <p className="mt-2 text-3xl font-bold text-slate-700">
                  {block}
                </p>
              </div>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              <button
                onClick={openNewForm}
                className="flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
              >
                <UserPlus size={18} />
                নতুন নিবন্ধন
              </button>

              <button
                onClick={() => {
                  setShowTally(true);
                  setMessage("");
                }}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                <FileSpreadsheet size={18} />
                মহিলা ট্যালি
              </button>

              <button
                onClick={() => loadWomen(block)}
                className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw size={17} />
                রিফ্রেশ
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
                <h2 className="font-bold text-slate-800">
                  নিবন্ধিত মহিলা/কিশোরীর তালিকা
                </h2>

                <div className="relative w-full sm:max-w-xs">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="নাম, রেজি, মোবাইল দিয়ে খুঁজুন"
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>

              {loading ? (
                <div className="p-10 text-center text-slate-500">
                  তথ্য লোড হচ্ছে...
                </div>
              ) : filteredWomen.length === 0 ? (
                <div className="p-10 text-center text-slate-500">
                  কোনো নিবন্ধনের তথ্য পাওয়া যায়নি।
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1250px] text-sm">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="p-3 text-left">ক্রমিক</th>
                        <th className="p-3 text-left">রেজি নম্বর</th>
                        <th className="p-3 text-left">নাম</th>
                        <th className="p-3 text-left">জন্মতারিখ/বয়স</th>
                        <th className="p-3 text-left">অভিভাবক</th>
                        <th className="p-3 text-left">গ্রাম</th>
                        <th className="p-3 text-left">মোবাইল</th>
                        <th className="p-3 text-left">গর্ভবতী</th>

                        {VACCINES.map((vaccine) => (
                          <th key={vaccine.key} className="p-3 text-left">
                            {vaccine.label}
                          </th>
                        ))}

                        <th className="p-3 text-center">কাজ</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {filteredWomen.map((person, index) => (
                        <tr key={person.id} className="hover:bg-slate-50">
                          <td className="p-3">
                            {toBanglaNumber(index + 1)}
                          </td>

                          <td className="p-3 font-semibold">
                            {person.registerSerial}
                          </td>

                          <td className="p-3 font-semibold text-slate-800">
                            {person.womanName}

                            {person.eTikaId && (
                              <p className="text-xs font-normal text-slate-400">
                                ID: {person.eTikaId}
                              </p>
                            )}
                          </td>

                          <td className="p-3">
                            {person.dateOfBirth
                              ? formatDate(person.dateOfBirth)
                              : person.age}
                          </td>

                          <td className="p-3">{person.guardianName}</td>
                          <td className="p-3">{person.village}</td>
                          <td className="p-3">
                            {toBanglaNumber(person.mobile || "")}
                          </td>

                          <td className="p-3">
                            <span
                              className={`rounded-full px-2 py-1 text-xs font-semibold ${
                                person.pregnancyStatus
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {person.pregnancyStatus ? "হ্যাঁ" : "না"}
                            </span>
                          </td>

                          {VACCINES.map((vaccine) => (
                            <td key={vaccine.key} className="p-2">
                              <ManualDateInput
                                value={
                                  person.vaccinations?.[vaccine.key] || ""
                                }
                                onChange={(date) =>
                                  saveVaccineDate(
                                    person,
                                    vaccine.key,
                                    date
                                  )
                                }
                                deferIncomplete
                                className="w-36 rounded-lg border border-slate-200 p-1.5 text-xs"
                                title={`${vaccine.label} প্রদানের তারিখ`}
                              />
                            </td>
                          ))}

                          <td className="p-3">
                            <div className="flex justify-center gap-2">
                              <button
                                onClick={() => openEditForm(person)}
                                title="সম্পাদনা"
                                className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                onClick={() => deleteWoman(person)}
                                title="মুছে ফেলুন"
                                className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-slate-100 p-3 text-xs text-slate-500">
                মোট {toBanglaNumber(filteredWomen.length)} জন দেখানো হচ্ছে।
              </div>
            </div>
          </>
        )}

        {showForm && (
          <form
            onSubmit={saveWoman}
            noValidate
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-800">
                {editingId
                  ? "মহিলা/কিশোরীর তথ্য সম্পাদনা"
                  : "নতুন মহিলা/কিশোরী নিবন্ধন"}
              </h2>

              <button
                type="button"
                onClick={closeForm}
                className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                <X size={17} />
                বন্ধ করুন
              </button>
            </div>

            <div className="mb-6">
              <SectionTitle>১. নিবন্ধনের তথ্য</SectionTitle>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field
                  label="রেজিস্ট্রেশন নম্বর"
                  required
                  error={fieldError("registerSerial")}
                >
                  <input
                    value={form.registerSerial}
                    onChange={(event) =>
                      updateField("registerSerial", event.target.value)
                    }
                    onBlur={() => touchField("registerSerial")}
                    className={fieldClass("registerSerial")}
                    placeholder="রেজি নম্বর লিখুন (যেমন: ০০১)"
                  />
                </Field>

                <Field
                  label="রেজিস্ট্রেশনের তারিখ"
                  required
                  error={fieldError("registrationDate")}
                >
                  <ManualDateInput
                    value={form.registrationDate}
                    onChange={(value) =>
                      updateField("registrationDate", value)
                    }
                    onBlur={() => touchField("registrationDate")}
                    className={fieldClass("registrationDate")}
                  />
                </Field>

                <Field label="দম্পতি নম্বর">
                  <input
                    value={form.coupleNumber}
                    onChange={(event) =>
                      updateField("coupleNumber", event.target.value)
                    }
                    className={inputClass}
                    placeholder="বিবাহিত নারীর দম্পতি নম্বর"
                  />
                </Field>

                <Field
                  label="কিশোরী/নারীর নাম"
                  required
                  error={fieldError("womanName")}
                >
                  <input
                    value={form.womanName}
                    onChange={(event) =>
                      updateField("womanName", event.target.value)
                    }
                    onBlur={() => touchField("womanName")}
                    className={fieldClass("womanName")}
                    placeholder="পূর্ণ নাম বাংলায় লিখুন"
                  />
                </Field>

                <Field label="ই-টিকাকার আইডি">
                  <input
                    value={form.eTikaId}
                    onChange={(event) =>
                      updateField("eTikaId", event.target.value)
                    }
                    className={inputClass}
                    placeholder="ই-টিকাকার আইডি (যদি থাকে)"
                  />
                </Field>

                <Field
                  label="জন্মতারিখ"
                  error={fieldError("dateOfBirth")}
                >
                  <ManualDateInput
                    value={form.dateOfBirth}
                    onChange={(value) =>
                      updateField("dateOfBirth", value)
                    }
                    onBlur={() => touchField("dateOfBirth")}
                    className={fieldClass("dateOfBirth")}
                  />
                </Field>

                <Field label="বয়স" error={fieldError("age")}>
                  <input
                    value={form.age}
                    onChange={(event) =>
                      updateField(
                        "age",
                        toBanglaNumber(
                          getEnglishDigits(event.target.value).slice(0, 3)
                        )
                      )
                    }
                    onBlur={() => touchField("age")}
                    className={fieldClass("age")}
                    placeholder="বয়স লিখুন (যেমন: ১০ বা ২৫)"
                    inputMode="numeric"
                  />
                </Field>

                <Field
                  label="মা/পিতা/স্বামী/অভিভাবকের নাম"
                  required
                  error={fieldError("guardianName")}
                >
                  <input
                    value={form.guardianName}
                    onChange={(event) =>
                      updateField("guardianName", event.target.value)
                    }
                    onBlur={() => touchField("guardianName")}
                    className={fieldClass("guardianName")}
                    placeholder="মা/পিতা/স্বামী/অভিভাবকের নাম"
                  />
                </Field>

                <Field
                  label="গ্রাম/পাড়া/মহল্লা"
                  required
                  error={fieldError("village")}
                >
                  <input
                    value={form.village}
                    onChange={(event) =>
                      updateField("village", event.target.value)
                    }
                    onBlur={() => touchField("village")}
                    className={fieldClass("village")}
                    placeholder="গ্রাম/পাড়া/মহল্লার নাম লিখুন"
                  />
                </Field>

                <Field
                  label="মোবাইল নম্বর"
                  required
                  error={fieldError("mobile")}
                >
                  <input
                    value={form.mobile}
                    onChange={(event) =>
                      updateField(
                        "mobile",
                        toBanglaNumber(
                          getEnglishDigits(event.target.value).slice(0, 11)
                        )
                      )
                    }
                    onBlur={() => touchField("mobile")}
                    className={fieldClass("mobile")}
                    placeholder="১১ ডিজিটের মোবাইল নম্বর"
                    maxLength={11}
                    inputMode="numeric"
                  />
                </Field>

                <Field label="বর্তমানে গর্ভবতী?">
                  <select
                    value={form.pregnancyStatus ? "yes" : "no"}
                    onChange={(event) =>
                      updateField(
                        "pregnancyStatus",
                        event.target.value === "yes"
                      )
                    }
                    className={inputClass}
                  >
                    <option value="no">না</option>
                    <option value="yes">হ্যাঁ</option>
                  </select>
                </Field>
              </div>
            </div>

            <div className="mb-6">
              <SectionTitle>২. টিকা প্রদানের তারিখ</SectionTitle>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {VACCINES.map((vaccine) => {
                  const field = `vaccinations.${vaccine.key}`;

                  return (
                    <Field
                      key={vaccine.key}
                      label={`${vaccine.label} প্রদানের তারিখ`}
                      error={fieldError(field)}
                    >
                      <ManualDateInput
                        value={form.vaccinations[vaccine.key]}
                        onChange={(value) =>
                          updateVaccine(vaccine.key, value)
                        }
                        onBlur={() => touchField(field)}
                        className={fieldClass(field)}
                        title={`${vaccine.label} প্রদানের তারিখ`}
                      />
                    </Field>
                  );
                })}
              </div>
            </div>

            <div className="mb-6">
              <SectionTitle>৩. ক্যান্সার স্ক্রিনিংয়ের তথ্য</SectionTitle>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="জরায়ু-মুখ ক্যান্সার স্ক্রিনিংয়ের তারিখ"
                  error={fieldError("screening.cervicalCancerDate")}
                >
                  <ManualDateInput
                    value={form.screening.cervicalCancerDate}
                    onChange={(value) =>
                      updateScreening("cervicalCancerDate", value)
                    }
                    onBlur={() =>
                      touchField("screening.cervicalCancerDate")
                    }
                    className={fieldClass("screening.cervicalCancerDate")}
                  />
                </Field>

                <Field
                  label="স্তন ক্যান্সার স্ক্রিনিংয়ের তারিখ"
                  error={fieldError("screening.breastCancerDate")}
                >
                  <ManualDateInput
                    value={form.screening.breastCancerDate}
                    onChange={(value) =>
                      updateScreening("breastCancerDate", value)
                    }
                    onBlur={() =>
                      touchField("screening.breastCancerDate")
                    }
                    className={fieldClass("screening.breastCancerDate")}
                  />
                </Field>
              </div>
            </div>

            <div className="mb-6">
              <SectionTitle>৪. প্রতিক্রিয়া ও মন্তব্য</SectionTitle>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="টিকা পরবর্তী প্রতিক্রিয়া">
                  <textarea
                    rows={3}
                    value={form.adverseReaction}
                    onChange={(event) =>
                      updateField("adverseReaction", event.target.value)
                    }
                    className={inputClass}
                    placeholder="প্রতিক্রিয়া দেখা দিলে বিবরণ লিখুন"
                  />
                </Field>

                <Field
                  label="বিশেষ মন্তব্য"
                  error={fieldError("remarks")}
                >
                  <textarea
                    rows={3}
                    value={form.remarks}
                    onChange={(event) =>
                      updateField("remarks", event.target.value)
                    }
                    onBlur={() => touchField("remarks")}
                    className={fieldClass("remarks")}
                    placeholder="প্রয়োজনীয় বিশেষ তথ্য লিখুন"
                  />
                </Field>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-5">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                <Save size={18} />

                {saving
                  ? "সংরক্ষণ হচ্ছে..."
                  : editingId
                    ? "তথ্য আপডেট করুন"
                    : "নিবন্ধন সংরক্ষণ করুন"}
              </button>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
              >
                বাতিল
              </button>
            </div>
          </form>
        )}

        {showTally && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  মহিলা ও কিশোরী দৈনিক ট্যালি
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  ব্লক: {block}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={printTally}
                  className="flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  <Printer size={17} />
                  প্রিন্ট
                </button>

                <button
                  onClick={() => setShowTally(false)}
                  className="flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft size={17} />
                  ফিরে যান
                </button>
              </div>
            </div>

            <div className="mb-5 flex flex-wrap items-end gap-3">
              <Field label="টিকাদান/সেবা প্রদানের তারিখ">
                <ManualDateInput
                  value={sessionDate}
                  onChange={setSessionDate}
                  className={inputClass}
                />
              </Field>

              <div className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800">
                নির্বাচিত তারিখ:{" "}
                <strong>{formatDate(sessionDate)}</strong>
              </div>
            </div>

            <div id="women-tally-print" className="tally-print-area">
              <div className="mb-5 text-center">
                <h2 className="text-lg font-bold">
                  মহিলা ও কিশোরী টিকাদান ও সেবা প্রদান প্রতিবেদন
                </h2>

                <p className="mt-1 text-sm">
                  ব্লক: {block} | তারিখ: {formatDate(sessionDate)}
                </p>
              </div>

              <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-teal-50 p-3 text-center">
                  <p className="text-xs text-teal-700">HPV পাওয়ার যোগ্য</p>
                  <p className="text-2xl font-bold text-teal-800">
                    {toBanglaNumber(tally.hpv)}
                  </p>
                </div>

                <div className="rounded-xl bg-rose-50 p-3 text-center">
                  <p className="text-xs text-rose-700">গর্ভবতী নারী Td</p>
                  <p className="text-2xl font-bold text-rose-700">
                    {toBanglaNumber(totalPregnant)}
                  </p>
                </div>

                <div className="rounded-xl bg-indigo-50 p-3 text-center">
                  <p className="text-xs text-indigo-700">সাধারণ নারী Td</p>
                  <p className="text-2xl font-bold text-indigo-700">
                    {toBanglaNumber(totalGeneral)}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-100 p-3 text-center">
                  <p className="text-xs text-slate-600">
                    মোট টিকা পাওয়ার যোগ্য ডোজ
                  </p>
                  <p className="text-2xl font-bold text-slate-800">
                    {toBanglaNumber(totalVaccinated)}
                  </p>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="mb-3 font-bold text-slate-800">
                  টিকা পাওয়ার যোগ্য মহিলা/কিশোরীর তালিকা
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1050px] border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-300 p-2">
                          ক্রমিক
                        </th>
                        <th className="border border-slate-300 p-2">
                          রেজি
                        </th>
                        <th className="border border-slate-300 p-2">
                          রেজির তারিখ
                        </th>
                        <th className="border border-slate-300 p-2">
                          নাম
                        </th>
                        <th className="border border-slate-300 p-2">
                          পিতা/মাতার নাম
                        </th>
                        <th className="border border-slate-300 p-2">
                          জন্ম তারিখ/বয়স
                        </th>
                        <th className="border border-slate-300 p-2">
                          মোবাইল
                        </th>
                        <th className="border border-slate-300 p-2">
                          কি কি টিকা পাবে
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {tallyPeople.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="border border-slate-300 p-5 text-center text-slate-500"
                          >
                            এই তারিখে টিকা পাওয়ার যোগ্য কাউকে পাওয়া যায়নি।
                          </td>
                        </tr>
                      ) : (
                        tallyPeople.map((person, index) => (
                          <tr key={person.id}>
                            <td className="border border-slate-300 p-2 text-center">
                              {toBanglaNumber(index + 1)}
                            </td>

                            <td className="border border-slate-300 p-2 text-center">
                              {person.registerSerial}
                            </td>

                            <td className="border border-slate-300 p-2 text-center">
                              {formatDate(person.registrationDate)}
                            </td>

                            <td className="border border-slate-300 p-2">
                              {person.womanName}
                            </td>

                            <td className="border border-slate-300 p-2">
                              {person.guardianName}
                            </td>

                            <td className="border border-slate-300 p-2 text-center">
                              {person.dateOfBirth
                                ? `${formatDate(person.dateOfBirth)}${
                                    person.sessionAge !== null
                                      ? ` (${toBanglaNumber(
                                          person.sessionAge
                                        )} বছর)`
                                      : ""
                                  }`
                                : person.sessionAge !== null
                                  ? `${toBanglaNumber(person.sessionAge)} বছর`
                                  : ""}
                            </td>

                            <td className="border border-slate-300 p-2 text-center">
                              {toBanglaNumber(person.mobile || "")}
                            </td>

                            <td className="border border-slate-300 p-2 text-center font-semibold text-teal-800">
                              {person.eligibleVaccines
                                .map((vaccine) => vaccine.label)
                                .join(", ")}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  মোট {toBanglaNumber(tallyPeople.length)} জন।
                  নির্বাচিত সেশনের তারিখ অনুযায়ী টিকা পাওয়ার যোগ্য ব্যক্তিদের দেখানো হয়েছে।
                </p>
              </div>

              <div className="mb-6 overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-center text-sm">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 p-2">
                        টিকার ধরন
                      </th>

                      {VACCINES.map((vaccine) => (
                        <th
                          key={vaccine.key}
                          className="border border-slate-300 p-2"
                        >
                          {vaccine.label}
                        </th>
                      ))}

                      <th className="border border-slate-300 p-2">
                        মোট
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    <tr>
                      <td className="border border-slate-300 p-2 font-semibold">
                        ১০–১৪ বছর বয়সী কিশোরী
                      </td>

                      <td className="border border-slate-300 p-2">
                        {toBanglaNumber(tally.hpv)}
                      </td>

                      {Array.from({ length: 5 }).map((_, index) => (
                        <td
                          key={index}
                          className="border border-slate-300 p-2"
                        >
                          —
                        </td>
                      ))}

                      <td className="border border-slate-300 p-2 font-bold">
                        {toBanglaNumber(tally.hpv)}
                      </td>
                    </tr>

                    <tr>
                      <td className="border border-slate-300 p-2 font-semibold">
                        গর্ভবতী নারী (১৫–৪৯)
                      </td>

                      <td className="border border-slate-300 p-2">—</td>

                      {tally.pregnant.map((value, index) => (
                        <td
                          key={index}
                          className="border border-slate-300 p-2"
                        >
                          {toBanglaNumber(value)}
                        </td>
                      ))}

                      <td className="border border-slate-300 p-2 font-bold">
                        {toBanglaNumber(totalPregnant)}
                      </td>
                    </tr>

                    <tr>
                      <td className="border border-slate-300 p-2 font-semibold">
                        সাধারণ নারী (১৫–৪৯)
                      </td>

                      <td className="border border-slate-300 p-2">—</td>

                      {tally.general.map((value, index) => (
                        <td
                          key={index}
                          className="border border-slate-300 p-2"
                        >
                          {toBanglaNumber(value)}
                        </td>
                      ))}

                      <td className="border border-slate-300 p-2 font-bold">
                        {toBanglaNumber(totalGeneral)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-sm text-slate-600">
                    জরায়ু-মুখ ক্যান্সার স্ক্রিনিং
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {toBanglaNumber(tally.cervical)}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-sm text-slate-600">
                    স্তন ক্যান্সার স্ক্রিনিং
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {toBanglaNumber(tally.breast)}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="text-sm text-slate-600">
                    প্রতিক্রিয়া উল্লেখ করা হয়েছে
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {toBanglaNumber(tally.adverse)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-8 text-center text-sm">
                <div>
                  <div className="mx-auto mb-2 w-44 border-t border-slate-500" />
                  স্বাস্থ্য সহকারীর স্বাক্ষর
                </div>

                <div>
                  <div className="mx-auto mb-2 w-44 border-t border-slate-500" />
                  সুপারভাইজারের স্বাক্ষর
                </div>
              </div>
            </div>
          </div>
        )}

        <style jsx global>{`
          @media print {
            @page {
              size: A4 landscape;
              margin: 12mm;
            }

            body {
              background: white !important;
            }

            body * {
              visibility: hidden;
            }

            #women-tally-print,
            #women-tally-print * {
              visibility: visible;
            }

            #women-tally-print {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              color: black !important;
              background: white !important;
              font-size: 11px;
            }

            #women-tally-print table {
              width: 100%;
            }

            #women-tally-print th,
            #women-tally-print td {
              border: 1px solid black !important;
              color: black !important;
            }

            .tally-print-area .bg-teal-50,
            .tally-print-area .bg-rose-50,
            .tally-print-area .bg-indigo-50,
            .tally-print-area .bg-slate-100 {
              background: white !important;
            }
          }
        `}</style>
      </div>
    </div>
  );
}
