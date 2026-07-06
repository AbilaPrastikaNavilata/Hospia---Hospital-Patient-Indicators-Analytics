"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  AlertCircle,
  Loader2,
  Filter,
  CheckCircle,
  Clock,
  Building2,
  Tag,
  UserCheck
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";

interface Patient {
  id: string;
  nama: string;
  no_rm: string;
  id_bangsal: string;
  tanggal_masuk: string;
  tanggal_keluar: string | null;
  status: string;
  dokter_dpjp: string | null;
  tipe_kamar: string;
  ward?: { nama_bangsal: string; kelas: string };
  createdBy?: { username: string };
  updatedBy?: { username: string };
}

interface Ward {
  id: string;
  nama_bangsal: string;
  kelas: string;
  status_aktif: boolean;
}

export default function PatientsManagementClient() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") || "";

  const [patients, setPatients] = useState<Patient[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Search & Filter State
  const [search, setSearch] = useState(initialSearch);
  const [selectedWard, setSelectedWard] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

  // Form states
  const [formNama, setFormNama] = useState("");
  const [formNoRm, setFormNoRm] = useState("");
  const [formWardId, setFormWardId] = useState("");
  const [formTanggalMasuk, setFormTanggalMasuk] = useState("");
  const [formTanggalKeluar, setFormTanggalKeluar] = useState("");
  const [formDokterDpjp, setFormDokterDpjp] = useState("");
  const [formTipeKamar, setFormTipeKamar] = useState("Deluxe");
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchWards();
  }, []);

  useEffect(() => {
    const urlQuery = searchParams.get("search");
    if (urlQuery !== null && urlQuery !== search) {
      setSearch(urlQuery);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchPatients();
  }, [search, selectedWard, selectedStatus]);

  const fetchWards = async () => {
    try {
      const res = await fetch("/api/wards");
      if (res.ok) {
        const data = await res.json();
        setWards(data);
      }
    } catch (err) {
      console.error("Failed to load wards", err);
    }
  };

  const fetchPatients = async () => {
    setLoading(true);
    setError("");
    try {
      const queryParams = new URLSearchParams();
      if (search) queryParams.append("search", search);
      if (selectedWard) queryParams.append("wardId", selectedWard);
      if (selectedStatus) queryParams.append("status", selectedStatus);

      const res = await fetch(`/api/patients?${queryParams.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil data pasien");
      
      const data = await res.json();
      setPatients(data);
    } catch (err: any) {
      setError(err.message || "Gagal memuat pasien");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setFormNama("");
    setFormNoRm("");
    setFormWardId(wards.length > 0 ? wards[0].id : "");
    setFormTanggalMasuk(new Date().toISOString().split("T")[0]);
    setFormTanggalKeluar("");
    setFormDokterDpjp("");
    setFormTipeKamar("Deluxe");
    setFormError("");
    setIsAddOpen(true);
  };

  const handleOpenEdit = (p: Patient) => {
    setSelectedPatient(p);
    setFormNama(p.nama);
    setFormNoRm(p.no_rm);
    setFormWardId(p.id_bangsal);
    setFormTanggalMasuk(new Date(p.tanggal_masuk).toISOString().split("T")[0]);
    setFormTanggalKeluar(p.tanggal_keluar ? new Date(p.tanggal_keluar).toISOString().split("T")[0] : "");
    setFormDokterDpjp(p.dokter_dpjp || "");
    setFormTipeKamar(p.tipe_kamar || "Deluxe");
    setFormError("");
    setIsEditOpen(true);
  };

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);

    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: formNama,
          no_rm: formNoRm,
          id_bangsal: formWardId,
          tanggal_masuk: formTanggalMasuk,
          tanggal_keluar: formTanggalKeluar || null,
          dokter_dpjp: formDokterDpjp || null,
          tipe_kamar: formTipeKamar
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal menyimpan data pasien");

      setIsAddOpen(false);
      fetchPatients();
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    setFormError("");
    setFormLoading(true);

    try {
      const res = await fetch(`/api/patients/${selectedPatient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: formNama,
          no_rm: formNoRm,
          id_bangsal: formWardId,
          tanggal_masuk: formTanggalMasuk,
          tanggal_keluar: formTanggalKeluar || null,
          dokter_dpjp: formDokterDpjp || null,
          tipe_kamar: formTipeKamar
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal memperbarui data pasien");

      setIsEditOpen(false);
      fetchPatients();
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeletePatient = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus data pasien ini?")) return;

    try {
      const res = await fetch(`/api/patients/${id}`, {
        method: "DELETE"
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Gagal menghapus pasien");
      }

      fetchPatients();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar with actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Kelola Data Pasien
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manajemen pendaftaran, status rawat, dan histori pasien rawat inap RS.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/10 transition duration-150 w-full sm:w-auto justify-center"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Pasien Baru</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Cari nama atau No. RM..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>

        {/* Ward Filter */}
        <div className="relative">
          <select
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            className="appearance-none w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white cursor-pointer"
          >
            <option value="">Semua Bangsal</option>
            {wards.map(w => (
              <option key={w.id} value={w.id}>{w.nama_bangsal} ({w.kelas})</option>
            ))}
          </select>
          <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
        </div>

        {/* Status Filter */}
        <div className="relative">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="appearance-none w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white cursor-pointer"
          >
            <option value="">Semua Status</option>
            <option value="Dirawat">Dirawat</option>
            <option value="Keluar">Sudah Keluar</option>
          </select>
          <Tag className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
        </div>

        {/* Total stats */}
        <div className="text-right text-xs font-bold text-slate-500 pr-2">
          Total: {patients.length} Pasien ditemukan
        </div>
      </div>

      {/* Main Patients Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-64 flex items-center justify-center text-slate-400 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            <span className="text-xs font-medium">Memuat data pasien...</span>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 text-xs font-semibold">
            {error}
          </div>
        ) : patients.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium">
            Tidak ada data pasien yang cocok dengan filter pencarian.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider">
                  <th className="py-3 px-5">No. RM</th>
                  <th className="py-3 px-5">Nama Pasien</th>
                  <th className="py-3 px-5">Bangsal / Kelas</th>
                  <th className="py-3 px-5">Dokter DPJP</th>
                  <th className="py-3 px-5">Tipe Kamar</th>
                  <th className="py-3 px-5">Tgl. Masuk</th>
                  <th className="py-3 px-5">Tgl. Keluar</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((patient) => (
                  <tr key={patient.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-slate-800">
                      {patient.no_rm}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-700">
                      {patient.nama}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-600">
                      {patient.ward ? (
                        <div>
                          <span>{patient.ward.nama_bangsal}</span>
                          <span className="text-[10px] text-slate-400 ml-1.5 bg-slate-100 px-1.5 py-0.5 rounded font-normal">
                            {patient.ward.kelas}
                          </span>
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-500">
                      {patient.dokter_dpjp || <span className="text-slate-300 italic">-</span>}
                    </td>
                    <td className="py-3.5 px-5 font-bold text-slate-700">
                      {patient.tipe_kamar === "Suite" && <span className="text-purple-600">Suite</span>}
                      {patient.tipe_kamar === "Executive" && <span className="text-amber-600">Executive</span>}
                      {patient.tipe_kamar === "Deluxe" && <span className="text-emerald-600">Deluxe/VIP</span>}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-500">
                      {new Date(patient.tanggal_masuk).toLocaleDateString("id-ID")}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-500">
                      {patient.tanggal_keluar ? new Date(patient.tanggal_keluar).toLocaleDateString("id-ID") : "-"}
                    </td>
                    <td className="py-3.5 px-5">
                      {patient.status === "Dirawat" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <CheckCircle className="h-3 w-3" />
                          <span>Dirawat</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                          <Clock className="h-3 w-3" />
                          <span>Keluar</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(patient)}
                        className="p-1.5 bg-slate-50 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition"
                        title="Edit Pasien"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeletePatient(patient.id)}
                        className="p-1.5 bg-slate-50 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200/60 transition"
                        title="Hapus Pasien"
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

      {/* Add Patient Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-zoomIn">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-800">Tambah Pasien Baru</h3>
              <button onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">Tutup</button>
            </div>
            
            <form onSubmit={handleAddPatient} className="p-5 space-y-4 text-xs font-medium">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Nama Pasien</label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="Nama Lengkap Pasien"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">No. Rekam Medis (RM)</label>
                <input
                  type="text"
                  required
                  value={formNoRm}
                  onChange={(e) => setFormNoRm(e.target.value)}
                  placeholder="Contoh: RM-123456"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Bangsal Penempatan</label>
                <select
                  required
                  value={formWardId}
                  onChange={(e) => setFormWardId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-805 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="" disabled>Pilih Bangsal</option>
                  {wards.filter(w => w.status_aktif).map(w => (
                    <option key={w.id} value={w.id}>{w.nama_bangsal} ({w.kelas})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tanggal Masuk</label>
                  <input
                    type="date"
                    required
                    value={formTanggalMasuk}
                    onChange={(e) => setFormTanggalMasuk(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tanggal Keluar (Opsional)</label>
                  <input
                    type="date"
                    value={formTanggalKeluar}
                    onChange={(e) => setFormTanggalKeluar(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Dokter DPJP (Opsional)</label>
                  <input
                    type="text"
                    value={formDokterDpjp}
                    onChange={(e) => setFormDokterDpjp(e.target.value)}
                    placeholder="Contoh: Dr. Ahmad Yani, Sp.PD"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tipe Kamar</label>
                  <select
                    required
                    value={formTipeKamar}
                    onChange={(e) => setFormTipeKamar(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  >
                    <option value="Suite">Suite Room</option>
                    <option value="Executive">Executive</option>
                    <option value="Deluxe">Deluxe / VIP</option>
                  </select>
                </div>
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
                  <span>Simpan Pasien</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Patient Modal */}
      {isEditOpen && selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-zoomIn">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-800">Edit Data Pasien</h3>
              <button onClick={() => setIsEditOpen(false)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">Tutup</button>
            </div>
            
            <form onSubmit={handleEditPatient} className="p-5 space-y-4 text-xs font-medium">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Nama Pasien</label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">No. Rekam Medis (RM)</label>
                <input
                  type="text"
                  required
                  value={formNoRm}
                  onChange={(e) => setFormNoRm(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Bangsal Penempatan</label>
                <select
                  required
                  value={formWardId}
                  onChange={(e) => setFormWardId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                >
                  {wards.map(w => (
                    <option key={w.id} value={w.id}>{w.nama_bangsal} ({w.kelas})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tanggal Masuk</label>
                  <input
                    type="date"
                    required
                    value={formTanggalMasuk}
                    onChange={(e) => setFormTanggalMasuk(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tanggal Keluar (Opsional)</label>
                  <input
                    type="date"
                    value={formTanggalKeluar}
                    onChange={(e) => setFormTanggalKeluar(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Dokter DPJP (Opsional)</label>
                  <input
                    type="text"
                    value={formDokterDpjp}
                    onChange={(e) => setFormDokterDpjp(e.target.value)}
                    placeholder="Contoh: Dr. Ahmad Yani, Sp.PD"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tipe Kamar</label>
                  <select
                    required
                    value={formTipeKamar}
                    onChange={(e) => setFormTipeKamar(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  >
                    <option value="Suite">Suite Room</option>
                    <option value="Executive">Executive</option>
                    <option value="Deluxe">Deluxe / VIP</option>
                  </select>
                </div>
              </div>

              {/* Audit logs display */}
              <div className="p-3 bg-slate-50 border border-slate-200/40 rounded-xl space-y-1.5 text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                {selectedPatient.createdBy && (
                  <p>Dibuat oleh: <span className="text-slate-600">{selectedPatient.createdBy.username}</span></p>
                )}
                {selectedPatient.updatedBy && (
                  <p>Terakhir diupdate oleh: <span className="text-slate-600">{selectedPatient.updatedBy.username}</span></p>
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
    </div>
  );
}
