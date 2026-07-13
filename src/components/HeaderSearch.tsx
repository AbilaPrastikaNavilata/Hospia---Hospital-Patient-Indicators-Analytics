"use client";

import React, { useState } from "react";
import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export default function HeaderSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "admin";

  if (!isAdmin) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/dashboard/patients?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/dashboard/patients");
    }
    // Automatically clear the input field back to transparent placeholder after submit
    setQuery("");
  };

  const handleClear = () => {
    setQuery("");
  };

  return (
    <form onSubmit={handleSearch} className="relative max-w-xs hidden md:block">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari pasien atau RM..."
        className="w-48 xl:w-64 pl-9 pr-8 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white placeholder:text-slate-400 placeholder:font-normal transition-all duration-200"
      />
      <button
        type="submit"
        className="absolute left-3 top-2.5 text-slate-400 hover:text-emerald-600 transition-colors"
        title="Cari"
      >
        <Search className="h-4 w-4" />
      </button>

      {query && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 transition-colors p-0.5 rounded-full hover:bg-slate-200/50"
          title="Hapus pencarian"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </form>
  );
}
