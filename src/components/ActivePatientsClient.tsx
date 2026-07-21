"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  Building2,
  Loader2,
  AlertCircle,
  Calendar,
  X,
  CheckCircle,
  Bed,
  User,
  Hash,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { Toast, ToastType } from "./Toast";

interface Ward {
  id: string;
  nama_bangsal: string;
  kelas: string;
  gedung?: string;
}

interface Room {
  id: string;
  nama_kamar: string;
}

interface Patient {
  id: string;
  nama: string;
  no_rm: string;
  id_bangsal: string;
  id_kamar?: string | null;
  no_bed?: number | null;
  tanggal_masuk: string;
  tanggal_keluar: string | null;
  status: string;
  dokter_dpjp: string | null;
  diagnosa?: string | null;
  cara_bayar?: string | null;
  jenis_kelamin?: string | null;
  umur?: number | null;
  ward?: { nama_bangsal: string; kelas: string };
  room?: { nama_kamar: string } | null;
}

export default function ActivePatientsClient() {
  const { data: session } = useSession();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter state
  const [search, setSearch] = useState("");
  const [selectedWard, setSelectedWard] = useState("");

  // Modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [formTanggalKeluar, setFormTanggalKeluar] = useState("");
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ show: boolean; message: string; type: ToastType }>({
    show: false, message: "", type: "success",
  });
  const showToast = (message: string, type: ToastType = "success") => setToast({ show: true, message, type });

  useEffect(() => { fetchData(); }, [search, selectedWard]);

  const fetchData = async () => {
    setLoading(true); setError("");
    try {
      const [wardRes, patientRes] = await Promise.all([
        fetch("/api/wards"),
        fetch(`/api/patients?status=Dirawat${search ? `&search=${encodeURIComponent(search)}` : ""}${selectedWard ? `&wardId=${selectedWard}` : ""}`),
      ]);
      if (wardRes.ok) setWards(await wardRes.json());
      if (!patientRes.ok) throw new Error("Gagal memuat data pasien");
      setPatients(await patientRes.json());
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (p: Patient) => {
    setSelectedPatient(p);
    setFormTanggalKeluar(p.tanggal_keluar ? new Date(p.tanggal_keluar).toISOString().split("T")[0] : "");
    setFormError("");
    setIsEditOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    setFormError(""); setFormLoading(true);
    try {
      const res = await fetch(`/api/patients/${selectedPatient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tanggal_keluar: formTanggalKeluar || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal update");
      setIsEditOpen(false);
      showToast(`Pasien ${selectedPatient.nama} berhasil diupdate`);
      fetchData();
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">Pasien Aktif</h1>
          <p className="text-xs text-slate-400 mt-1">Daftar pasien yang sedang dirawat. Anda dapat mengubah tanggal keluar pasien.</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl">
          <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-xs font-bold text-emerald-700">{patients.length} Pasien Dirawat</span>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <input
            type="text"
            placeholder="Cari nama atau No. RM..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>
        <div className="relative w-full sm:w-48">
          <select
            value={selectedWard}
            onChange={e => setSelectedWard(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl focus:outline-none focus:border-emerald-500 appearance-none cursor-pointer"
          >
            <option value="">Semua Bangsal</option>
            {wards.map(w => <option key={w.id} value={w.id}>[{w.gedung || "G1"}] {w.nama_bangsal}</option>)}
          </select>
          <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-64 flex items-center justify-center gap-2 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            <span className="text-xs font-medium">Memuat data pasien...</span>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 text-xs font-semibold">{error}</div>
        ) : patients.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium">Tidak ada pasien aktif.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-5">No. RM</th>
                  <th className="py-3 px-5">Nama / Diagnosa</th>
                  <th className="py-3 px-5">Umur / L-P</th>
                  <th className="py-3 px-5">Penjaminan</th>
                  <th className="py-3 px-5">Bangsal / Kamar</th>
                  <th className="py-3 px-5">Dokter DPJP</th>
                  <th className="py-3 px-5">Tgl. Masuk</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-slate-800">{p.no_rm}</td>
                    <td className="py-3.5 px-5 max-w-[200px]">
                      <div className="font-semibold text-slate-700 truncate" title={p.nama}>{p.nama}</div>
                      {p.diagnosa && <div className="text-[10px] text-rose-600 font-bold mt-0.5 truncate" title={p.diagnosa}>Dx: {p.diagnosa}</div>}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600">
                      <div>{p.umur ? `${p.umur} Thn` : "-"}</div>
                      {p.jenis_kelamin && <div className="text-[10px] text-slate-400">{p.jenis_kelamin}</div>}
                    </td>
                    <td className="py-3.5 px-5">
                      {p.cara_bayar === "BPJS" && <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-100">BPJS</span>}
                      {p.cara_bayar === "Asuransi" && <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-100">Asuransi</span>}
                      {p.cara_bayar === "Umum" && <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-50 text-slate-600 border border-slate-200">Umum</span>}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600">
                      <div>{p.ward?.nama_bangsal || "-"}</div>
                      {p.room && <div className="text-[10px] text-slate-400">{p.room.nama_kamar}{p.no_bed ? ` · Bed ${p.no_bed}` : ""}</div>}
                    </td>
                    <td className="py-3.5 px-5 text-slate-500">{p.dokter_dpjp || "-"}</td>
                    <td className="py-3.5 px-5 text-slate-500">{new Date(p.tanggal_masuk).toLocaleDateString("id-ID")}</td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg transition ml-auto"
                      >
                        <Calendar className="h-3 w-3" />
                        Tandai Keluar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Update Tanggal Keluar */}
      {isEditOpen && selectedPatient && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => { if (!formLoading) setIsEditOpen(false); }} />
          <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden" style={{ animation: "zoomIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)" }}>
            {/* Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-emerald-500 to-teal-500 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
                  <Calendar className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white">Tandai Pasien Keluar</h3>
                  <p className="text-[10px] text-white/70 mt-0.5">Isi tanggal keluar untuk memulangkan pasien</p>
                </div>
              </div>
              <button onClick={() => setIsEditOpen(false)} disabled={formLoading} className="w-8 h-8 bg-white/20 hover:bg-white/30 text-white rounded-xl flex items-center justify-center transition cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2 text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0" /><span>{formError}</span>
                </div>
              )}

              {/* Info pasien */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 text-slate-600">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-bold text-slate-800">{selectedPatient.nama}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-500">
                  <Hash className="h-3.5 w-3.5 text-slate-400" />
                  <span>{selectedPatient.no_rm}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-500">
                  <Bed className="h-3.5 w-3.5 text-slate-400" />
                  <span>{selectedPatient.ward?.nama_bangsal}{selectedPatient.room ? ` · ${selectedPatient.room.nama_kamar}` : ""}{selectedPatient.no_bed ? ` · Bed ${selectedPatient.no_bed}` : ""}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <span>Masuk: {new Date(selectedPatient.tanggal_masuk).toLocaleDateString("id-ID")}</span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Tanggal Keluar <span className="text-slate-300 normal-case font-normal">(kosongkan untuk batalkan)</span>
                </label>
                <input
                  type="date"
                  value={formTanggalKeluar}
                  onChange={e => setFormTanggalKeluar(e.target.value)}
                  min={new Date(selectedPatient.tanggal_masuk).toISOString().split("T")[0]}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" disabled={formLoading} onClick={() => setIsEditOpen(false)} className="flex-1 py-2.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold transition cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={formLoading} className="flex-1 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-500/25 transition disabled:opacity-80 flex items-center justify-center gap-2 cursor-pointer">
                  {formLoading ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /><span>Menyimpan...</span></> : <span>{formTanggalKeluar ? "Tandai Keluar" : "Batalkan Keluar"}</span>}
                </button>
              </div>
            </form>
          </div>
          <style>{`@keyframes zoomIn { from { transform: scale(0.92); opacity: 0; } to { transform: scale(1); opacity: 1; } }`}</style>
        </div>,
        document.body
      )}

      <Toast show={toast.show} message={toast.message} type={toast.type} onClose={() => setToast(p => ({ ...p, show: false }))} />
    </div>
  );
}
