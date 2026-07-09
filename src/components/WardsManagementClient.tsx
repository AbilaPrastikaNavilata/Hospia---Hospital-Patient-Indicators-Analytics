"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  Loader2,
  CheckCircle,
  XCircle,
  Building2,
  Bed,
  Layers,
  Search,
  X,
  Pencil
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { Toast, ToastType } from "./Toast";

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

interface Ward {
  id: string;
  nama_bangsal: string;
  jumlah_tempat_tidur: number;
  kelas: string;
  gedung: string;
  status_aktif: boolean;
  createdBy?: { username: string };
  updatedBy?: { username: string };
}

export default function WardsManagementClient() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "admin";
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"semua" | "aktif" | "nonaktif">("semua");

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedWard, setSelectedWard] = useState<Ward | null>(null);

  // Delete modal & Toast states
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    type: ToastType;
  }>({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message: string, type: ToastType = "success") => {
    setToast({ show: true, message, type });
  };

  // Form states
  const [formNama, setFormNama] = useState("");
  const [formGedung, setFormGedung] = useState("Gedung 1");
  const [formStatusAktif, setFormStatusAktif] = useState(true);
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchWards();
  }, []);

  const fetchWards = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/wards");
      if (!res.ok) throw new Error("Gagal mengambil data bangsal");
      const data = await res.json();
      setWards(data);
    } catch (err: any) {
      setError(err.message || "Gagal memuat bangsal");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setFormNama("");
    setFormGedung("Gedung 1");
    setFormStatusAktif(true);
    setFormError("");
    setIsAddOpen(true);
  };

  const handleOpenEdit = (w: Ward) => {
    setSelectedWard(w);
    setFormNama(w.nama_bangsal);
    setFormGedung(w.gedung || "Gedung 1");
    setFormStatusAktif(w.status_aktif);
    setFormError("");
    setIsEditOpen(true);
  };

  const handleAddWard = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);

    try {
      const res = await fetch("/api/wards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_bangsal: formNama,
          kelas: formNama,
          gedung: formGedung,
          status_aktif: formStatusAktif
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal menyimpan data bangsal");

      setIsAddOpen(false);
      fetchWards();
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditWard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWard) return;
    setFormError("");
    setFormLoading(true);

    try {
      const res = await fetch(`/api/wards/${selectedWard.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_bangsal: formNama,
          kelas: formNama,
          gedung: formGedung,
          status_aktif: formStatusAktif
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal memperbarui data bangsal");

      setIsEditOpen(false);
      fetchWards();
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDeleteWard = (id: string, name: string) => {
    setDeleteId(id);
    setDeleteName(name);
  };

  const handleDeleteWard = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);

    try {
      const res = await fetch(`/api/wards/${deleteId}`, {
        method: "DELETE"
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Gagal menghapus bangsal");
      }

      showToast("Bangsal berhasil dihapus", "success");
      fetchWards();
      setDeleteId(null);
    } catch (err: any) {
      showToast(err.message || "Gagal menghapus bangsal", "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Filter wards based on search string and status locally
  const filteredWards = wards.filter(w => {
    const matchSearch =
      w.nama_bangsal.toLowerCase().includes(search.toLowerCase()) ||
      w.kelas.toLowerCase().includes(search.toLowerCase()) ||
      (w.gedung && w.gedung.toLowerCase().includes(search.toLowerCase()));
    const matchStatus =
      filterStatus === "semua" ? true :
      filterStatus === "aktif" ? w.status_aktif :
      !w.status_aktif;
    return matchSearch && matchStatus;
  }).sort((a, b) => {
    // Aktif di atas, non-aktif di bawah
    if (a.status_aktif === b.status_aktif) return 0;
    return a.status_aktif ? -1 : 1;
  });

  return (
    <div className="space-y-6">
      {/* Top Bar with actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Kelola Data Bangsal
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manajemen unit perawatan, jumlah tempat tidur (kapasitas bed), dan kelas bangsal.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/10 transition duration-150 w-full sm:w-auto justify-center"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Bangsal Baru</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-3 items-center">
        {/* Search — diperlebar */}
        <div className="relative flex-1 w-full">
          <input
            type="text"
            placeholder="Cari gedung, nama bangsal..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>

        {/* Filter Status + Count — di kanan */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {([
              { val: "semua",    label: "Semua" },
              { val: "aktif",    label: "Aktif" },
              { val: "nonaktif", label: "Non Aktif" },
            ] as const).map(opt => (
              <button
                key={opt.val}
                type="button"
                onClick={() => setFilterStatus(opt.val)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  filterStatus === opt.val
                    ? opt.val === "aktif"
                      ? "bg-emerald-600 text-white shadow-sm"
                      : opt.val === "nonaktif"
                      ? "bg-rose-500 text-white shadow-sm"
                      : "bg-white text-slate-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {opt.label}
                {opt.val !== "semua" && (
                  <span className={`ml-1 px-1 py-0.5 rounded text-[9px] ${
                    filterStatus === opt.val ? "bg-white/20" : "bg-slate-200"
                  }`}>
                    {opt.val === "aktif"
                      ? wards.filter(w => w.status_aktif).length
                      : wards.filter(w => !w.status_aktif).length
                    }
                  </span>
                )}
              </button>
            ))}
          </div>
          <span className="text-xs font-bold text-slate-400 whitespace-nowrap">
            {filteredWards.length} dari {wards.length} bangsal
          </span>
        </div>
      </div>

      {/* Main Wards Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-64 flex items-center justify-center text-slate-400 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            <span className="text-xs font-medium">Memuat data bangsal...</span>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 text-xs font-semibold">
            {error}
          </div>
        ) : filteredWards.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium">
            Tidak ada data bangsal ditemukan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider">
                  <th className="py-3 px-5">Gedung</th>
                  <th className="py-3 px-5">Nama Bangsal</th>
                  <th className="py-3 px-5">Kapasitas Tempat Tidur (TT)</th>
                  <th className="py-3 px-5">Status Aktif</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredWards.map((ward) => (
                  <tr key={ward.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-slate-500">
                      <span className="bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-lg border border-emerald-100 text-[10px] inline-flex items-center gap-1 font-bold">
                        <Building2 className="h-3 w-3" />
                        {ward.gedung || "Gedung 1"}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-bold text-slate-800">
                      <Link href={`/dashboard/wards/${ward.id}`} className="hover:text-emerald-600 transition-colors">
                        {ward.nama_bangsal}
                      </Link>
                    </td>
                    <td className="py-3.5 px-5 font-bold text-slate-700">
                      {ward.jumlah_tempat_tidur} TT
                    </td>
                    <td className="py-3.5 px-5">
                      {ward.status_aktif ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <CheckCircle className="h-3 w-3" />
                          <span>Aktif</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-semibold bg-rose-50 text-rose-700 border border-rose-100">
                          <XCircle className="h-3 w-3" />
                          <span>Nonaktif</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      {isAdmin && (
                        <button
                          onClick={() => handleOpenEdit(ward)}
                          className="p-1.5 bg-slate-50 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition"
                          title="Edit Bangsal"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          onClick={() => confirmDeleteWard(ward.id, ward.nama_bangsal)}
                          className="p-1.5 bg-slate-50 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200/60 transition"
                          title="Hapus Bangsal"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Ward Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => { if (!formLoading) setIsAddOpen(false); }}
          />

          {/* Slide-in Panel */}
          <div
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]"
            style={{ animation: "zoomIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
          >
            {/* Header Gradient */}
            <div className="flex-shrink-0 px-6 py-5 bg-gradient-to-r from-emerald-500 to-teal-500">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <Building2 className="h-4.5 w-4.5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-white tracking-tight">
                      Tambah Bangsal Baru
                    </h3>
                    <p className="text-[10px] text-white/70 font-medium mt-0.5">
                      Definisikan unit perawatan dan kapasitas tempat tidur baru
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsAddOpen(false)}
                  disabled={formLoading}
                  className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 text-white rounded-xl transition active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={handleAddWard} className="flex-1 overflow-y-auto">
              <div className="px-6 py-5 space-y-5">
                {formError && (
                  <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2 text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span className="font-medium">{formError}</span>
                  </div>
                )}

                {/* Section Info */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
                      Informasi Bangsal
                    </span>
                    <div className="flex-1 h-px bg-slate-100" />
                  </div>

                  <div className="space-y-4">
                    <div>
                      <FieldLabel>Gedung Penempatan <span className="text-rose-400">*</span></FieldLabel>
                      <FieldWrapper icon={<Building2 className="h-3.5 w-3.5" />}>
                        <select
                          required
                          value={formGedung}
                          onChange={(e) => setFormGedung(e.target.value)}
                          className={selectCls}
                        >
                          <option value="Gedung 1">Gedung 1</option>
                          <option value="Gedung 2">Gedung 2</option>
                        </select>
                      </FieldWrapper>
                    </div>

                    <div>
                      <FieldLabel>Nama Bangsal <span className="text-rose-400">*</span></FieldLabel>
                      <FieldWrapper icon={<Layers className="h-3.5 w-3.5" />}>
                        <input
                          type="text"
                          required
                          value={formNama}
                          onChange={(e) => setFormNama(e.target.value)}
                          placeholder="Contoh: ICU, NICU, Kelas 1, dll."
                          className={inputCls}
                        />
                      </FieldWrapper>
                    </div>
                  </div>
                </div>

                {/* Info note */}
                <div className="p-3 bg-sky-50 border border-sky-100 rounded-xl flex items-start gap-2 text-xs text-sky-700">
                  <Bed className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>Kamar dan tempat tidur dikonfigurasi di halaman detail bangsal setelah bangsal dibuat.</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="status_aktif"
                    checked={formStatusAktif}
                    onChange={(e) => setFormStatusAktif(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                  />
                  <label htmlFor="status_aktif" className="text-xs text-slate-600 select-none cursor-pointer font-medium">
                    Bangsal Aktif (Bisa Menerima Pasien)
                  </label>
                </div>
              </div>

              {/* Form Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  disabled={formLoading}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl font-bold text-xs transition duration-150 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md shadow-emerald-600/10 flex items-center gap-1.5 transition duration-150 cursor-pointer"
                >
                  {formLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Simpan Bangsal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Ward Modal */}
      {isEditOpen && selectedWard && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => { if (!formLoading) setIsEditOpen(false); }}
          />

          {/* Slide-in Panel */}
          <div
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]"
            style={{ animation: "zoomIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
          >
            {/* Header Gradient */}
            <div className="flex-shrink-0 px-6 py-5 bg-gradient-to-r from-teal-600 to-emerald-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <Pencil className="h-4.5 w-4.5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-white tracking-tight">
                      Edit Data Bangsal
                    </h3>
                    <p className="text-[10px] text-white/70 font-medium mt-0.5">
                      Perbarui informasi bangsal yang dipilih
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsEditOpen(false)}
                  disabled={formLoading}
                  className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 text-white rounded-xl transition active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={handleEditWard} className="flex-1 overflow-y-auto">
              <div className="px-6 py-5 space-y-5">
                {formError && (
                  <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2 text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span className="font-medium">{formError}</span>
                  </div>
                )}

                {/* Section Info */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
                      Informasi Bangsal
                    </span>
                    <div className="flex-1 h-px bg-slate-100" />
                  </div>

                  <div className="space-y-4">
                    <div>
                      <FieldLabel>Gedung Penempatan <span className="text-rose-400">*</span></FieldLabel>
                      <FieldWrapper icon={<Building2 className="h-3.5 w-3.5" />}>
                        <select
                          required
                          value={formGedung}
                          onChange={(e) => setFormGedung(e.target.value)}
                          className={selectCls}
                        >
                          <option value="Gedung 1">Gedung 1</option>
                          <option value="Gedung 2">Gedung 2</option>
                        </select>
                      </FieldWrapper>
                    </div>

                    <div>
                      <FieldLabel>Nama Bangsal <span className="text-rose-400">*</span></FieldLabel>
                      <FieldWrapper icon={<Layers className="h-3.5 w-3.5" />}>
                        <input
                          type="text"
                          required
                          value={formNama}
                          onChange={(e) => setFormNama(e.target.value)}
                          placeholder="Nama bangsal"
                          className={inputCls}
                        />
                      </FieldWrapper>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="status_aktif_edit"
                    checked={formStatusAktif}
                    onChange={(e) => setFormStatusAktif(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                  />
                  <label htmlFor="status_aktif_edit" className="text-xs text-slate-600 select-none cursor-pointer font-medium">
                    Bangsal Aktif (Bisa Menerima Pasien)
                  </label>
                </div>

                {/* Audit logs display */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5 text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                  {selectedWard.createdBy && (
                    <p>Dibuat oleh: <span className="text-slate-600">{selectedWard.createdBy.username}</span></p>
                  )}
                  {selectedWard.updatedBy && (
                    <p>Terakhir diupdate oleh: <span className="text-slate-600">{selectedWard.updatedBy.username}</span></p>
                  )}
                </div>
              </div>

              {/* Form Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  disabled={formLoading}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl font-bold text-xs transition duration-150 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md shadow-emerald-600/10 flex items-center gap-1.5 transition duration-150 cursor-pointer"
                >
                  {formLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDeleteWard}
        title="Hapus Data Bangsal"
        itemName={deleteName}
        message="Apakah Anda yakin ingin menghapus bangsal ini? Bangsal hanya bisa dihapus jika tidak ada pasien atau riwayat pasien di dalamnya. Tindakan ini tidak dapat dibatalkan."
        isLoading={deleteLoading}
      />

      {/* Toast Notification */}
      <Toast
        show={toast.show}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((prev) => ({ ...prev, show: false }))}
      />
    </div>
  );
}
