"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";

export default function HeaderSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/dashboard/patients?search=${encodeURIComponent(query.trim())}`);
    } else {
      router.push("/dashboard/patients");
    }
  };

  return (
    <form onSubmit={handleSearch} className="relative max-w-xs hidden md:block">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari pasien atau RM..."
        className="w-48 xl:w-64 pl-9 pr-4 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition-all duration-200"
      />
      <button type="submit" className="absolute left-3 top-2.5 text-slate-400 hover:text-emerald-600 transition-colors">
        <Search className="h-4 w-4" />
      </button>
    </form>
  );
}
