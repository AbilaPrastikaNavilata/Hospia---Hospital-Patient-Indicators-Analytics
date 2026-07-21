"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Bell,
  Settings as SettingsIcon,
  LogOut,
  AlertTriangle,
  UserPlus,
  UserMinus,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { ConfirmModal } from "./DeleteConfirmModal";

import Link from "next/link";
import { useRouter } from "next/navigation";

interface HeaderActionsProps {
  session: any;
}

interface NotificationItem {
  id: string;
  type: "urgent" | "warning" | "waiting_list" | "discharge_plan" | "admission";
  title: string;
  message: string;
  link?: string;
  rawTime: string; // ISO 8601 string from API
}

/** Compute a human-readable relative time from an ISO string */
function getRelativeTime(isoString: string): string {
  const now = Date.now();
  const then = new Date(isoString).getTime();
  const diffMs = now - then;

  if (diffMs < 0) return "Baru saja";

  const mins = Math.floor(diffMs / 60_000);
  const hours = Math.floor(diffMs / 3_600_000);
  const days = Math.floor(diffMs / 86_400_000);

  if (mins < 1) return "Baru saja";
  if (mins < 60) return `${mins} Menit yang lalu`;
  if (hours < 24) return `${hours} Jam yang lalu`;
  return `${days} Hari yang lalu`;
}

export default function HeaderActions({ session }: HeaderActionsProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isBellOpen, setIsBellOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  // Tick every 60 s to re-render relative timestamps without refetching
  const [tick, setTick] = useState(0);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  // Fetch notifications from the backend
  const fetchNotifications = useCallback(async () => {
    setLoadingNotifications(true);
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data: NotificationItem[] = await res.json();
        setNotifications(data);
        if (data.length > 0) setHasNewNotifications(true);
      }
    } catch {
      // Silently catch fetch/network errors (e.g. dev server restart)
    } finally {
      setLoadingNotifications(false);
    }
  }, []);

  // Initial fetch + refetch every 60 s (realtime from backend)
  useEffect(() => {
    fetchNotifications();
    const fetchInterval = setInterval(fetchNotifications, 60_000);
    return () => clearInterval(fetchInterval);
  }, [fetchNotifications]);

  // Tick every 60 s so relative timestamps re-render without a network call
  useEffect(() => {
    const tickInterval = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(tickInterval);
  }, []);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setIsBellOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOpenBell = () => {
    setIsBellOpen((prev) => !prev);
    if (!isBellOpen) setHasNewNotifications(false);
  };

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const handleLogout = () => signOut({ callbackUrl: "/login" });

  return (
    <div className="flex items-center gap-2 sm:gap-4 relative">
      {/* Notification Button */}
      <div className="relative" ref={bellRef}>
        <button
          onClick={handleOpenBell}
          className={`p-2 rounded-xl transition-colors duration-150 relative ${
            isBellOpen ? "bg-slate-100 text-slate-700" : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Bell className="h-5 w-5" />
          {hasNewNotifications && (
            <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
          )}
        </button>

        {/* Notifications Dropdown */}
        {isBellOpen && (
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-100 rounded-2xl shadow-xl py-3 z-50 animate-zoomIn max-h-[440px] overflow-y-auto">
            {/* Header */}
            <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-xs font-extrabold text-slate-800">Notifikasi Terkini</span>
                <p className="text-[9.5px] text-slate-400 font-medium mt-0.5">Peringatan klinis & bed bangsal</p>
              </div>
              <button
                onClick={fetchNotifications}
                disabled={loadingNotifications}
                className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 transition disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3 w-3 ${loadingNotifications ? "animate-spin" : ""}`} />
                {loadingNotifications ? "Memuat..." : "Segarkan"}
              </button>
            </div>

            {/* Body */}
            {loadingNotifications && notifications.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                <span>Memuat notifikasi...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                Tidak ada notifikasi baru
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {notifications.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setIsBellOpen(false);
                      if (item.link) window.location.href = item.link;
                    }}
                    className={`p-3.5 hover:bg-slate-50 transition cursor-pointer flex gap-3 ${
                      item.type === "urgent" ? "bg-rose-50/30" : item.type === "waiting_list" ? "bg-amber-50/20" : ""
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {item.type === "urgent" && (
                        <div className="p-1.5 bg-rose-100 text-rose-700 rounded-lg font-bold text-xs">
                          🚨
                        </div>
                      )}
                      {item.type === "warning" && (
                        <div className="p-1.5 bg-amber-100 text-amber-800 rounded-lg">
                          <AlertTriangle className="h-4 w-4" />
                        </div>
                      )}
                      {item.type === "waiting_list" && (
                        <div className="p-1.5 bg-amber-100 text-amber-800 rounded-lg font-bold text-xs">
                          🟡
                        </div>
                      )}
                      {item.type === "discharge_plan" && (
                        <div className="p-1.5 bg-teal-50 text-teal-700 rounded-lg font-bold text-xs">
                          📋
                        </div>
                      )}
                      {item.type === "admission" && (
                        <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                          <UserPlus className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-1">
                        <p className={`text-[11px] font-extrabold truncate ${
                          item.type === "urgent"
                            ? "text-rose-700"
                            : item.type === "warning"
                              ? "text-amber-700"
                              : item.type === "waiting_list"
                                ? "text-amber-800"
                                : item.type === "discharge_plan"
                                  ? "text-teal-700"
                                  : "text-emerald-700"
                        }`}>
                          {item.title}
                        </p>
                        {/* Realtime relative timestamp */}
                        <span className="text-[9px] text-slate-400 whitespace-nowrap font-medium shrink-0">
                          {getRelativeTime(item.rawTime)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-600 font-medium leading-normal mt-0.5 break-words">
                        {item.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Footer hint */}
            {notifications.length > 0 && (
              <div className="px-4 pt-2 border-t border-slate-50 text-[9px] text-slate-400 font-medium text-center">
                Klik notifikasi untuk menuju bangsal • Diperbarui otomatis
              </div>
            )}
          </div>
        )}
      </div>

      {/* Settings Button with Dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className={`p-2 rounded-xl transition-colors duration-150 ${
            isDropdownOpen ? "bg-slate-100 text-slate-700" : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
          }`}
        >
          <SettingsIcon className="h-5 w-5" />
        </button>

        {isDropdownOpen && (
          <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-100 rounded-2xl shadow-xl py-2 z-50 animate-zoomIn">
            <div className="px-4 py-2 border-b border-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Pengaturan
            </div>
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                setIsConfirmOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-600 hover:bg-rose-50/45 hover:text-rose-600 transition"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar Akun</span>
            </button>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="h-6 w-px bg-slate-200 my-auto hidden sm:block" />

      {/* User Info / Avatar */}
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-md uppercase">
          {session.user?.name ? session.user.name.slice(0, 2) : "US"}
        </div>
        <div className="text-left hidden sm:block">
          <p className="text-xs font-semibold text-slate-800 leading-tight uppercase">
            {session.user?.name || "User"}
          </p>
          <p className="text-[10px] font-medium text-slate-400 capitalize">
            {session.user.role || "Staff"}
          </p>
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleLogout}
        title="Konfirmasi Keluar"
        message="Apakah Anda yakin ingin keluar dari akun Anda?"
        confirmText="Ya, Keluar"
        cancelText="Batal"
        icon={<LogOut className="h-7 w-7 relative z-10" />}
      />
    </div>
  );
}
