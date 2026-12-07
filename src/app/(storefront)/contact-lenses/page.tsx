"use client";

import { useState } from "react";
import { Eye } from "lucide-react";

export default function ContactLensesPage() {
  const [bc, setBc] = useState("8.6");
  const [dia, setDia] = useState("14.2");
  const [odSph, setOdSph] = useState("-1.50");
  const [osSph, setOsSph] = useState("-1.50");
  const [odBoxes, setOdBoxes] = useState(1);
  const [osBoxes, setOsBoxes] = useState(1);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  function handlePreviewConfig() {
    setSavedMsg(
      `Konfigurasi Softlens siap: BC ${bc} / DIA ${dia} | OD ${odSph} (${odBoxes} box) | OS ${osSph} (${osBoxes} box)`
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-2">
        <Eye className="h-6 w-6 text-slate-900" />
        <h1 className="text-2xl font-semibold text-slate-900">Konfigurasi Lensa Kontak</h1>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Pilih parameter Base Curve (BC), Diameter (DIA), dan ukuran mata kanan/kiri.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <label className="text-xs font-medium text-slate-700">
          Base Curve (BC)
          <select value={bc} onChange={(e) => setBc(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="8.5">8.5 mm</option>
            <option value="8.6">8.6 mm</option>
            <option value="8.8">8.8 mm</option>
          </select>
        </label>
        <label className="text-xs font-medium text-slate-700">
          Diameter (DIA)
          <select value={dia} onChange={(e) => setDia(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="14.0">14.0 mm</option>
            <option value="14.2">14.2 mm</option>
            <option value="14.5">14.5 mm</option>
          </select>
        </label>
        <label className="text-xs font-medium text-slate-700">
          OD (Kanan) SPH
          <input value={odSph} onChange={(e) => setOdSph(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-medium text-slate-700">
          OD Jumlah Box
          <input type="number" min={1} max={10} value={odBoxes} onChange={(e) => setOdBoxes(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-medium text-slate-700">
          OS (Kiri) SPH
          <input value={osSph} onChange={(e) => setOsSph(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-medium text-slate-700">
          OS Jumlah Box
          <input type="number" min={1} max={10} value={osBoxes} onChange={(e) => setOsBoxes(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
      </div>

      {savedMsg && (
        <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-800">{savedMsg}</p>
      )}

      <button
        type="button"
        onClick={handlePreviewConfig}
        className="mt-6 w-full rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
      >
        Simpan Konfigurasi Lensa Kontak
      </button>
    </div>
  );
}
