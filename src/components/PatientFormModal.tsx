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
  Loader2,
  AlertCircle,
  UserPlus,
  Pencil,
  Clock,
  ChevronRight,
  Bed,
  Users,
} from "lucide-react";

interface Ward {
  id: string;
  nama_bangsal: string;
  kelas: string;
  gedung?: string;
  status_aktif: boolean;
}

interface SubRoom {
  id: string;
  nama_sub: string;
  kapasitas_bed: number;
}

interface RoomPatient {
  no_bed?: number | null;
  status: string;
}

interface Room {
  id: string;
  nama_kamar: string;
  kapasitas_bed: number;
  sub_rooms: SubRoom[];
  patients: RoomPatient[];
}

interface PatientFormModalProps {
  mode: "add" | "edit";
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  formLoading: boolean;
  formError: string;
  wards: Ward[];
  rooms?: any[];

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
  formJenisKelamin: string; setFormJenisKelamin: (v: string) => void;
  formAsalPasien?: string; setFormAsalPasien?: (v: string) => void;
  formLimitAsuransi?: string; setFormLimitAsuransi?: (v: string) => void;
  formHakKelas?: string; setFormHakKelas?: (v: string) => void;
  formRencanaPulang?: string; setFormRencanaPulang?: (v: string) => void;
  formCatatan?: string; setFormCatatan?: (v: string) => void;
  formIdKamar?: string; setFormIdKamar?: (v: string) => void;
  formNoBed?: string; setFormNoBed?: (v: string) => void;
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

// Helper: build bed list with sub info
function getAvailableBeds(room: Room, currentBed?: number) {
  const occupied = new Set(room.patients.filter(p => p.status === "Dirawat").map(p => p.no_bed));
  const hasSubs = room.sub_rooms && room.sub_rooms.length > 0;
  const bedList: { bedNum: number; subNama: string | null }[] = [];

  if (hasSubs) {
    let offset = 0;
    for (const sub of room.sub_rooms) {
      for (let i = 1; i <= sub.kapasitas_bed; i++) {
        bedList.push({ bedNum: offset + i, subNama: sub.nama_sub });
      }
      offset += sub.kapasitas_bed;
    }
  } else {
    for (let i = 1; i <= room.kapasitas_bed; i++) {
      bedList.push({ bedNum: i, subNama: null });
    }
  }

  let available = bedList.filter(b => !occupied.has(b.bedNum));
  if (currentBed && !available.find(b => b.bedNum === currentBed)) {
    const existing = bedList.find(b => b.bedNum === currentBed);
    if (existing) available.push(existing);
    available.sort((a, b) => a.bedNum - b.bedNum);
  }
  return available;
}

export function PatientFormModal({
  mode, isOpen, onClose, onSubmit, formLoading, formError,
  wards, rooms,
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
  formJenisKelamin, setFormJenisKelamin,
  formAsalPasien, setFormAsalPasien,
  formLimitAsuransi, setFormLimitAsuransi,
  formHakKelas, setFormHakKelas,
  formRencanaPulang, setFormRencanaPulang,
  formCatatan, setFormCatatan,
  formIdKamar, setFormIdKamar,
  formNoBed, setFormNoBed,
  calculateAge, createdBy, updatedBy,
}: PatientFormModalProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!isOpen || !mounted) return null;

  const isAdd = mode === "add";
  const selectedRoom = rooms?.find(r => r.id === formIdKamar);
  const availableBeds = selectedRoom ? getAvailableBeds(selectedRoom, formNoBed ? parseInt(formNoBed) : undefined) : [];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => { if (!formLoading) onClose(); }} />

      {/* Panel */}
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]" style={{ animation: "zoomIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)" }}>
        {/* Header */}
        <div className={`flex-shrink-0 px-6 py-5 ${isAdd ? "bg-gradient-to-r from-emerald-500 to-teal-500" : "bg-gradient-to-r from-teal-600 to-green-700"}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                {isAdd ? <UserPlus className="h-4 w-4 text-white" /> : <Pencil className="h-4 w-4 text-white" />}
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
            <button onClick={onClose} disabled={formLoading} className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 text-white rounded-xl transition active:scale-95 disabled:opacity-50 cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="flex-1 overflow-y-auto">
          <div className="px-6 py-5 space-y-5">

            {formError && (
              <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="font-medium">{formError}</span>
              </div>
            )}

            {/* ── Identitas Pasien ── */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className={`text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full ${isAdd ? "bg-emerald-50 text-emerald-600" : "bg-teal-50 text-teal-700"}`}>Identitas Pasien</span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
              <div className="space-y-3">
                <div>
                  <FieldLabel>Nama Lengkap <span className="text-rose-400">*</span></FieldLabel>
                  <FieldWrapper icon={<User className="h-3.5 w-3.5" />}>
                    <input type="text" required value={formNama} onChange={e => setFormNama(e.target.value)} placeholder="Nama Lengkap Pasien" className={inputCls} />
                  </FieldWrapper>
                </div>
                <div>
                  <FieldLabel>No. Rekam Medis <span className="text-rose-400">*</span></FieldLabel>
                  <FieldWrapper icon={<Hash className="h-3.5 w-3.5" />}>
                    <input type="text" required value={formNoRm} onChange={e => setFormNoRm(e.target.value)} placeholder="Contoh: RM-123456" className={inputCls} />
                  </FieldWrapper>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Tanggal Lahir</FieldLabel>
                    <FieldWrapper icon={<Calendar className="h-3.5 w-3.5" />}>
                      <input type="date" value={formTanggalLahir} onChange={e => { setFormTanggalLahir(e.target.value); if (e.target.value && calculateAge) setFormUmur(calculateAge(e.target.value)); }} className={inputCls} />
                    </FieldWrapper>
                  </div>
                  <div>
                    <FieldLabel>Umur (Tahun)</FieldLabel>
                    <FieldWrapper icon={<User className="h-3.5 w-3.5" />}>
                      <input type="number" value={formUmur} onChange={e => setFormUmur(e.target.value)} placeholder="Otomatis / Manual" className={inputCls} />
                    </FieldWrapper>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Jenis Kelamin</FieldLabel>
                    <FieldWrapper icon={<Users className="h-3.5 w-3.5" />}>
                      <select value={formJenisKelamin} onChange={e => setFormJenisKelamin(e.target.value)} className={selectCls}>
                        <option value="">Pilih Jenis Kelamin</option>
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </FieldWrapper>
                  </div>
                  <div>
                    <FieldLabel>Asal Pasien</FieldLabel>
                    <FieldWrapper icon={<Building2 className="h-3.5 w-3.5" />}>
                      <input type="text" value={formAsalPasien || ""} onChange={e => setFormAsalPasien && setFormAsalPasien(e.target.value)} placeholder="Contoh: IGD, KB-PADMA, RAJAL" className={inputCls} />
                    </FieldWrapper>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Informasi Rawat Inap ── */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className={`text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full ${isAdd ? "bg-emerald-50 text-emerald-600" : "bg-teal-50 text-teal-700"}`}>Informasi Rawat Inap</span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
              <div className="space-y-3">
                {/* Bangsal */}
                {setFormWardId && formWardId !== undefined && (
                  <div>
                    <FieldLabel>Bangsal Penempatan <span className="text-rose-400">*</span></FieldLabel>
                    <FieldWrapper icon={<Building2 className="h-3.5 w-3.5" />}>
                      <select required value={formWardId} onChange={e => { setFormWardId!(e.target.value); if (setFormIdKamar) setFormIdKamar(""); if (setFormNoBed) setFormNoBed(""); }} className={selectCls}>
                        <option value="" disabled>Pilih Bangsal</option>
                        {wards.filter(w => isAdd ? w.status_aktif : true).map(w => (
                          <option key={w.id} value={w.id}>{w.nama_bangsal}</option>
                        ))}
                      </select>
                    </FieldWrapper>
                  </div>
                )}

                {/* Kamar & Bed — tampilkan jika ada rooms */}
                {rooms && rooms.length > 0 && setFormIdKamar && setFormNoBed && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <FieldLabel>Kamar <span className="text-slate-300 normal-case font-normal">(auto jika kosong)</span></FieldLabel>
                      <FieldWrapper icon={<Building2 className="h-3.5 w-3.5" />}>
                        <select value={formIdKamar || ""} onChange={e => { setFormIdKamar(e.target.value); setFormNoBed(""); }} className={selectCls}>
                          <option value="">Otomatis</option>
                          {rooms.map(r => {
                            const hasSubs = r.sub_rooms && r.sub_rooms.length > 0;
                            const label = hasSubs
                              ? `${r.nama_kamar} (${r.sub_rooms.map((s: any) => `${s.nama_sub}: ${s.kapasitas_bed} TT`).join(', ')})`
                              : `${r.nama_kamar} (${r.patients.filter((p: any) => p.status === "Dirawat").length}/${r.kapasitas_bed} TT)`;
                            return <option key={r.id} value={r.id}>{label}</option>;
                          })}
                        </select>
                      </FieldWrapper>
                    </div>
                    <div>
                      <FieldLabel>No. Bed <span className="text-slate-300 normal-case font-normal">(auto jika kosong)</span></FieldLabel>
                      <FieldWrapper icon={<Bed className="h-3.5 w-3.5" />}>
                        <select value={formNoBed || ""} onChange={e => setFormNoBed(e.target.value)} disabled={!formIdKamar} className={`${selectCls} disabled:opacity-50`}>
                          <option value="">Otomatis</option>
                          {availableBeds.map(b => (
                            <option key={b.bedNum} value={b.bedNum}>
                              Bed {b.bedNum}{b.subNama ? ` — ${b.subNama}` : ""}
                            </option>
                          ))}
                        </select>
                      </FieldWrapper>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Tanggal Masuk <span className="text-rose-400">*</span></FieldLabel>
                    <FieldWrapper icon={<Calendar className="h-3.5 w-3.5" />}>
                      <input type="date" required value={formTanggalMasuk} onChange={e => setFormTanggalMasuk(e.target.value)} className={inputCls} />
                    </FieldWrapper>
                  </div>
                  <div>
                    <FieldLabel>Tanggal Keluar</FieldLabel>
                    <FieldWrapper icon={<Calendar className="h-3.5 w-3.5" />}>
                      <input type="date" value={formTanggalKeluar} onChange={e => setFormTanggalKeluar(e.target.value)} className={inputCls} />
                    </FieldWrapper>
                  </div>
                </div>

                <div>
                  <FieldLabel>Diagnosa Masuk</FieldLabel>
                  <FieldWrapper icon={<Stethoscope className="h-3.5 w-3.5" />}>
                    <input type="text" value={formDiagnosa} onChange={e => setFormDiagnosa(e.target.value)} placeholder="Contoh: Dyspepsia, GEA, Febris" className={inputCls} />
                  </FieldWrapper>
                </div>

                <div>
                  <FieldLabel>Dokter DPJP</FieldLabel>
                  <FieldWrapper icon={<User className="h-3.5 w-3.5" />}>
                    <input type="text" value={formDokterDpjp} onChange={e => setFormDokterDpjp(e.target.value)} placeholder="Contoh: Dr. Ahmad Yani, Sp.PD" className={inputCls} />
                  </FieldWrapper>
                </div>


              </div>
            </div>

            {/* ── Penjaminan & Catatan ── */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <span className={`text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full ${isAdd ? "bg-emerald-50 text-emerald-600" : "bg-teal-50 text-teal-700"}`}>Penjaminan & Catatan</span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
              <div>
                <FieldLabel>Penjaminan <span className="text-rose-400">*</span></FieldLabel>
                <div className="flex gap-2">
                  {[
                    { val: "BPJS", label: "BPJS", color: "blue" },
                    { val: "Asuransi", label: "Asuransi", color: "purple" },
                    { val: "Umum", label: "Umum", color: "slate" },
                  ].map(opt => (
                    <button key={opt.val} type="button" onClick={() => setFormCaraBayar(opt.val)}
                      className={`flex-1 py-2 px-2 rounded-xl text-[10px] font-bold border transition active:scale-95 cursor-pointer ${formCaraBayar === opt.val
                          ? opt.color === "blue" ? "bg-blue-500 text-white border-blue-500 shadow-md shadow-blue-500/25"
                            : opt.color === "purple" ? "bg-purple-500 text-white border-purple-500 shadow-md shadow-purple-500/25"
                              : "bg-slate-700 text-white border-slate-700 shadow-md shadow-slate-500/25"
                          : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel>Limit Asuransi</FieldLabel>
                  <FieldWrapper icon={<Hash className="h-3.5 w-3.5" />}>
                    <input type="text" value={formLimitAsuransi || ""} onChange={e => setFormLimitAsuransi && setFormLimitAsuransi(e.target.value)} placeholder="Contoh: PLAN 1.5 JT" className={inputCls} />
                  </FieldWrapper>
                </div>
                <div>
                  <FieldLabel>Hak Kelas</FieldLabel>
                  <FieldWrapper icon={<Building2 className="h-3.5 w-3.5" />}>
                    <input type="text" value={formHakKelas || ""} onChange={e => setFormHakKelas && setFormHakKelas(e.target.value)} placeholder="Contoh: KELAS 1" className={inputCls} />
                  </FieldWrapper>
                </div>
              </div>

              <div>
                <FieldLabel>Rencana Pemulangan</FieldLabel>
                <FieldWrapper icon={<Calendar className="h-3.5 w-3.5" />}>
                  <input type="text" value={formRencanaPulang || ""} onChange={e => setFormRencanaPulang && setFormRencanaPulang(e.target.value)} placeholder="Contoh: 21/07/2026 (EVANG) / Dalam Perawatan" className={inputCls} />
                </FieldWrapper>
              </div>

              <div>
                <FieldLabel>Catatan Tambahan Pasien (Notes)</FieldLabel>
                <textarea
                  rows={2}
                  value={formCatatan || ""}
                  onChange={e => setFormCatatan && setFormCatatan(e.target.value)}
                  placeholder="Tambahkan catatan khusus pasien di sini (misal: Alergi obat, instruksi khusus perawat, catatan jaminan)..."
                  className="w-full p-3 bg-white border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition placeholder:text-slate-300 resize-none"
                />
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

          {/* Footer */}
          <div className="sticky bottom-0 flex-shrink-0 px-6 py-4 bg-white border-t border-slate-100 flex gap-3">
            <button type="button" disabled={formLoading} onClick={onClose} className="flex-1 py-2.5 px-4 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold transition active:scale-95 disabled:opacity-50 cursor-pointer">
              Batal
            </button>
            <button type="submit" disabled={formLoading} className={`flex-1 py-2.5 px-4 text-white rounded-xl text-xs font-bold shadow-lg transition active:scale-95 disabled:opacity-80 flex items-center justify-center gap-2 cursor-pointer ${isAdd ? "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-emerald-500/25" : "bg-gradient-to-r from-teal-600 to-green-700 hover:from-teal-700 hover:to-green-800 shadow-teal-600/25"}`}>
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
