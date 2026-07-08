import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Trash2, Loader2 } from "lucide-react";

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  message: string;
  itemName?: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  itemName = "",
  confirmText = "Ya",
  cancelText = "Batal",
  isLoading = false,
  icon,
}: ConfirmModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      {/* Backdrop */}
      <div
        className="absolute inset-0 cursor-default"
        onClick={() => {
          if (!isLoading) onClose();
        }}
      />

      {/* Content Card */}
      <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 text-center space-y-5 animate-zoomIn z-10">

        {/* Pulsing Icon Wrapper */}
        {icon && (
          <div className="mx-auto w-16 h-16 bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl flex items-center justify-center relative">
            <div className="absolute inset-0 rounded-2xl bg-rose-500/10 animate-ping" />
            {icon}
          </div>
        )}

        {/* Text Content */}
        <div className="space-y-2">
          <h3 className="font-extrabold text-lg text-slate-800 tracking-tight">
            {title}
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed px-2">
            {itemName ? (
              <>
                Apakah Anda yakin ingin menghapus{" "}
                <span className="font-semibold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded-md break-all">
                  {itemName}
                </span>
                ? {message.replace(/Apakah Anda yakin ingin menghapus.*?(\?|\.)\s*/i, "")}
              </>
            ) : (
              message
            )}
          </p>
        </div>

        {/* Buttons */}
        <div className="pt-2 flex gap-3 text-xs font-bold">
          <button
            type="button"
            disabled={isLoading}
            onClick={onClose}
            className="flex-1 py-3 px-4 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition duration-150 active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            {cancelText}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className="flex-1 py-3 px-4 bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white rounded-xl shadow-lg shadow-rose-500/20 hover:shadow-rose-600/30 transition duration-150 active:scale-95 disabled:opacity-80 disabled:pointer-events-none flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Memproses...</span>
              </>
            ) : (
              <span>{confirmText}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

// Wrapper component specifically for deleting data, backward compatible
export function DeleteConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Hapus Data?",
  itemName = "",
  message = "Apakah Anda yakin ingin menghapus data ini? Tindakan ini bersifat permanen dan tidak dapat dibatalkan.",
  confirmText = "Ya, Hapus",
  cancelText = "Batal",
  isLoading = false,
}: Omit<ConfirmModalProps, "icon">) {
  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title={title}
      itemName={itemName}
      message={message}
      confirmText={confirmText}
      cancelText={cancelText}
      isLoading={isLoading}
      icon={<Trash2 className="h-7 w-7 relative z-10" />}
    />
  );
}
