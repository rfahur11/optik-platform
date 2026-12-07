"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";

export default function AdminLoginPage() {
  const router = useRouter();
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      if (!res.ok) {
        setErrorMsg(
          isEn
            ? "Invalid staff username/email or password."
            : "Username/email atau kata sandi staff tidak valid."
        );
        return;
      }
      router.push("/admin/orders");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-[#E5DDD0] bg-white p-6"
      >
        <div className="flex items-center gap-2 text-[#133C2D]">
          <ShieldCheck className="h-5 w-5 text-[#14532D]" />
          <h1 className="text-lg font-semibold">
            {isEn ? "Staff & Optometrist Sign In" : "Masuk Portal Staff & Optometris"}
          </h1>
        </div>
        <p className="text-xs text-[#5C635E]">
          {isEn
            ? "Use your assigned staff username or email."
            : "Gunakan username atau email staff yang terdaftar."}
        </p>

        <label className="block text-xs font-medium text-[#1C2420]">
          {isEn ? "Username or Email" : "Username atau Email"}
          <input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            placeholder="optom.sari"
            className="mt-1 w-full rounded-lg border border-[#D6CDC0] px-3 py-2 text-sm"
          />
        </label>

        <label className="block text-xs font-medium text-[#1C2420]">
          {isEn ? "Password" : "Kata Sandi"}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-[#D6CDC0] px-3 py-2 text-sm"
          />
        </label>

        {errorMsg && (
          <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-800">{errorMsg}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#14532D] py-2.5 text-sm font-semibold text-[#FAF8F5] hover:bg-[#133C2D] disabled:opacity-60"
        >
          {loading
            ? isEn
              ? "Signing in..."
              : "Memproses..."
            : isEn
              ? "Sign In"
              : "Masuk"}
        </button>
      </form>
    </div>
  );
}
