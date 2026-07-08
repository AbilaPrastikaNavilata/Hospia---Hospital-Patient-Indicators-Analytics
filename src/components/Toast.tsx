import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

interface ToastProps {
  show: boolean;
  message: string;
  type: ToastType;
  onClose: () => void;
  duration?: number;
}

export function Toast({ show, message, type, onClose, duration = 3000 }: ToastProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [show, duration, onClose]);

  if (!show || !mounted) return null;

  const config = {
    success: {
      bg: "bg-emerald-50 border-emerald-100 text-emerald-800 shadow-emerald-100/50",
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
      title: "Sukses",
    },
    error: {
      bg: "bg-rose-50 border-rose-100 text-rose-800 shadow-rose-100/50",
      icon: <AlertCircle className="h-4 w-4 text-rose-500" />,
      title: "Gagal",
    },
    info: {
      bg: "bg-blue-50 border-blue-100 text-blue-800 shadow-blue-100/50",
      icon: <AlertCircle className="h-4 w-4 text-blue-500" />,
      title: "Informasi",
    },
  }[type];

  return createPortal(
    <div className="fixed top-5 right-5 z-[9999] animate-slideUp">
      <div className={`flex items-start gap-3 p-4 rounded-2xl border shadow-xl max-w-sm w-72 sm:w-80 backdrop-blur-md ${config.bg} transition-all duration-300`}>
        <div className="flex-shrink-0 mt-0.5">{config.icon}</div>
        <div className="flex-grow space-y-0.5">
          <p className="text-xs font-black tracking-wide uppercase opacity-90">{config.title}</p>
          <p className="text-xs font-medium leading-relaxed opacity-95">{message}</p>
        </div>
        <button
          onClick={onClose}
          className="flex-shrink-0 text-slate-400 hover:text-slate-600 transition p-0.5 rounded-lg hover:bg-slate-900/5 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>,
    document.body
  );
}
