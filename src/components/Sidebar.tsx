"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

import {
  Home,
  Users,
  Menu,
  X,
  ChevronRight,
  BedDouble,
  Building2,
  Clock,
  Activity,
  UserCheck
} from "lucide-react";

interface Ward {
  id: string;
  nama_bangsal: string;
  kelas: string;
  gedung?: string;
}

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);
  const [openGedung, setOpenGedung] = useState<{ [key: string]: boolean }>({
    "Gedung 1": true,
    "Gedung 2": true,
  });
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "admin";

  useEffect(() => {
    async function fetchWards() {
      try {
        const res = await fetch("/api/wards");
        if (res.ok) {
          const data = await res.json();
          setWards(data);
        }
      } catch (err) {
        console.error("Failed to load wards", err);
      } finally {
        setLoading(false);
      }
    }
    fetchWards();
  }, [pathname]);

  const isActive = (path: string) => pathname === path;
  const isWardActive = (id: string) => pathname === `/dashboard/wards/${id}`;

  // Perawat hanya bisa akses: Dashboard, Pasien Aktif, Riwayat Pasien, Detail Bangsal (kini juga bisa lihat Kelola Pasien & Bangsal secara read-only)
  // Admin bisa akses semua
  const navItems = [
    { name: "Beranda", path: "/dashboard", icon: Home },
    { name: "Kelola Pasien", path: "/dashboard/patients", icon: Users },
    { name: "Kelola Bangsal", path: "/dashboard/wards", icon: Building2 },
    { name: "Riwayat Pasien", path: "/dashboard/history", icon: Clock },
  ];

  // Group wards by building
  const groupedWards = wards.reduce((acc, ward) => {
    const key = ward.gedung || "Gedung 1";
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(ward);
    return acc;
  }, {} as { [key: string]: Ward[] });

  return (
    <>
      {/* Mobile Toggle Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 bg-emerald-600 text-white rounded-lg shadow-md hover:bg-emerald-700 transition-colors duration-200 focus:outline-none"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Backdrop for Mobile */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-45 w-64 bg-white border-r border-slate-100 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <div className="flex flex-col flex-1 overflow-y-auto px-4 py-6">
          {/* Header */}
          <div className="flex items-center gap-3 px-2 mb-8 mt-4 lg:mt-0">
            <div className="bg-emerald-600 text-white p-2.5 rounded-xl shadow-md shadow-emerald-600/10">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">Hospia</h1>
              <span className="text-[10px] text-emerald-600 font-semibold tracking-wider uppercase">
                Manajemen Kapasitas
              </span>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="space-y-1">
            <span className="px-3 text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-2">
              Menu Utama
            </span>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${active
                      ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/10"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Wards List (Daftar Bangsal & Ruangan) */}
          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between px-3 mb-1">
              <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                Daftar Bangsal
              </span>
              {loading && <span className="text-[10px] text-slate-400 animate-pulse">Memuat...</span>}
            </div>

            {loading ? (
              <div className="space-y-1">
                <p className="text-xs text-slate-400 px-3 py-1 animate-pulse">Memuat...</p>
              </div>
            ) : wards.length === 0 ? (
              <p className="text-xs text-slate-400 px-3 py-1">Belum ada bangsal.</p>
            ) : (
              <div className="space-y-1">
                {(() => {
                  const getFloorNum = (name: string) => {
                    const match = name.match(/Lt\s*(\d+)/i);
                    return match ? parseInt(match[1], 10) : 999;
                  };

                  const sortedWards = [...wards].sort((a, b) => {
                    const floorA = getFloorNum(a.nama_bangsal);
                    const floorB = getFloorNum(b.nama_bangsal);
                    if (floorA !== floorB) return floorA - floorB;
                    return a.nama_bangsal.localeCompare(b.nama_bangsal);
                  });

                  return sortedWards.map((ward) => {
                    const active = isWardActive(ward.id);
                    return (
                      <Link
                        key={ward.id}
                        href={`/dashboard/wards/${ward.id}`}
                        onClick={() => setIsOpen(false)}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
                          active
                            ? "bg-emerald-50 text-emerald-700 font-semibold border-l-4 border-emerald-600 shadow-sm"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Building2 className={`h-4 w-4 shrink-0 ${active ? "text-emerald-600" : "text-slate-400"}`} />
                          <span className="truncate">{ward.nama_bangsal}</span>
                        </div>
                        <ChevronRight className={`h-3.5 w-3.5 shrink-0 transition-transform ${active ? "text-emerald-600 translate-x-0.5" : "text-slate-300"}`} />
                      </Link>
                    );
                  });
                })()}
              </div>
            )}
          </div>
        </div>


      </aside>
    </>
  );
}
