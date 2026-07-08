"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { 
  BriefcaseMedical, 
  Lock, 
  User, 
  AlertCircle, 
  Loader2, 
  LogIn, 
  Check, 
  ShieldCheck 
} from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  React.useEffect(() => {
    const savedUsername = localStorage.getItem("rememberedUsername");
    if (savedUsername) {
      setUsername(savedUsername);
      setRememberMe(true);
    }
  }, []);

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
        if (rememberMe) {
          localStorage.setItem("rememberedUsername", username);
        } else {
          localStorage.removeItem("rememberedUsername");
        }
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError("Terjadi kesalahan sistem, silakan coba lagi");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 font-sans">
      {/* Left Panel - Login Form */}
      <div className="w-full md:w-1/2 flex flex-col justify-between bg-white p-8 sm:p-12 md:p-16 lg:p-24 min-h-screen">
        {/* Empty spacer on top for vertical centering alignment */}
        <div className="hidden md:block"></div>

        <div className="max-w-md w-full mx-auto space-y-8 my-auto">
          {/* Brand/Header */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-800">
              <div className="h-7 w-7 bg-emerald-700 text-white rounded-lg flex items-center justify-center shadow-md">
                <BriefcaseMedical className="h-4.5 w-4.5" />
              </div>
              <span className="text-xl font-extrabold tracking-tight">Hospia</span>
            </div>
            
            <div className="space-y-1">
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                Masuk ke Aplikasi
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                Hospital Patient Indicators & Analytics
              </p>
            </div>
          </div>

          {/* Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="flex items-center gap-2.5 p-3.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl text-xs font-medium animate-shake">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-4">
              {/* Username Field */}
              <div className="space-y-1.5">
                <label htmlFor="username" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  USERNAME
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
                    className="block w-full pl-10 pr-4 py-3 border border-slate-200 bg-slate-50 text-slate-800 text-xs sm:text-sm rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition-all duration-200 placeholder:text-slate-400 font-medium"
                    placeholder="Masukkan username Anda"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  PASSWORD (NUMERIC)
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
                    className="block w-full pl-10 pr-4 py-3 border border-slate-200 bg-slate-50 text-slate-800 text-xs sm:text-sm rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition-all duration-200 placeholder:text-slate-400 font-medium"
                    placeholder="password"
                  />
                </div>
                <p className="text-[10px] text-slate-400 font-medium">
                  Masukkan 6 digit kode keamanan Anda
                </p>
              </div>
            </div>

            {/* Checkbox & Forgot Link */}
            <div className="flex items-center justify-between text-xs font-semibold">
              <label className="flex items-center gap-2 text-slate-500 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span>Ingat saya</span>
              </label>
              <button 
                type="button" 
                onClick={() => setIsForgotOpen(true)}
                className="text-emerald-700 hover:text-emerald-800 transition focus:outline-none"
              >
                Lupa Password?
              </button>
            </div>

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-emerald-800 hover:bg-emerald-900 shadow-md shadow-emerald-800/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98]"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <span>Masuk</span>
                    <LogIn className="h-4.5 w-4.5 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Credentials Helper Box (Hidden by default or made minimal to not clutter) */}
          <div className="pt-2 border-t border-slate-100">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Akun Demo:
            </p>
            <div className="flex gap-4 text-[10px] text-slate-500 font-medium">
              <span>Admin: <strong className="text-slate-700">admin / admin123</strong></span>
              <span>Perawat: <strong className="text-slate-700">perawat / perawat123</strong></span>
            </div>
          </div>
        </div>

      </div>

      {/* Right Panel - Hospital Image Cover */}
      <div className="hidden md:block md:w-1/2 relative bg-slate-100 overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-10000 hover:scale-105"
          style={{ backgroundImage: `url('/login-bg.jpg')` }}
        />
        {/* Colors Overlay (tinting green matching the mockup) */}
        <div className="absolute inset-0 bg-[#0e662c]/25 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#0a461e]/40 via-transparent to-transparent" />
        
        {/* Floating Capacity Info Box */}
        <div className="absolute bottom-12 left-12 right-12 bg-white/95 backdrop-blur-sm p-8 rounded-2xl border border-white/20 shadow-2xl animate-zoomIn space-y-4">
          <div className="space-y-1.5">
            <h3 className="font-extrabold text-slate-800 text-lg sm:text-xl">
              Kapasitas Terkelola
            </h3>
            <p className="text-xs text-slate-600 italic leading-relaxed font-medium">
              &quot;Efisiensi manajemen ruangan adalah kunci pelayanan prima. Pastikan setiap bangsal terisi sesuai kapasitas dan protokol medis.&quot;
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <Check className="h-3 w-3 stroke-[3]" />
              <span>Terverifikasi KARS</span>
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-bold bg-emerald-800 text-white shadow-sm">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Sistem Aman</span>
            </span>
          </div>
        </div>
      </div>

      {/* Lupa Password Info Modal */}
      {isForgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden p-6 text-center space-y-4 animate-zoomIn">
            <div className="mx-auto w-12 h-12 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center border border-emerald-100">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">Lupa Kata Sandi?</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Silakan hubungi tim **IT Support Rumah Sakit** untuk melakukan reset atau pemulihan kata sandi Anda.
              </p>
            </div>
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="w-full py-2.5 px-4 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold rounded-xl text-xs shadow-md shadow-emerald-800/10 transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
