"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Activity, Lock, User, AlertCircle, Loader2 } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Username dan password wajib diisi");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        username,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Username atau password salah");
        setLoading(false);
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError("Terjadi kesalahan sistem, silakan coba lagi");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Decorative Blobs */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-emerald-100 rounded-full mix-blend-multiply filter blur-2xl opacity-60 animate-blob"></div>
      <div className="absolute bottom-0 -right-4 w-72 h-72 bg-teal-100 rounded-full mix-blend-multiply filter blur-2xl opacity-60 animate-blob animation-delay-2000"></div>

      <div className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-2xl shadow-xl shadow-slate-100/50 border border-slate-100 z-10">
        {/* Brand/Header */}
        <div className="text-center">
          <div className="mx-auto h-12 w-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-600/10 mb-4">
            <Activity className="h-6 w-6" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
            Hospia
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 max-w">
            Hospital Patient Indicators & Analytics Dashboard
          </p>
        </div>

        {/* Form */}
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="flex items-center gap-2.5 p-3.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl text-xs font-medium animate-shake">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            {/* Username Field */}
            <div>
              <label htmlFor="username" className="block text-xs font-bold text-slate-500 uppercase mb-2">
                Username
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <User className="h-4.5 w-4.5" />
                </span>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full pl-10 pr-4 py-3 border border-slate-200 bg-slate-50 text-slate-800 text-sm rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition-all duration-200"
                  placeholder="Masukkan username"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-xs font-bold text-slate-500 uppercase mb-2">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="h-4.5 w-4.5" />
                </span>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-4 py-3 border border-slate-200 bg-slate-50 text-slate-800 text-sm rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition-all duration-200"
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98]"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                "Masuk ke Aplikasi"
              )}
            </button>
          </div>
        </form>

        {/* Credentials Info Helper Card */}
        <div className="mt-6 p-4 bg-slate-50 border border-slate-200/60 rounded-xl">
          <p className="text-[11px] font-bold text-slate-500 tracking-wider uppercase mb-2">
            Akun Demo Pengujian:
          </p>
          <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-600 font-medium">
            <div className="bg-white p-2 rounded-lg border border-slate-100">
              <span className="font-bold text-emerald-700 block">Role: Admin</span>
              <span>U: admin</span><br />
              <span>P: admin123</span>
            </div>
            <div className="bg-white p-2 rounded-lg border border-slate-100">
              <span className="font-bold text-emerald-700 block">Role: Perawat</span>
              <span>U: perawat</span><br />
              <span>P: perawat123</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
