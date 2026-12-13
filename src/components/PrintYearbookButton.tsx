"use client";

import React from "react";
import { Printer } from "lucide-react";

export default function PrintYearbookButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-sm shadow inline-flex items-center gap-2 transition"
    >
      <Printer className="w-4 h-4" />
      Print / Save as PDF
    </button>
  );
}
