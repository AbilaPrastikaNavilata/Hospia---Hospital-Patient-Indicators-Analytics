"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Search,
  Edit2,
  Trash2,
  AlertCircle,
  Loader2,
  Clock,
  Printer,
  Calendar,
  Building2,
  Tag,
  UserCheck,
  FileSpreadsheet,
  FileText
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { Toast, ToastType } from "./Toast";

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
  umur?: number | null;
  tanggal_lahir?: string | null;
  diagnosa?: string | null;
  cara_bayar?: string | null;
  asal_pasien?: string | null;
  limit_asuransi?: string | null;
  hak_kelas?: string | null;
  rencana_pulang?: string | null;
  catatan?: string | null;
  ward?: {
    nama_bangsal: string;
    kelas: string;
  };
  room?: {
    nama_kamar: string;
  } | null;
  createdBy?: { username: string };
  updatedBy?: { username: string };
}

interface Ward {
  id: string;
  nama_bangsal: string;
  kelas: string;
  gedung?: string;
  status_aktif: boolean;
}

export default function PatientsHistoryClient() {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "admin";
  const [patients, setPatients] = useState<Patient[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Filters state
  const [search, setSearch] = useState("");
  const [selectedWard, setSelectedWard] = useState("");

  // Modals state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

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
  const [formNoRm, setFormNoRm] = useState("");
  const [formIdBangsal, setFormIdBangsal] = useState("");
  const [formTanggalMasuk, setFormTanggalMasuk] = useState("");
  const [formTanggalKeluar, setFormTanggalKeluar] = useState("");
  const [formDokterDpjp, setFormDokterDpjp] = useState("");
  const [formUmur, setFormUmur] = useState("");
  const [formTanggalLahir, setFormTanggalLahir] = useState("");
  const [formDiagnosa, setFormDiagnosa] = useState("");
  const [formCaraBayar, setFormCaraBayar] = useState("Umum");
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      // 1. Fetch Wards list
      const wardRes = await fetch(`/api/wards`);
      if (wardRes.ok) {
        const wardsList = await wardRes.json();
        setWards(wardsList);
      }

      // 2. Fetch Discharged Patients (status=Keluar)
      const patientRes = await fetch(`/api/patients?status=Keluar`);
      if (!patientRes.ok) throw new Error("Gagal mengambil data riwayat pasien");
      const patientsList: Patient[] = await patientRes.json();
      setPatients(patientsList);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan koneksi");
    } finally {
      setLoading(false);
    }
  };

  const calculateAge = (birthDateString: string) => {
    if (!birthDateString) return "";
    const today = new Date();
    const birthDate = new Date(birthDateString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? age.toString() : "";
  };

  const handleOpenEdit = (p: Patient) => {
    setSelectedPatient(p);
    setFormNama(p.nama);
    setFormNoRm(p.no_rm);
    setFormIdBangsal(p.id_bangsal);
    setFormTanggalMasuk(new Date(p.tanggal_masuk).toISOString().split("T")[0]);
    setFormTanggalKeluar(p.tanggal_keluar ? new Date(p.tanggal_keluar).toISOString().split("T")[0] : "");
    setFormDokterDpjp(p.dokter_dpjp || "");
    setFormUmur(p.umur ? p.umur.toString() : "");
    setFormTanggalLahir(p.tanggal_lahir ? new Date(p.tanggal_lahir).toISOString().split("T")[0] : "");
    setFormDiagnosa(p.diagnosa || "");
    setFormCaraBayar(p.cara_bayar || "Umum");
    setFormError("");
    setIsEditOpen(true);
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
          id_bangsal: formIdBangsal,
          tanggal_masuk: formTanggalMasuk,
          tanggal_keluar: formTanggalKeluar || null,
          dokter_dpjp: formDokterDpjp || null,
          umur: formUmur ? parseInt(formUmur) : null,
          tanggal_lahir: formTanggalLahir || null,
          diagnosa: formDiagnosa || null,
          cara_bayar: formCaraBayar
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal memperbarui data pasien");

      setIsEditOpen(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDeletePatient = (id: string, name: string) => {
    setDeleteId(id);
    setDeleteName(name);
  };

  const handleDeletePatient = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);

    try {
      const res = await fetch(`/api/patients/${deleteId}`, {
        method: "DELETE"
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Gagal menghapus pasien");
      }

      showToast("Riwayat pasien berhasil dihapus secara permanen", "success");
      fetchData();
      setDeleteId(null);
    } catch (err: any) {
      showToast(err.message || "Gagal menghapus pasien", "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleCetakLaporan = () => {
    const doc = new jsPDF() as any;
    
    doc.setFillColor(16, 185, 129); // emerald-500
    doc.rect(0, 0, 210, 30, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("RIWAYAT PASIEN KELUAR RS (ARSIP GLOBAL)", 14, 18);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Daftar lengkap seluruh pasien rawat inap yang telah keluar/checkout", 14, 25);

    doc.setTextColor(15, 23, 42); // slate-900
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Laporan Riwayat Mantan Pasien", 14, 45);

    const headers = [["No. RM", "Nama Pasien", "Umur", "Bangsal", "Penjaminan", "Tgl. Masuk", "Tgl. Keluar", "Diagnosa", "DPJP"]];
    const rows = filteredPatients.map(p => [
      p.no_rm,
      p.nama,
      p.umur ? `${p.umur} Thn` : "-",
      p.ward ? `${p.ward.nama_bangsal} (${p.ward.kelas})` : "-",
      p.cara_bayar || "-",
      new Date(p.tanggal_masuk).toLocaleDateString("id-ID"),
      p.tanggal_keluar ? new Date(p.tanggal_keluar).toLocaleDateString("id-ID") : "-",
      p.diagnosa || "-",
      p.dokter_dpjp || "-"
    ]);

    autoTable(doc, {
      startY: 50,
      head: headers,
      body: rows,
      theme: "striped",
      headStyles: { fillColor: [5, 150, 105] },
      styles: { fontSize: 8 }
    });

    doc.save("Riwayat_Lengkap_Mantan_Pasien.pdf");
  };

  const handleExportExcel = () => {
    const headers = ["No. RM", "Nama Pasien", "Umur", "Tanggal Lahir", "Diagnosa", "Penjaminan", "Bangsal", "No. Kamar", "Tanggal Masuk", "Tanggal Keluar", "Dokter DPJP"];
    const rows = filteredPatients.map(p => [
      p.no_rm,
      p.nama,
      p.umur ? `${p.umur} Tahun` : "-",
      p.tanggal_lahir ? new Date(p.tanggal_lahir).toLocaleDateString("id-ID") : "-",
      p.diagnosa || "-",
      p.cara_bayar || "-",
      p.ward?.nama_bangsal || "-",
      p.room ? `${p.room.nama_kamar}${p.no_bed ? ` Bed ${p.no_bed}` : ""}` : "-",
      new Date(p.tanggal_masuk).toLocaleDateString("id-ID"),
      p.tanggal_keluar ? new Date(p.tanggal_keluar).toLocaleDateString("id-ID") : "-",
      p.dokter_dpjp || "-"
    ]);

    const worksheetData = [
      ["LAPORAN RIWAYAT PASIEN KELUAR (ARSIP GLOBAL)"],
      [`Tanggal Unduh: ${new Date().toLocaleString("id-ID")} WIB`],
      [],
      headers,
      ...rows
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Riwayat Pasien");
    
    XLSX.writeFile(workbook, "Riwayat_Pasien_Keluar.xlsx");
  };

  const filteredPatients = patients.filter((p) => {
    const matchesSearch = p.nama.toLowerCase().includes(search.toLowerCase()) || p.no_rm.toLowerCase().includes(search.toLowerCase());
    const matchesWard = selectedWard ? p.id_bangsal === selectedWard : true;
    return matchesSearch && matchesWard;
  });

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-slate-400 gap-2">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        <span>Memuat data riwayat pasien...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
            <Link href="/dashboard" className="hover:text-emerald-600">Dashboard</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-emerald-600">Riwayat Pasien</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 mt-2">
            Riwayat Pasien Keluar (Arsip Global)
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Data rekam riwayat seluruh mantan pasien dari semua kelas bangsal rumah sakit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <button
            onClick={handleCetakLaporan}
            className="flex items-center gap-2 py-2.5 px-4 bg-white border border-slate-200 hover:border-emerald-100 hover:bg-emerald-50/20 text-slate-700 hover:text-emerald-700 text-xs font-semibold rounded-xl shadow-sm transition duration-150 w-full sm:w-auto justify-center"
          >
            <FileText className="h-4 w-4" />
            <span>Download Laporan PDF</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/10 transition duration-150 w-full sm:w-auto justify-center"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Download Laporan Excel</span>
          </button>
        </div>
      </div>

      {/* Search & Ward Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        {/* Search */}
        <div className="relative md:col-span-2">
          <input
            type="text"
            placeholder="Cari berdasarkan nama atau No. RM..."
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
            {wards.map((w) => (
              <option key={w.id} value={w.id}>
                [{w.gedung || "Gedung 1"}] {w.nama_bangsal} ({w.kelas})
              </option>
            ))}
          </select>
          <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
        </div>

        {/* Total stats */}
        <div className="text-right text-xs font-bold text-slate-500 pr-2">
          Total: {filteredPatients.length} Pasien
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {error ? (
          <div className="p-6 text-center text-rose-600 text-xs font-semibold">
            {error}
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium">
            Tidak ada riwayat mantan pasien yang sesuai dengan pencarian/filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider">
                  <th className="py-3 px-5">No. RM</th>
                  <th className="py-3 px-5">Nama / Diagnosa</th>
                  <th className="py-3 px-5">Umur / Tgl. Lahir</th>
                  <th className="py-3 px-5">Penjaminan</th>
                  <th className="py-3 px-5">Bangsal / Kelas</th>
                  <th className="py-3 px-5">No. Kamar</th>
                  <th className="py-3 px-5">Tgl. Masuk</th>
                  <th className="py-3 px-5">Tgl. Keluar</th>
                  <th className="py-3 px-5">Dokter DPJP</th>
                  <th className="py-3 px-5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPatients.map((patient) => (
                  <tr key={patient.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-slate-800">
                      {patient.no_rm}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-700 max-w-[200px]">
                      <div className="truncate" title={patient.nama}>{patient.nama}</div>
                      {patient.diagnosa && (
                        <div className="text-[10px] text-rose-600 font-bold mt-0.5 truncate" title={patient.diagnosa}>Dx: {patient.diagnosa}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-600">
                      <div>{patient.umur ? `${patient.umur} Thn` : "-"}</div>
                      {patient.tanggal_lahir && (
                        <div className="text-[10px] text-slate-400 font-normal">
                          {new Date(patient.tanggal_lahir).toLocaleDateString("id-ID")}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-5">
                      {patient.cara_bayar === "BPJS" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                          BPJS
                        </span>
                      )}
                      {patient.cara_bayar === "Asuransi" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-100">
                          Asuransi
                        </span>
                      )}
                      {patient.cara_bayar === "Umum" && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-50 text-slate-700 border border-slate-200">
                          Umum
                        </span>
                      )}
                      {!patient.cara_bayar && <span className="text-slate-300 italic">-</span>}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-700">
                      {patient.ward ? (
                        <div>
                          <div>{patient.ward.nama_bangsal}</div>
                          <div className="text-[10px] text-slate-400 font-normal">Kelas: {patient.ward.kelas}</div>
                        </div>
                      ) : (
                        <span className="text-slate-300 italic">-</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 font-bold text-slate-700">
                      {patient.room
                        ? `${patient.room.nama_kamar}${patient.no_bed ? ` · Bed ${patient.no_bed}` : ""}`
                        : <span className="text-slate-300 italic">-</span>
                      }
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-slate-500">
                      {new Date(patient.tanggal_masuk).toLocaleDateString("id-ID")}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-rose-600">
                      {patient.tanggal_keluar ? new Date(patient.tanggal_keluar).toLocaleDateString("id-ID") : "-"}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-500">
                      {patient.dokter_dpjp || "-"}
                    </td>
                    <td className="py-3.5 px-5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <a
                          href={`/api/patients/${patient.id}/pdf`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 bg-slate-50 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition"
                          title="Download Berkas PDF Pasien (Lengkap)"
                        >
                          <FileText className="h-3.5 w-3.5 text-emerald-600" />
                        </a>
                        <button
                          onClick={() => handleOpenEdit(patient)}
                          className="p-1.5 bg-slate-50 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition"
                          title={isAdmin ? "Edit Riwayat Pasien" : "Update Tanggal Keluar"}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => confirmDeletePatient(patient.id, patient.nama)}
                            className="p-1.5 bg-slate-50 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200/60 transition"
                            title="Hapus Riwayat Pasien"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Patient Modal */}
      {isEditOpen && selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden animate-zoomIn">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-800">
                {isAdmin ? "Edit Riwayat Pasien" : "Update Tanggal Keluar"}
              </h3>
              <button onClick={() => setIsEditOpen(false)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">Tutup</button>
            </div>
            
            <form onSubmit={handleEditPatient} className="p-5 space-y-4 text-xs font-medium">
              {formError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Perawat: hanya bisa edit tanggal keluar */}
              {!isAdmin ? (
                <div>
                  <div className="p-3 bg-sky-50 border border-sky-100 rounded-xl text-xs text-sky-700 font-medium mb-3">
                    Sebagai perawat, Anda hanya dapat mengubah tanggal keluar pasien.
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 mb-3">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Pasien</p>
                    <p className="font-bold text-slate-800">{selectedPatient.nama}</p>
                    <p className="text-slate-500">{selectedPatient.no_rm}</p>
                  </div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">
                    Tanggal Keluar <span className="text-slate-400 normal-case font-normal">(kosongkan untuk Dirawat kembali)</span>
                  </label>
                  <input
                    type="date"
                    value={formTanggalKeluar}
                    onChange={(e) => setFormTanggalKeluar(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">No. Rekam Medis (RM)</label>
                    <input type="text" required value={formNoRm} onChange={(e) => setFormNoRm(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Bangsal Penempatan</label>
                    <select required value={formIdBangsal} onChange={(e) => setFormIdBangsal(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white cursor-pointer">
                      {wards.map((w) => (
                        <option key={w.id} value={w.id}>[{w.gedung || "Gedung 1"}] {w.nama_bangsal} ({w.kelas})</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tanggal Masuk</label>
                      <input type="date" required value={formTanggalMasuk} onChange={(e) => setFormTanggalMasuk(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tanggal Keluar (Hapus agar Dirawat kembali)</label>
                      <input type="date" value={formTanggalKeluar} onChange={(e) => setFormTanggalKeluar(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tanggal Lahir (Opsional)</label>
                      <input type="date" value={formTanggalLahir} onChange={(e) => { const dob = e.target.value; setFormTanggalLahir(dob); if (dob) setFormUmur(calculateAge(dob)); }} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Umur (Tahun)</label>
                      <input type="number" value={formUmur} onChange={(e) => setFormUmur(e.target.value)} placeholder="Contoh: 25" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Diagnosa Masuk (Opsional)</label>
                    <input type="text" value={formDiagnosa} onChange={(e) => setFormDiagnosa(e.target.value)} placeholder="Contoh: Dyspepsia, GEA, Febris" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Penjaminan</label>
                    <select required value={formCaraBayar} onChange={(e) => setFormCaraBayar(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white">
                      <option value="BPJS">BPJS Kesehatan</option>
                      <option value="Asuransi">Asuransi Swasta</option>
                      <option value="Umum">Umum / Mandiri</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Dokter DPJP (Opsional)</label>
                    <input type="text" value={formDokterDpjp} onChange={(e) => setFormDokterDpjp(e.target.value)} placeholder="Contoh: Dr. Ahmad Yani, Sp.PD" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white" />
                  </div>
                  {(selectedPatient.createdBy || selectedPatient.updatedBy) && (
                    <div className="p-3 bg-slate-50 border border-slate-200/40 rounded-xl space-y-1.5 text-[9px] text-slate-400 font-semibold uppercase tracking-wider">
                      {selectedPatient.createdBy && <p>Dibuat oleh: <span className="text-slate-600">{selectedPatient.createdBy.username}</span></p>}
                      {selectedPatient.updatedBy && <p>Terakhir diupdate oleh: <span className="text-slate-600">{selectedPatient.updatedBy.username}</span></p>}
                    </div>
                  )}
                </>
              )}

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
        onConfirm={handleDeletePatient}
        title="Hapus Riwayat Pasien"
        itemName={deleteName}
        message="Apakah Anda yakin ingin menghapus riwayat pasien ini secara permanen dari sistem? Tindakan ini tidak dapat dibatalkan."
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
