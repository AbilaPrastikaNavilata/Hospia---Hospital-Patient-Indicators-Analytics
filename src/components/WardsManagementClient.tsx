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
  Search
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { Toast, ToastType } from "./Toast";

interface Ward {
  id: string;
  nama_bangsal: string;
  jumlah_tempat_tidur: number;
  kelas: string;
  status_aktif: boolean;
  createdBy?: { username: string };
  updatedBy?: { username: string };
}

export default function WardsManagementClient() {
  const { data: session } = useSession();
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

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
  const [formTt, setFormTt] = useState("");
  const [formKelas, setFormKelas] = useState("");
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
    setFormTt("");
    setFormKelas("Kelas 1");
    setFormStatusAktif(true);
    setFormError("");
    setIsAddOpen(true);
  };

  const handleOpenEdit = (w: Ward) => {
    setSelectedWard(w);
    setFormNama(w.nama_bangsal);
    setFormTt(w.jumlah_tempat_tidur.toString());
    setFormKelas(w.kelas);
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
          jumlah_tempat_tidur: formTt,
          kelas: formKelas,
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
          jumlah_tempat_tidur: formTt,
          kelas: formKelas,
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

  // Filter wards based on search string locally
  const filteredWards = wards.filter(w =>
    w.nama_bangsal.toLowerCase().includes(search.toLowerCase()) ||
    w.kelas.toLowerCase().includes(search.toLowerCase())
  );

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

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/10 transition duration-150 w-full sm:w-auto justify-center"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Bangsal Baru</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <input
            type="text"
            placeholder="Cari nama bangsal atau kelas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>

        <div className="text-xs font-bold text-slate-500">
          Total: {filteredWards.length} Bangsal aktif/nonaktif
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
                  <th className="py-3 px-5">Nama Bangsal</th>
                  <th className="py-3 px-5">Kelas</th>
                  <th className="py-3 px-5">Kapasitas Tempat Tidur (TT)</th>
                  <th className="py-3 px-5">Status Aktif</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredWards.map((ward) => (
                  <tr key={ward.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-slate-800">
                      <Link href={`/dashboard/wards/${ward.id}`} className="hover:text-emerald-600 transition-colors">
                        {ward.nama_bangsal}
                      </Link>
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-600">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-500 text-[10px]">
                        {ward.kelas}
                      </span>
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
                      <button
                        onClick={() => handleOpenEdit(ward)}
                        className="p-1.5 bg-slate-50 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition"
                        title="Edit Bangsal"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => confirmDeleteWard(ward.id, ward.nama_bangsal)}
                        className="p-1.5 bg-slate-50 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200/60 transition"
                        title="Hapus Bangsal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-zoomIn">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-800">Tambah Bangsal Baru</h3>
              <button onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">Tutup</button>
            </div>
            
            <form onSubmit={handleAddWard} className="p-5 space-y-4 text-xs font-medium">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Nama Bangsal</label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="Contoh: Padma, Kamala, Isolasi"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Kelas Bangsal</label>
                  <select
                    required
                    value={formKelas}
                    onChange={(e) => setFormKelas(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  >
                    <option value="VVIP">VVIP</option>
                    <option value="VIP">VIP</option>
                    <option value="Kelas 1">Kelas 1</option>
                    <option value="Kelas 2">Kelas 2</option>
                    <option value="Kelas 3">Kelas 3</option>
                    <option value="Isolasi">Isolasi</option>
                    <option value="ICU">ICU</option>
                    <option value="NICU">NICU</option>
                    <option value="PICU">PICU</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Kapasitas Tempat Tidur (TT)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formTt}
                    onChange={(e) => setFormTt(e.target.value)}
                    placeholder="Contoh: 20"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="status_aktif"
                  checked={formStatusAktif}
                  onChange={(e) => setFormStatusAktif(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="status_aktif" className="text-slate-600 select-none">Bangsal Aktif (Bisa Menerima Pasien)</label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-md shadow-emerald-600/10 flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-zoomIn">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-800">Edit Data Bangsal</h3>
              <button onClick={() => setIsEditOpen(false)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">Tutup</button>
            </div>
            
            <form onSubmit={handleEditWard} className="p-5 space-y-4 text-xs font-medium">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Nama Bangsal</label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Kelas Bangsal</label>
                  <select
                    required
                    value={formKelas}
                    onChange={(e) => setFormKelas(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-850 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  >
                    <option value="VVIP">VVIP</option>
                    <option value="VIP">VIP</option>
                    <option value="Kelas 1">Kelas 1</option>
                    <option value="Kelas 2">Kelas 2</option>
                    <option value="Kelas 3">Kelas 3</option>
                    <option value="Isolasi">Isolasi</option>
                    <option value="ICU">ICU</option>
                    <option value="NICU">NICU</option>
                    <option value="PICU">PICU</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Kapasitas Tempat Tidur (TT)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formTt}
                    onChange={(e) => setFormTt(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="status_aktif_edit"
                  checked={formStatusAktif}
                  onChange={(e) => setFormStatusAktif(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="status_aktif_edit" className="text-slate-600 select-none">Bangsal Aktif (Bisa Menerima Pasien)</label>
              </div>

              {/* Audit logs display */}
              <div className="p-3 bg-slate-50 border border-slate-200/40 rounded-xl space-y-1.5 text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                {selectedWard.createdBy && (
                  <p>Dibuat oleh: <span className="text-slate-600">{selectedWard.createdBy.username}</span></p>
                )}
                {selectedWard.updatedBy && (
                  <p>Terakhir diupdate oleh: <span className="text-slate-600">{selectedWard.updatedBy.username}</span></p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-md shadow-emerald-600/10 flex items-center gap-1.5"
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
