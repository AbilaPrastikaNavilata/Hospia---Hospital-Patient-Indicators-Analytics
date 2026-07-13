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
    { name: "Beranda", path: "/dashboard", icon: Home, adminOnly: false },
    { name: "Kelola Pasien", path: "/dashboard/patients", icon: Users, adminOnly: true },
    { name: "Kelola Bangsal", path: "/dashboard/wards", icon: Building2, adminOnly: false },
    { name: "Pasien Aktif", path: "/dashboard/active-patients", icon: UserCheck, adminOnly: false },
    { name: "Riwayat Pasien", path: "/dashboard/history", icon: Clock, adminOnly: false },
  ].filter(item => !item.adminOnly || isAdmin);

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
        className={`fixed inset-y-0 left-0 z-45 w-64 bg-white border-r border-slate-100 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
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
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    active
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

          {/* Wards List (Bangsal) */}
          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between px-3 mb-1">
              <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                Gedung & Bangsal
              </span>
              {loading && <span className="text-[10px] text-slate-400 animate-pulse">Memuat...</span>}
            </div>

            {loading ? (
              <div className="space-y-1">
                <p className="text-xs text-slate-400 px-3 py-1 animate-pulse">Memuat...</p>
              </div>
            ) : Object.keys(groupedWards).length === 0 ? (
              <p className="text-xs text-slate-400 px-3 py-1">Belum ada bangsal.</p>
            ) : (
              Object.keys(groupedWards).map((gedungName) => {
                const isOpenGedung = openGedung[gedungName] !== false; // default true
                const gedungWards = groupedWards[gedungName];

                return (
                  <div key={gedungName} className="space-y-1">
                    {/* Collapsible Header */}
                    <button
                      onClick={() =>
                        setOpenGedung((prev) => ({
                          ...prev,
                          [gedungName]: !isOpenGedung,
                        }))
                      }
                      className="flex items-center justify-between w-full px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-50/50 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>{gedungName}</span>
                      </div>
                      <ChevronRight
                        className={`h-3 w-3 text-slate-400 transition-transform duration-200 ${
                          isOpenGedung ? "rotate-90" : ""
                        }`}
                      />
                    </button>

                    {/* Wards List under this building */}
                    {isOpenGedung && (
                      <div className="pl-2.5 space-y-0.5 border-l border-slate-100 ml-4 mt-0.5">
                        {gedungWards.map((ward) => {
                          const active = isWardActive(ward.id);
                          return (
                            <Link
                              key={ward.id}
                              href={`/dashboard/wards/${ward.id}`}
                              onClick={() => setIsOpen(false)}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors duration-150 ${
                                active
                                  ? "bg-emerald-50 text-emerald-700 font-semibold pl-2 border-l-2 border-emerald-600"
                                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                              }`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <BedDouble className="h-3 w-3 shrink-0" />
                                <span className="truncate">{ward.nama_bangsal}</span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>


      </aside>
    </>
  );
}
