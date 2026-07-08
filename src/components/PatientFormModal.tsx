"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  User,
  Hash,
  Building2,
  Calendar,
  Stethoscope,
  CreditCard,
  BedDouble,
  Loader2,
  AlertCircle,
  UserPlus,
  Pencil,
  Clock,
  ChevronRight,
} from "lucide-react";

interface Ward {
  id: string;
  nama_bangsal: string;
  kelas: string;
  status_aktif: boolean;
}

interface PatientFormModalProps {
  mode: "add" | "edit";
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  formLoading: boolean;
  formError: string;
  wards: Ward[];

  // Field values
  formNama: string; setFormNama: (v: string) => void;
  formNoRm: string; setFormNoRm: (v: string) => void;
  formWardId?: string; setFormWardId?: (v: string) => void;
  formTanggalMasuk: string; setFormTanggalMasuk: (v: string) => void;
  formTanggalKeluar: string; setFormTanggalKeluar: (v: string) => void;
  formTanggalLahir: string; setFormTanggalLahir: (v: string) => void;
  formUmur: string; setFormUmur: (v: string) => void;
  formDiagnosa: string; setFormDiagnosa: (v: string) => void;
  formCaraBayar: string; setFormCaraBayar: (v: string) => void;
  formDokterDpjp: string; setFormDokterDpjp: (v: string) => void;
  formTipeKamar: string; setFormTipeKamar: (v: string) => void;
  calculateAge?: (dob: string) => string;

  // Audit (edit only)
  createdBy?: string;
  updatedBy?: string;
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
      {children}
    </label>
  );
}

function FieldWrapper({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10">
        {icon}
      </span>
      {children}
    </div>
  );
}

const inputCls = "w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition placeholder:text-slate-300";
const selectCls = "w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition appearance-none cursor-pointer";

export function PatientFormModal({
  mode,
  isOpen,
  onClose,
  onSubmit,
  formLoading,
  formError,
  wards,
  formNama, setFormNama,
  formNoRm, setFormNoRm,
  formWardId, setFormWardId,
  formTanggalMasuk, setFormTanggalMasuk,
  formTanggalKeluar, setFormTanggalKeluar,
  formTanggalLahir, setFormTanggalLahir,
  formUmur, setFormUmur,
  formDiagnosa, setFormDiagnosa,
  formCaraBayar, setFormCaraBayar,
  formDokterDpjp, setFormDokterDpjp,
  formTipeKamar, setFormTipeKamar,
  calculateAge,
  createdBy,
  updatedBy,
}: PatientFormModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!isOpen || !mounted) return null;

  const isAdd = mode === "add";

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={() => { if (!formLoading) onClose(); }}
      />

      {/* Slide-in Panel */}
      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]"
        style={{ animation: "zoomIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
      >
        {/* Header Gradient */}
        <div className={`flex-shrink-0 px-6 py-5 ${isAdd ? "bg-gradient-to-r from-emerald-500 to-teal-500" : "bg-gradient-to-r from-teal-600 to-green-700"}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                {isAdd
                  ? <UserPlus className="h-4.5 w-4.5 text-white" />
                  : <Pencil className="h-4 w-4 text-white" />
                }
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white tracking-tight">
                  {isAdd ? "Tambah Pasien Baru" : "Edit Data Pasien"}
                </h3>
                <p className="text-[10px] text-white/70 font-medium mt-0.5">
                  {isAdd ? "Isi formulir data pasien rawat inap" : "Perbarui data pasien yang ada"}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={formLoading}
              className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 text-white rounded-xl transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={onSubmit} className="flex-1 overflow-y-auto">
          <div className="px-6 py-5 space-y-5">

            {/* Error Banner */}
            {formError && (
              <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="font-medium">{formError}</span>
              </div>
            )}

            {/* ── Section: Identitas Pasien ── */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className={`text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full ${isAdd ? "bg-emerald-50 text-emerald-600" : "bg-teal-50 text-teal-700"}`}>
                  Identitas Pasien
                </span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
              <div className="space-y-3">
                <div>
                  <FieldLabel>Nama Lengkap <span className="text-rose-400">*</span></FieldLabel>
                  <FieldWrapper icon={<User className="h-3.5 w-3.5" />}>
                    <input
                      type="text" required value={formNama}
                      onChange={e => setFormNama(e.target.value)}
                      placeholder="Nama Lengkap Pasien"
                      className={inputCls}
                    />
                  </FieldWrapper>
                </div>
                <div>
                  <FieldLabel>No. Rekam Medis <span className="text-rose-400">*</span></FieldLabel>
                  <FieldWrapper icon={<Hash className="h-3.5 w-3.5" />}>
                    <input
                      type="text" required value={formNoRm}
                      onChange={e => setFormNoRm(e.target.value)}
                      placeholder="Contoh: RM-123456"
                      className={inputCls}
                    />
                  </FieldWrapper>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Tanggal Lahir</FieldLabel>
                    <FieldWrapper icon={<Calendar className="h-3.5 w-3.5" />}>
                      <input
                        type="date" value={formTanggalLahir}
                        onChange={e => {
                          setFormTanggalLahir(e.target.value);
                          if (e.target.value && calculateAge) setFormUmur(calculateAge(e.target.value));
                        }}
                        className={inputCls}
                      />
                    </FieldWrapper>
                  </div>
                  <div>
                    <FieldLabel>Umur (Tahun)</FieldLabel>
                    <FieldWrapper icon={<User className="h-3.5 w-3.5" />}>
                      <input
                        type="number" value={formUmur}
                        onChange={e => setFormUmur(e.target.value)}
                        placeholder="Otomatis / Manual"
                        className={inputCls}
                      />
                    </FieldWrapper>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Section: Informasi Rawat Inap ── */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className={`text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full ${isAdd ? "bg-emerald-50 text-emerald-600" : "bg-teal-50 text-teal-700"}`}>
                  Informasi Rawat Inap
                </span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
              <div className="space-y-3">
                {/* Bangsal (only if setFormWardId is provided) */}
                {setFormWardId && formWardId !== undefined && (
                  <div>
                    <FieldLabel>Bangsal Penempatan <span className="text-rose-400">*</span></FieldLabel>
                    <FieldWrapper icon={<Building2 className="h-3.5 w-3.5" />}>
                      <select
                        required value={formWardId}
                        onChange={e => setFormWardId!(e.target.value)}
                        className={selectCls}
                      >
                        <option value="" disabled>Pilih Bangsal</option>
                        {wards.filter(w => isAdd ? w.status_aktif : true).map(w => (
                          <option key={w.id} value={w.id}>{w.nama_bangsal} ({w.kelas})</option>
                        ))}
                      </select>
                    </FieldWrapper>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Tanggal Masuk <span className="text-rose-400">*</span></FieldLabel>
                    <FieldWrapper icon={<Calendar className="h-3.5 w-3.5" />}>
                      <input
                        type="date" required value={formTanggalMasuk}
                        onChange={e => setFormTanggalMasuk(e.target.value)}
                        className={inputCls}
                      />
                    </FieldWrapper>
                  </div>
                  <div>
                    <FieldLabel>Tanggal Keluar</FieldLabel>
                    <FieldWrapper icon={<Calendar className="h-3.5 w-3.5" />}>
                      <input
                        type="date" value={formTanggalKeluar}
                        onChange={e => setFormTanggalKeluar(e.target.value)}
                        className={inputCls}
                      />
                    </FieldWrapper>
                  </div>
                </div>

                <div>
                  <FieldLabel>Diagnosa Masuk</FieldLabel>
                  <FieldWrapper icon={<Stethoscope className="h-3.5 w-3.5" />}>
                    <input
                      type="text" value={formDiagnosa}
                      onChange={e => setFormDiagnosa(e.target.value)}
                      placeholder="Contoh: Dyspepsia, GEA, Febris"
                      className={inputCls}
                    />
                  </FieldWrapper>
                </div>

                <div>
                  <FieldLabel>Dokter DPJP</FieldLabel>
                  <FieldWrapper icon={<User className="h-3.5 w-3.5" />}>
                    <input
                      type="text" value={formDokterDpjp}
                      onChange={e => setFormDokterDpjp(e.target.value)}
                      placeholder="Contoh: Dr. Ahmad Yani, Sp.PD"
                      className={inputCls}
                    />
                  </FieldWrapper>
                </div>
              </div>
            </div>

            {/* ── Section: Tipe & Pembayaran ── */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className={`text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full ${isAdd ? "bg-emerald-50 text-emerald-600" : "bg-teal-50 text-teal-700"}`}>
                  Tipe & Pembayaran
                </span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
              <div className="space-y-3">
                {/* Cara Bayar — pill selector */}
                <div>
                  <FieldLabel>Cara Bayar <span className="text-rose-400">*</span></FieldLabel>
                  <div className="flex gap-2">
                    {[
                      { val: "BPJS", label: "BPJS", color: "blue" },
                      { val: "Asuransi", label: "Asuransi", color: "purple" },
                      { val: "Umum", label: "Umum", color: "slate" },
                    ].map(opt => (
                      <button
                        key={opt.val} type="button"
                        onClick={() => setFormCaraBayar(opt.val)}
                        className={`flex-1 py-2 px-2 rounded-xl text-[10px] font-bold border transition active:scale-95 cursor-pointer ${
                          formCaraBayar === opt.val
                            ? opt.color === "blue"
                              ? "bg-blue-500 text-white border-blue-500 shadow-md shadow-blue-500/25"
                              : opt.color === "purple"
                                ? "bg-purple-500 text-white border-purple-500 shadow-md shadow-purple-500/25"
                                : "bg-slate-700 text-white border-slate-700 shadow-md shadow-slate-500/25"
                            : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tipe Kamar — pill selector */}
                <div>
                  <FieldLabel>Tipe Kamar <span className="text-rose-400">*</span></FieldLabel>
                  <div className="flex gap-2">
                    {[
                      { val: "Suite", label: "Suite Room" },
                      { val: "Executive", label: "Executive" },
                      { val: "Deluxe", label: "Deluxe / VIP" },
                    ].map(opt => (
                      <button
                        key={opt.val} type="button"
                        onClick={() => setFormTipeKamar(opt.val)}
                        className={`flex-1 py-2 px-2 rounded-xl text-[10px] font-bold border transition active:scale-95 cursor-pointer ${
                          formTipeKamar === opt.val
                            ? isAdd
                              ? "bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/25"
                              : "bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/25"
                            : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Audit log (edit only) */}
            {!isAdd && (createdBy || updatedBy) && (
              <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <div className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider space-y-0.5">
                  {createdBy && <p>Dibuat oleh: <span className="text-slate-600">{createdBy}</span></p>}
                  {updatedBy && <p>Diperbarui oleh: <span className="text-slate-600">{updatedBy}</span></p>}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="sticky bottom-0 flex-shrink-0 px-6 py-4 bg-white border-t border-slate-100 flex gap-3">
            <button
              type="button"
              disabled={formLoading}
              onClick={onClose}
              className="flex-1 py-2.5 px-4 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className={`flex-1 py-2.5 px-4 text-white rounded-xl text-xs font-bold shadow-lg transition active:scale-95 disabled:opacity-80 flex items-center justify-center gap-2 cursor-pointer ${
                isAdd
                  ? "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-emerald-500/25"
                  : "bg-gradient-to-r from-teal-600 to-green-700 hover:from-teal-700 hover:to-green-800 shadow-teal-600/25"
              }`}
            >
              {formLoading
                ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /><span>Menyimpan...</span></>
                : <><span>{isAdd ? "Simpan Pasien" : "Simpan Perubahan"}</span><ChevronRight className="h-3.5 w-3.5" /></>
              }
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes zoomIn {
          from { transform: scale(0.92); opacity: 0; }
          to   { transform: scale(1);    opacity: 1; }
        }
      `}</style>
    </div>,
    document.body
  );
}
