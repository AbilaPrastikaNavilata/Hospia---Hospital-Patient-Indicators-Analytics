"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Printer,
  Bed,
  DoorOpen,
  UserCheck,
  UserX,
  Search,
  ChevronRight,
  Edit2,
  Trash2,
  ArrowLeft,
  Calendar,
  AlertCircle,
  Loader2,
  CheckCircle,
  Clock,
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
  tanggal_masuk: string;
  tanggal_keluar: string | null;
  status: string;
  dokter_dpjp: string | null;
  tipe_kamar: string;
  createdBy?: { username: string };
  updatedBy?: { username: string };
  umur?: number | null;
  tanggal_lahir?: string | null;
  diagnosa?: string | null;
  cara_bayar?: string | null;
}

interface Ward {
  id: string;
  nama_bangsal: string;
  jumlah_tempat_tidur: number;
  kelas: string;
  status_aktif: boolean;
}

const getBORProgressColor = (bor: number) => {
  if (bor >= 60 && bor <= 85) return "bg-emerald-500";
  if (bor < 60) return "bg-amber-500";
  return "bg-rose-500";
};

const getBORTextColor = (bor: number) => {
  if (bor >= 60 && bor <= 85) return "text-emerald-600";
  if (bor < 60) return "text-amber-600";
  return "text-rose-600";
};

export default function WardDetailClient({ wardId }: { wardId: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [ward, setWard] = useState<Ward | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRoomType, setSelectedRoomType] = useState<"Suite" | "Executive" | "Deluxe">("Suite");
  
  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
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
  const [formTanggalMasuk, setFormTanggalMasuk] = useState("");
  const [formTanggalKeluar, setFormTanggalKeluar] = useState("");
  const [formDokterDpjp, setFormDokterDpjp] = useState("");
  const [formTipeKamar, setFormTipeKamar] = useState("Deluxe");
  const [formUmur, setFormUmur] = useState("");
  const [formTanggalLahir, setFormTanggalLahir] = useState("");
  const [formDiagnosa, setFormDiagnosa] = useState("");
  const [formCaraBayar, setFormCaraBayar] = useState("Umum");
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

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

  useEffect(() => {
    fetchData();
  }, [wardId]);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      // 1. Fetch Ward info
      const wardRes = await fetch(`/api/wards`);
      if (!wardRes.ok) throw new Error("Gagal mengambil data bangsal");
      const wardsList: Ward[] = await wardRes.json();
      const currentWard = wardsList.find(w => w.id === wardId);
      
      if (!currentWard) {
        throw new Error("Bangsal tidak ditemukan");
      }
      setWard(currentWard);

      // 2. Fetch Patients for this ward
      const patientRes = await fetch(`/api/patients?wardId=${wardId}`);
      if (!patientRes.ok) throw new Error("Gagal mengambil data pasien");
      const patientsList: Patient[] = await patientRes.json();
      setPatients(patientsList);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan koneksi");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setFormNama("");
    setFormNoRm("");
    setFormTanggalMasuk(new Date().toISOString().split("T")[0]);
    setFormTanggalKeluar("");
    setFormDokterDpjp("");
    setFormTipeKamar("Deluxe");
    setFormUmur("");
    setFormTanggalLahir("");
    setFormDiagnosa("");
    setFormCaraBayar("Umum");
    setFormError("");
    setIsAddOpen(true);
  };

  const handleOpenEdit = (p: Patient) => {
    setSelectedPatient(p);
    setFormNama(p.nama);
    setFormNoRm(p.no_rm);
    setFormTanggalMasuk(new Date(p.tanggal_masuk).toISOString().split("T")[0]);
    setFormTanggalKeluar(p.tanggal_keluar ? new Date(p.tanggal_keluar).toISOString().split("T")[0] : "");
    setFormDokterDpjp(p.dokter_dpjp || "");
    setFormTipeKamar(p.tipe_kamar || "Deluxe");
    setFormUmur(p.umur ? p.umur.toString() : "");
    setFormTanggalLahir(p.tanggal_lahir ? new Date(p.tanggal_lahir).toISOString().split("T")[0] : "");
    setFormDiagnosa(p.diagnosa || "");
    setFormCaraBayar(p.cara_bayar || "Umum");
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
          id_bangsal: wardId,
          tanggal_masuk: formTanggalMasuk,
          tanggal_keluar: formTanggalKeluar || null,
          dokter_dpjp: formDokterDpjp || null,
          tipe_kamar: formTipeKamar,
          umur: formUmur ? parseInt(formUmur) : null,
          tanggal_lahir: formTanggalLahir || null,
          diagnosa: formDiagnosa || null,
          cara_bayar: formCaraBayar
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal menyimpan data pasien");

      setIsAddOpen(false);
      fetchData();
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
          id_bangsal: wardId,
          tanggal_masuk: formTanggalMasuk,
          tanggal_keluar: formTanggalKeluar || null,
          dokter_dpjp: formDokterDpjp || null,
          tipe_kamar: formTipeKamar,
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

      showToast("Data pasien berhasil dihapus", "success");
      fetchData();
      setDeleteId(null);
    } catch (err: any) {
      showToast(err.message || "Gagal menghapus pasien", "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleCetakLaporan = () => {
    if (!ward) return;

    const doc = new jsPDF() as any;
    
    doc.setFillColor(16, 185, 129); // emerald-500
    doc.rect(0, 0, 210, 30, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text(`LAPORAN KEPASITAS BANGSAL: ${ward.nama_bangsal.toUpperCase()}`, 14, 18);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Kelas: ${ward.kelas} | Total Kapasitas Bed: ${ward.jumlah_tempat_tidur} TT`, 14, 25);

    doc.setTextColor(15, 23, 42); // slate-900
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Daftar Pasien Aktif & Riwayat Perawatan", 14, 45);

    const headers = [["No. RM", "Nama Pasien", "Umur", "Cara Bayar", "Tipe Kamar", "Tgl. Masuk", "Dokter DPJP", "Diagnosa"]];
    const rows = activePatients.map(p => [
      p.no_rm,
      p.nama,
      p.umur ? `${p.umur} Thn` : "-",
      p.cara_bayar || "-",
      p.tipe_kamar,
      new Date(p.tanggal_masuk).toLocaleDateString("id-ID"),
      p.dokter_dpjp || "-",
      p.diagnosa || "-"
    ]);

    autoTable(doc, {
      startY: 50,
      head: headers,
      body: rows,
      theme: "striped",
      headStyles: { fillColor: [5, 150, 105] },
      styles: { fontSize: 9 }
    });

    doc.save(`Laporan_Bangsal_${ward.nama_bangsal}.pdf`);
  };

  const handleExportExcel = () => {
    if (!ward) return;

    const headers = ["No. RM", "Nama Pasien", "Umur", "Tanggal Lahir", "Diagnosa", "Cara Bayar", "Tipe Kamar", "Tanggal Masuk", "Dokter DPJP"];
    const rows = activePatients.map(p => [
      p.no_rm,
      p.nama,
      p.umur ? `${p.umur} Tahun` : "-",
      p.tanggal_lahir ? new Date(p.tanggal_lahir).toLocaleDateString("id-ID") : "-",
      p.diagnosa || "-",
      p.cara_bayar || "-",
      p.tipe_kamar,
      new Date(p.tanggal_masuk).toLocaleDateString("id-ID"),
      p.dokter_dpjp || "-"
    ]);

    const worksheetData = [
      [`LAPORAN AKTIF BANGSAL: ${ward.nama_bangsal.toUpperCase()}`],
      [`Kelas: ${ward.kelas} | Total Bed: ${ward.jumlah_tempat_tidur} TT`],
      [`Tanggal Unduh: ${new Date().toLocaleString("id-ID")} WIB`],
      [],
      headers,
      ...rows
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Pasien Aktif");
    
    XLSX.writeFile(workbook, `Laporan_Aktif_Bangsal_${ward.nama_bangsal}.xlsx`);
  };

  // 1. Calculate general metrics
  const activePatients = patients.filter(p => p.status === "Dirawat");
  const totalBeds = ward?.jumlah_tempat_tidur || 0;
  const occupiedBeds = activePatients.length;
  const availableBeds = Math.max(0, totalBeds - occupiedBeds);
  const totalRooms = Math.ceil(totalBeds / 1.5); // Mock room count: say average 1.5 beds per room

  // 2. Room capacity partitioning based on standard ratios:
  // Suite: 10% of beds (min 2)
  // Executive: 20% of beds (min 5)
  // Deluxe: The rest
  const suiteBedsLimit = Math.max(2, Math.floor(totalBeds * 0.1));
  const execBedsLimit = Math.max(5, Math.floor(totalBeds * 0.2));
  const deluxeBedsLimit = Math.max(0, totalBeds - suiteBedsLimit - execBedsLimit);

  // Split active patients into rooms based on real tipe_kamar
  const activeSuitePatients = activePatients.filter(p => p.tipe_kamar === "Suite");
  const activeExecPatients = activePatients.filter(p => p.tipe_kamar === "Executive");
  const activeDeluxePatients = activePatients.filter(p => p.tipe_kamar === "Deluxe");

  // Compute room statistics
  const suiteOccupancy = Math.round((activeSuitePatients.length / suiteBedsLimit) * 100) || 0;
  const execOccupancy = Math.round((activeExecPatients.length / execBedsLimit) * 100) || 0;
  const deluxeOccupancy = Math.round((activeDeluxePatients.length / deluxeBedsLimit) * 100) || 0;

  // Filter patients listed in the table based on selected room type
  let filteredTablePatients: any[] = [];
  let currentRoomLimit = 0;
  let activeInRoom = 0;

  if (selectedRoomType === "Suite") {
    filteredTablePatients = activeSuitePatients;
    currentRoomLimit = suiteBedsLimit;
    activeInRoom = activeSuitePatients.length;
  } else if (selectedRoomType === "Executive") {
    filteredTablePatients = activeExecPatients;
    currentRoomLimit = execBedsLimit;
    activeInRoom = activeExecPatients.length;
  } else {
    filteredTablePatients = activeDeluxePatients;
    currentRoomLimit = deluxeBedsLimit;
    activeInRoom = activeDeluxePatients.length;
  }



  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center text-slate-400 gap-2">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
        <span>Memuat data bangsal...</span>
      </div>
    );
  }

  if (error || !ward) {
    return (
      <div className="bg-rose-50 border border-rose-100 p-6 rounded-2xl text-rose-700 space-y-4 max-w-md mx-auto mt-12 text-center">
        <AlertCircle className="h-10 w-10 text-rose-600 mx-auto" />
        <h3 className="font-extrabold text-lg">Error Memuat Bangsal</h3>
        <p className="text-sm">{error || "Bangsal tidak ditemukan."}</p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-rose-600 text-white py-2 px-4 rounded-xl shadow-md hover:bg-rose-700 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
            <Link href="/dashboard" className="hover:text-emerald-600">Dashboard</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-400">Bangsal</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-emerald-600">{ward.nama_bangsal}</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 mt-2">
            Detail Bangsal {ward.nama_bangsal}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monitoring ketersediaan unit dan tempat tidur secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <button
            onClick={handleCetakLaporan}
            className="flex items-center gap-2 py-2.5 px-3 bg-white border border-slate-200 hover:border-emerald-100 hover:bg-emerald-50/20 text-slate-700 hover:text-emerald-700 text-xs font-semibold rounded-xl shadow-sm transition duration-150 w-full sm:w-auto justify-center"
          >
            <FileText className="h-4 w-4" />
            <span>Download Laporan PDF</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 py-2.5 px-3 bg-white border border-slate-200 hover:border-emerald-100 hover:bg-emerald-50/20 text-slate-700 hover:text-emerald-700 text-xs font-semibold rounded-xl shadow-sm transition duration-150 w-full sm:w-auto justify-center"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Download Laporan Excel</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/10 transition duration-150 w-full sm:w-auto justify-center"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Pasien</span>
          </button>
        </div>
      </div>

      {/* Ward general metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Rooms Card */}
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-slate-50 p-2.5 rounded-lg text-slate-500">
            <DoorOpen className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Kamar</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-800">{totalRooms} Unit</span>
          </div>
        </div>

        {/* Total Beds Card */}
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-emerald-50 p-2.5 rounded-lg text-emerald-600">
            <Bed className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tempat Tidur</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-800">{totalBeds} TT</span>
          </div>
        </div>

        {/* Occupied Beds Card */}
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-amber-50 p-2.5 rounded-lg text-amber-600">
            <UserCheck className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Terisi</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-800">{occupiedBeds} Pasien</span>
          </div>
        </div>

        {/* Available Beds Card */}
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-teal-50 p-2.5 rounded-lg text-teal-600">
            <UserX className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tersedia</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-800">{availableBeds} Kosong</span>
          </div>
        </div>
      </div>

      {/* Room Type Capacity Grid */}
      <div className="space-y-4">
        <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
          Kapasitas Berdasarkan Tipe Kamar
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Suite Room Card */}
          <div
            onClick={() => setSelectedRoomType("Suite")}
            className={`cursor-pointer p-5 rounded-2xl border transition-all duration-200 ${
              selectedRoomType === "Suite"
                ? "bg-white border-emerald-500 shadow-md ring-2 ring-emerald-500/10"
                : "bg-white border-slate-100 shadow-sm hover:border-slate-300"
            }`}
          >
            <div className="flex justify-between items-center mb-4">
              <span className="font-bold text-sm text-slate-800 block">Suite Room</span>
              {selectedRoomType === "Suite" && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-100 text-emerald-800">
                  Terpilih
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Layanan Eksklusif</p>
            <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-semibold text-slate-700">
              <div className="bg-slate-50 p-2 rounded-lg text-center">
                <span className="text-slate-400 block text-[9px] font-medium mb-0.5">Jumlah Kamar</span>
                <span>{Math.ceil(suiteBedsLimit / 1.2)}</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg text-center">
                <span className="text-slate-400 block text-[9px] font-medium mb-0.5">Tempat Tidur</span>
                <span>{suiteBedsLimit}</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full ${getBORProgressColor(suiteOccupancy)}`}
                  style={{ width: `${suiteOccupancy}%` }}
                ></div>
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2">
                <span>Kapasitas Terisi</span>
                <span className="font-semibold">{suiteOccupancy}%</span>
              </div>
            </div>
          </div>

          {/* Executive Card */}
          <div
            onClick={() => setSelectedRoomType("Executive")}
            className={`cursor-pointer p-5 rounded-2xl border transition-all duration-200 ${
              selectedRoomType === "Executive"
                ? "bg-white border-emerald-500 shadow-md ring-2 ring-emerald-500/10"
                : "bg-white border-slate-100 shadow-sm hover:border-slate-300"
            }`}
          >
            <div className="flex justify-between items-center mb-4">
              <span className="font-bold text-sm text-slate-800 block">Executive</span>
              {selectedRoomType === "Executive" && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-100 text-emerald-800">
                  Terpilih
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Layanan Utama</p>
            <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-semibold text-slate-700">
              <div className="bg-slate-50 p-2 rounded-lg text-center">
                <span className="text-slate-400 block text-[9px] font-medium mb-0.5">Jumlah Kamar</span>
                <span>{Math.ceil(execBedsLimit / 1.5)}</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg text-center">
                <span className="text-slate-400 block text-[9px] font-medium mb-0.5">Tempat Tidur</span>
                <span>{execBedsLimit}</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full ${getBORProgressColor(execOccupancy)}`}
                  style={{ width: `${execOccupancy}%` }}
                ></div>
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2">
                <span>Kapasitas Terisi</span>
                <span className="font-semibold">{execOccupancy}%</span>
              </div>
            </div>
          </div>

          {/* Deluxe / VIP Card */}
          <div
            onClick={() => setSelectedRoomType("Deluxe")}
            className={`cursor-pointer p-5 rounded-2xl border transition-all duration-200 ${
              selectedRoomType === "Deluxe"
                ? "bg-white border-emerald-500 shadow-md ring-2 ring-emerald-500/10"
                : "bg-white border-slate-100 shadow-sm hover:border-slate-300"
            }`}
          >
            <div className="flex justify-between items-center mb-4">
              <span className="font-bold text-sm text-slate-800 block">Deluxe/VIP</span>
              {selectedRoomType === "Deluxe" && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-100 text-emerald-800">
                  Terpilih
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400 font-medium">Standar Menengah</p>
            <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-semibold text-slate-700">
              <div className="bg-slate-50 p-2 rounded-lg text-center">
                <span className="text-slate-400 block text-[9px] font-medium mb-0.5">Jumlah Kamar</span>
                <span>{Math.ceil(deluxeBedsLimit / 2)}</span>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg text-center">
                <span className="text-slate-400 block text-[9px] font-medium mb-0.5">Tempat Tidur</span>
                <span>{deluxeBedsLimit}</span>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full ${getBORProgressColor(deluxeOccupancy)}`}
                  style={{ width: `${deluxeOccupancy}%` }}
                ></div>
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2">
                <span>Kapasitas Terisi</span>
                <span className="font-semibold">{deluxeOccupancy}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Patients Table Section */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Daftar Kamar - {selectedRoomType} Room
          </h2>
          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-50 text-slate-500 font-bold border border-slate-200/60">
            {activeInRoom} / {currentRoomLimit} Bed Terisi
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider">
                <th className="py-3 px-5">No. Kamar</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5">Nama Pasien / RM</th>
                <th className="py-3 px-5">Umur / Tgl. Lahir</th>
                <th className="py-3 px-5">Cara Bayar</th>
                <th className="py-3 px-5">Dokter DPJP</th>
                <th className="py-3 px-5">Tgl. Masuk</th>
                <th className="py-3 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTablePatients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 font-medium">
                    Tidak ada pasien aktif di kelas kamar ini.
                  </td>
                </tr>
              ) : (
                filteredTablePatients.map((patient, index) => {
                  const roomNum = 100 + index + 1 + (selectedRoomType === "Executive" ? 10 : selectedRoomType === "Deluxe" ? 30 : 0);
                  
                  return (
                    <tr key={patient.id} className="hover:bg-slate-50/50 transition-colors duration-100">
                      <td className="py-3.5 px-5 font-bold text-slate-800">
                        {roomNum}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <CheckCircle className="h-3 w-3" />
                          <span>Terisi</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-700">
                        <div>{patient.nama}</div>
                        <div className="text-[10px] text-slate-400 font-normal">RM: {patient.no_rm}</div>
                        {patient.diagnosa && (
                          <div className="text-[10px] text-rose-600 font-bold mt-0.5">Dx: {patient.diagnosa}</div>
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
                      <td className="py-3.5 px-5 font-medium text-slate-500">
                        {patient.dokter_dpjp || <span className="text-slate-300 italic">-</span>}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-500">
                        {new Date(patient.tanggal_masuk).toLocaleDateString("id-ID")}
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
                          onClick={() => confirmDeletePatient(patient.id, patient.nama)}
                          className="p-1.5 bg-slate-50 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200/60 transition"
                          title="Hapus Pasien"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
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
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tanggal Lahir (Opsional)</label>
                  <input
                    type="date"
                    value={formTanggalLahir}
                    onChange={(e) => {
                      const dob = e.target.value;
                      setFormTanggalLahir(dob);
                      if (dob) {
                        setFormUmur(calculateAge(dob));
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Umur (Tahun - Opsional)</label>
                  <input
                    type="number"
                    value={formUmur}
                    onChange={(e) => setFormUmur(e.target.value)}
                    placeholder="Contoh: 25"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Diagnosa Masuk (Opsional)</label>
                <input
                  type="text"
                  value={formDiagnosa}
                  onChange={(e) => setFormDiagnosa(e.target.value)}
                  placeholder="Contoh: Dyspepsia, GEA, Febris"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tipe Pembayaran / Cara Bayar</label>
                <select
                  required
                  value={formCaraBayar}
                  onChange={(e) => setFormCaraBayar(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="BPJS">BPJS Kesehatan</option>
                  <option value="Asuransi">Asuransi Swasta</option>
                  <option value="Umum">Umum / Mandiri</option>
                </select>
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
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tanggal Lahir (Opsional)</label>
                  <input
                    type="date"
                    value={formTanggalLahir}
                    onChange={(e) => {
                      const dob = e.target.value;
                      setFormTanggalLahir(dob);
                      if (dob) {
                        setFormUmur(calculateAge(dob));
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Umur (Tahun - Opsional)</label>
                  <input
                    type="number"
                    value={formUmur}
                    onChange={(e) => setFormUmur(e.target.value)}
                    placeholder="Contoh: 25"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Diagnosa Masuk (Opsional)</label>
                <input
                  type="text"
                  value={formDiagnosa}
                  onChange={(e) => setFormDiagnosa(e.target.value)}
                  placeholder="Contoh: Dyspepsia, GEA, Febris"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Tipe Pembayaran / Cara Bayar</label>
                <select
                  required
                  value={formCaraBayar}
                  onChange={(e) => setFormCaraBayar(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="BPJS">BPJS Kesehatan</option>
                  <option value="Asuransi">Asuransi Swasta</option>
                  <option value="Umum">Umum / Mandiri</option>
                </select>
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
      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDeletePatient}
        title="Hapus Data Pasien"
        itemName={deleteName}
        message="Apakah Anda yakin ingin menghapus data pasien ini secara permanen dari sistem? Tindakan ini tidak dapat dibatalkan."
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
