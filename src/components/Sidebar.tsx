"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Home,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Activity,
  BedDouble,
  Building2,
  UserCheck
} from "lucide-react";

interface Ward {
  id: string;
  nama_bangsal: string;
  kelas: string;
}

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const { data: session } = useSession();

  useEffect(() => {
    async function fetchWards() {
      try {
        const res = await fetch("/api/wards");
        if (res.ok) {
          const data = await res.ok ? await res.json() : [];
          setWards(data);
        }
      } catch (err) {
        console.error("Failed to load wards", err);
      } finally {
        setLoading(false);
      }
    }
    fetchWards();
  }, [pathname]); // Reload when pathname changes to sync data if needed

  const isActive = (path: string) => pathname === path;
  const isWardActive = (id: string) => pathname === `/dashboard/wards/${id}`;

  const handleLogout = () => {
    signOut({ callbackUrl: "/login" });
  };

  const navItems = [
    { name: "Beranda", path: "/dashboard", icon: Home },
    { name: "Kelola Pasien", path: "/dashboard/patients", icon: Users },
    { name: "Kelola Bangsal", path: "/dashboard/wards", icon: Building2 },
  ];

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
          <div className="mt-8">
            <div className="flex items-center justify-between px-3 mb-2">
              <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
                Bangsal
              </span>
              {loading && <span className="text-[10px] text-slate-400 animate-pulse">Memuat...</span>}
            </div>

            <div className="space-y-1">
              {!loading && wards.length === 0 && (
                <p className="text-xs text-slate-400 px-3 py-1">Belum ada bangsal.</p>
              )}
              {wards.map((ward) => {
                const active = isWardActive(ward.id);
                return (
                  <Link
                    key={ward.id}
                    href={`/dashboard/wards/${ward.id}`}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150 ${
                      active
                        ? "bg-emerald-50 text-emerald-700 font-semibold border-l-2 border-emerald-600 pl-2.5"
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <BedDouble className="h-3.5 w-3.5" />
                      <span>{ward.nama_bangsal}</span>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-normal">
                      {ward.kelas}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* User Session & Logout */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3 px-2 py-3 mb-3">
            <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm shadow-inner uppercase">
              {session?.user?.name ? session.user.name.slice(0, 2) : "US"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-800 truncate uppercase">
                {session?.user?.name || "User"}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <UserCheck className="h-3 w-3 text-emerald-600" />
                <span className="text-[10px] text-slate-500 capitalize font-medium">
                  {(session?.user as any)?.role || "Perawat"}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-white border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-100 hover:bg-rose-50/20 text-xs font-semibold rounded-xl shadow-sm transition-all duration-200 active:scale-95"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>
    </>
  );
}
