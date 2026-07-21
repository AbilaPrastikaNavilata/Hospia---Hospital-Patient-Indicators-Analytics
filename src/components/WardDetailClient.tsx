"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Plus,
  Bed,
  DoorOpen,
  UserCheck,
  UserX,
  ChevronRight,
  Edit2,
  Trash2,
  ArrowLeft,
  AlertCircle,
  Loader2,
  FileSpreadsheet,
  FileText,
  Pencil,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { Toast, ToastType } from "./Toast";
import { PatientFormModal } from "./PatientFormModal";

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
  createdBy?: { username: string };
  updatedBy?: { username: string };
  umur?: number | null;
  tanggal_lahir?: string | null;
  diagnosa?: string | null;
  cara_bayar?: string | null;
  asal_pasien?: string | null;
  limit_asuransi?: string | null;
  hak_kelas?: string | null;
  rencana_pulang?: string | null;
  catatan?: string | null;
  room?: { nama_kamar: string; kapasitas_bed: number } | null;
}

interface Ward {
  id: string;
  nama_bangsal: string;
  jumlah_tempat_tidur: number;
  kelas: string;
  gedung: string;
  status_aktif: boolean;
}

interface SubRoom {
  id: string;
  nama_sub: string;
  kapasitas_bed: number;
}

interface Room {
  id: string;
  nama_kamar: string;
  kapasitas_bed: number;
  sub_rooms: SubRoom[];
  patients: Patient[];
}

export default function WardDetailClient({ wardId }: { wardId: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "admin";
  const [ward, setWard] = useState<Ward | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Patient modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

  // Room modals
  const [isRoomAddOpen, setIsRoomAddOpen] = useState(false);
  const [isRoomEditOpen, setIsRoomEditOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  // Delete modal & Toast
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [deleteType, setDeleteType] = useState<"patient" | "room">("patient");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: ToastType }>({
    show: false, message: "", type: "success",
  });
  const showToast = (message: string, type: ToastType = "success") => {
    setToast({ show: true, message, type });
  };

  // Patient form states
  const [formNama, setFormNama] = useState("");
  const [formNoRm, setFormNoRm] = useState("");
  const [formTanggalMasuk, setFormTanggalMasuk] = useState("");
  const [formTanggalKeluar, setFormTanggalKeluar] = useState("");
  const [formDokterDpjp, setFormDokterDpjp] = useState("");
  const [formUmur, setFormUmur] = useState("");
  const [formTanggalLahir, setFormTanggalLahir] = useState("");
  const [formDiagnosa, setFormDiagnosa] = useState("");
  const [formCaraBayar, setFormCaraBayar] = useState("Umum");
  const [formJenisKelamin, setFormJenisKelamin] = useState("");
  const [formAsalPasien, setFormAsalPasien] = useState("");
  const [formLimitAsuransi, setFormLimitAsuransi] = useState("");
  const [formHakKelas, setFormHakKelas] = useState("");
  const [formRencanaPulang, setFormRencanaPulang] = useState("");
  const [formCatatan, setFormCatatan] = useState("");
  const [formIdKamar, setFormIdKamar] = useState("");
  const [formNoBed, setFormNoBed] = useState("");
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  // Room form states
  const [roomFormNama, setRoomFormNama] = useState("");
  const [roomFormKapasitas, setRoomFormKapasitas] = useState("");
  const [roomFormSubs, setRoomFormSubs] = useState<{ id?: string; nama_sub: string; kapasitas_bed: string }[]>([]);
  const [roomFormHasSubs, setRoomFormHasSubs] = useState(false);
  const [roomFormError, setRoomFormError] = useState("");
  const [roomFormLoading, setRoomFormLoading] = useState(false);

  const calculateAge = (birthDateString: string) => {
    if (!birthDateString) return "";
    const today = new Date();
    const birthDate = new Date(birthDateString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age >= 0 ? age.toString() : "";
  };

  // Edit Ward Modal State
  const [isEditWardOpen, setIsEditWardOpen] = useState(false);
  const [editWardName, setEditWardName] = useState("");
  const [editWardLoading, setEditWardLoading] = useState(false);

  const handleOpenEditWard = () => {
    if (ward) {
      setEditWardName(ward.nama_bangsal);
      setIsEditWardOpen(true);
    }
  };

  const handleSaveEditWard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ward || !editWardName.trim()) return;
    setEditWardLoading(true);
    try {
      const res = await fetch(`/api/wards/${ward.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_bangsal: editWardName.trim(),
          jumlah_tempat_tidur: ward.jumlah_tempat_tidur,
          kelas: ward.kelas,
          gedung: ward.gedung || "",
          status_aktif: ward.status_aktif,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Gagal memperbarui nama bangsal");
      }
      showToast("Nama bangsal/lokasi berhasil diperbarui");
      setIsEditWardOpen(false);
      fetchData();
    } catch (err: any) {
      showToast(err.message || "Terjadi kesalahan", "error");
    } finally {
      setEditWardLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [wardId]);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [wardRes, patientRes, roomRes] = await Promise.all([
        fetch(`/api/wards`),
        fetch(`/api/patients?wardId=${wardId}`),
        fetch(`/api/wards/${wardId}/rooms`),
      ]);

      if (!wardRes.ok) throw new Error("Gagal mengambil data bangsal");
      if (!roomRes.ok) throw new Error("Gagal mengambil data kamar");

      const wardsList: Ward[] = await wardRes.json();
      const currentWard = Array.isArray(wardsList) ? wardsList.find(w => w.id === wardId) : null;
      if (!currentWard) throw new Error("Bangsal tidak ditemukan");
      setWard(currentWard);

      const patientsList = await patientRes.json();
      setPatients(Array.isArray(patientsList) ? patientsList : []);

      const roomsList = await roomRes.json();
      setRooms(Array.isArray(roomsList) ? roomsList : []);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan koneksi");
    } finally {
      setLoading(false);
    }
  };

  // ═══════════ Patient Handlers ═══════════

  const handleOpenAdd = () => {
    setFormNama(""); setFormNoRm("");
    setFormTanggalMasuk(new Date().toISOString().split("T")[0]);
    setFormTanggalKeluar(""); setFormDokterDpjp("");
    setFormJenisKelamin("");
    setFormUmur(""); setFormTanggalLahir("");
    setFormDiagnosa(""); setFormCaraBayar("Umum");
    setFormAsalPasien(""); setFormLimitAsuransi(""); setFormHakKelas(""); setFormRencanaPulang(""); setFormCatatan("");
    setFormIdKamar(""); setFormNoBed("");
    setFormError(""); setIsAddOpen(true);
  };

  const handleOpenEdit = (p: Patient) => {
    setSelectedPatient(p);
    setFormNama(p.nama); setFormNoRm(p.no_rm);
    setFormTanggalMasuk(new Date(p.tanggal_masuk).toISOString().split("T")[0]);
    setFormTanggalKeluar(p.tanggal_keluar ? new Date(p.tanggal_keluar).toISOString().split("T")[0] : "");
    setFormDokterDpjp(p.dokter_dpjp || "");
    setFormJenisKelamin((p as any).jenis_kelamin || "");
    setFormUmur(p.umur ? p.umur.toString() : "");
    setFormTanggalLahir(p.tanggal_lahir ? new Date(p.tanggal_lahir).toISOString().split("T")[0] : "");
    setFormDiagnosa(p.diagnosa || ""); setFormCaraBayar(p.cara_bayar || "Umum");
    setFormAsalPasien((p as any).asal_pasien || "");
    setFormLimitAsuransi((p as any).limit_asuransi || "");
    setFormHakKelas((p as any).hak_kelas || "");
    setFormRencanaPulang((p as any).rencana_pulang || "");
    setFormCatatan((p as any).catatan || "");
    setFormIdKamar(p.id_kamar || ""); setFormNoBed(p.no_bed ? p.no_bed.toString() : "");
    setFormError(""); setIsEditOpen(true);
  };

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError(""); setFormLoading(true);
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: formNama, no_rm: formNoRm, id_bangsal: wardId,
          tanggal_masuk: formTanggalMasuk,
          tanggal_keluar: formTanggalKeluar || null,
          dokter_dpjp: formDokterDpjp || null,
          jenis_kelamin: formJenisKelamin || null,
          umur: formUmur ? parseInt(formUmur) : null,
          tanggal_lahir: formTanggalLahir || null,
          diagnosa: formDiagnosa || null, cara_bayar: formCaraBayar,
          asal_pasien: formAsalPasien || null,
          limit_asuransi: formLimitAsuransi || null,
          hak_kelas: formHakKelas || null,
          rencana_pulang: formRencanaPulang || null,
          catatan: formCatatan || null,
          id_kamar: formIdKamar || null, no_bed: formNoBed || null,
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal menyimpan");
      setIsAddOpen(false); showToast("Pasien berhasil ditambahkan"); fetchData();
    } catch (err: any) { setFormError(err.message); } finally { setFormLoading(false); }
  };

  const handleEditPatient = async (e: React.FormEvent) => {
    e.preventDefault(); if (!selectedPatient) return;
    setFormError(""); setFormLoading(true);
    try {
      const res = await fetch(`/api/patients/${selectedPatient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: formNama, no_rm: formNoRm, id_bangsal: wardId,
          tanggal_masuk: formTanggalMasuk,
          tanggal_keluar: formTanggalKeluar || null,
          dokter_dpjp: formDokterDpjp || null,
          jenis_kelamin: formJenisKelamin || null,
          umur: formUmur ? parseInt(formUmur) : null,
          tanggal_lahir: formTanggalLahir || null,
          diagnosa: formDiagnosa || null, cara_bayar: formCaraBayar,
          asal_pasien: formAsalPasien || null,
          limit_asuransi: formLimitAsuransi || null,
          hak_kelas: formHakKelas || null,
          rencana_pulang: formRencanaPulang || null,
          catatan: formCatatan || null,
          id_kamar: formIdKamar || null, no_bed: formNoBed || null,
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal memperbarui");
      setIsEditOpen(false); showToast("Data pasien berhasil diperbarui"); fetchData();
    } catch (err: any) { setFormError(err.message); } finally { setFormLoading(false); }
  };

  const confirmDeletePatient = (id: string, name: string) => {
    setDeleteId(id); setDeleteName(name); setDeleteType("patient");
  };

  const handleDeletePatient = async () => {
    if (!deleteId) return; setDeleteLoading(true);
    try {
      const res = await fetch(`/api/patients/${deleteId}`, { method: "DELETE" });
      if (!res.ok) { const data = await res.json(); throw new Error(data.message); }
      showToast("Data pasien berhasil dihapus"); fetchData(); setDeleteId(null);
    } catch (err: any) { showToast(err.message || "Gagal menghapus pasien", "error"); } finally { setDeleteLoading(false); }
  };

  // ═══════════ Room Handlers ═══════════

  const handleOpenAddRoom = () => {
    const nextNum = rooms.length + 1;
    setRoomFormNama(`Kamar ${String(nextNum).padStart(2, '0')}`);
    setRoomFormKapasitas("1");
    setRoomFormHasSubs(false);
    setRoomFormSubs([]);
    setRoomFormError("");
    setIsRoomAddOpen(true);
  };

  const handleOpenAddWlRuangan = () => {
    setRoomFormNama("WL RUANGAN");
    setRoomFormKapasitas("10");
    setRoomFormHasSubs(false);
    setRoomFormSubs([]);
    setRoomFormError("");
    setIsRoomAddOpen(true);
  };

  const handleOpenAddWlTindakan = () => {
    setRoomFormNama("WL TINDAKAN");
    setRoomFormKapasitas("10");
    setRoomFormHasSubs(false);
    setRoomFormSubs([]);
    setRoomFormError("");
    setIsRoomAddOpen(true);
  };

  const handleOpenEditRoom = (room: Room) => {
    setSelectedRoom(room);
    setSelectedRoom(room);
    setRoomFormNama(room.nama_kamar);
    setRoomFormKapasitas(room.kapasitas_bed.toString());
    const hasSubs = room.sub_rooms && room.sub_rooms.length > 0;
    setRoomFormHasSubs(hasSubs);
    setRoomFormSubs(hasSubs
      ? room.sub_rooms.map(s => ({ id: s.id, nama_sub: s.nama_sub, kapasitas_bed: s.kapasitas_bed.toString() }))
      : []
    );
    setRoomFormError(""); setIsRoomEditOpen(true);
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault(); setRoomFormError(""); setRoomFormLoading(true);
    try {
      const totalKapasitas = roomFormHasSubs
        ? roomFormSubs.reduce((sum, s) => sum + (parseInt(s.kapasitas_bed) || 0), 0)
        : parseInt(roomFormKapasitas);

      const res = await fetch(`/api/wards/${wardId}/rooms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_kamar: roomFormNama,
          kapasitas_bed: totalKapasitas,
          sub_rooms: roomFormHasSubs ? roomFormSubs.map(s => ({
            nama_sub: s.nama_sub,
            kapasitas_bed: parseInt(s.kapasitas_bed) || 0,
          })) : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah kamar");
      setIsRoomAddOpen(false); showToast("Kamar berhasil ditambahkan"); fetchData();
    } catch (err: any) { setRoomFormError(err.message); } finally { setRoomFormLoading(false); }
  };

  const handleEditRoom = async (e: React.FormEvent) => {
    e.preventDefault(); if (!selectedRoom) return;
    setRoomFormError(""); setRoomFormLoading(true);
    try {
      // Kalkulasi kapasitas_bed dari subs jika ada, atau dari field langsung
      const totalKapasitas = roomFormHasSubs
        ? roomFormSubs.reduce((sum, s) => sum + (parseInt(s.kapasitas_bed) || 0), 0)
        : parseInt(roomFormKapasitas);

      const res = await fetch(`/api/wards/${wardId}/rooms/${selectedRoom.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_kamar: roomFormNama,
          kapasitas_bed: totalKapasitas,
          sub_rooms: roomFormHasSubs ? roomFormSubs.map(s => ({
            id: s.id,
            nama_sub: s.nama_sub,
            kapasitas_bed: parseInt(s.kapasitas_bed) || 0,
          })) : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui kamar");
      setIsRoomEditOpen(false); showToast("Kamar berhasil diperbarui"); fetchData();
    } catch (err: any) { setRoomFormError(err.message); } finally { setRoomFormLoading(false); }
  };

  const confirmDeleteRoom = (room: Room) => {
    setDeleteId(room.id); setDeleteName(room.nama_kamar); setDeleteType("room");
  };

  const handleDeleteRoom = async () => {
    if (!deleteId) return; setDeleteLoading(true);
    try {
      const res = await fetch(`/api/wards/${wardId}/rooms/${deleteId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus kamar");
      showToast("Kamar berhasil dihapus"); fetchData(); setDeleteId(null);
    } catch (err: any) { showToast(err.message, "error"); } finally { setDeleteLoading(false); }
  };

  // ═══════════ Export Handlers ═══════════

  const activePatients = patients.filter(p => p.status === "Dirawat");
  const totalBeds = rooms.reduce((sum, r) => sum + r.kapasitas_bed, 0);
  const occupiedBeds = rooms.reduce((sum, r) => sum + r.patients.length, 0);
  const availableBeds = Math.max(0, totalBeds - occupiedBeds);

  const handleCetakLaporan = () => {
    if (!ward) return;
    const doc = new jsPDF() as any;
    doc.setFillColor(16, 185, 129);
    doc.rect(0, 0, 210, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text(`LAPORAN BANGSAL: ${ward.nama_bangsal.toUpperCase()}`, 14, 18);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Kelas: ${ward.kelas} | Total Bed: ${totalBeds} TT | Kamar: ${rooms.length}`, 14, 25);
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Daftar Pasien Aktif", 14, 45);
    const headers = [["No. RM", "Nama Pasien", "Kamar", "Bed", "Umur", "Penjaminan", "Tgl. Masuk", "Dokter DPJP", "Diagnosa"]];
    const rows = activePatients.map(p => [
      p.no_rm, p.nama, p.room?.nama_kamar || "-", p.no_bed?.toString() || "-",
      p.umur ? `${p.umur} Thn` : "-", p.cara_bayar || "-",
      new Date(p.tanggal_masuk).toLocaleDateString("id-ID"), p.dokter_dpjp || "-", p.diagnosa || "-"
    ]);
    autoTable(doc, { startY: 50, head: headers, body: rows, theme: "striped", headStyles: { fillColor: [5, 150, 105] }, styles: { fontSize: 8 } });
    doc.save(`Laporan_Bangsal_${ward.nama_bangsal}.pdf`);
  };

  const handleExportExcel = () => {
    if (!ward) return;
    const headers = ["No. RM", "Nama Pasien", "Kamar", "Bed", "Umur", "Tgl Lahir", "Diagnosa", "Penjaminan", "Tgl Masuk", "Dokter DPJP"];
    const rows = activePatients.map(p => [
      p.no_rm, p.nama, p.room?.nama_kamar || "-", p.no_bed?.toString() || "-",
      p.umur ? `${p.umur} Tahun` : "-", p.tanggal_lahir ? new Date(p.tanggal_lahir).toLocaleDateString("id-ID") : "-",
      p.diagnosa || "-", p.cara_bayar || "-", new Date(p.tanggal_masuk).toLocaleDateString("id-ID"), p.dokter_dpjp || "-"
    ]);
    const wsData = [
      [`LAPORAN BANGSAL: ${ward.nama_bangsal.toUpperCase()}`],
      [`Kelas: ${ward.kelas} | Total Bed: ${totalBeds} TT`],
      [`Tanggal Unduh: ${new Date().toLocaleString("id-ID")} WIB`], [], headers, ...rows
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pasien Aktif");
    XLSX.writeFile(wb, `Laporan_Bangsal_${ward.nama_bangsal}.xlsx`);
  };

  // Available beds for a given room (for dropdowns)
  // Returns { bedNum, subNama } so UI bisa tampilkan sub-bagian
  const getAvailableBedsForRoom = (roomId: string) => {
    const room = rooms.find(r => r.id === roomId);
    if (!room) return [];
    const occupied = new Set(room.patients.map(p => p.no_bed));

    // Hitung bed per sub jika ada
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

    // Filter hanya yang kosong
    let available = bedList.filter(b => !occupied.has(b.bedNum));

    // Jika edit, sertakan bed pasien saat ini
    if (selectedPatient && selectedPatient.id_kamar === roomId && selectedPatient.no_bed) {
      if (!available.find(b => b.bedNum === selectedPatient.no_bed)) {
        const existing = bedList.find(b => b.bedNum === selectedPatient.no_bed);
        if (existing) available.push(existing);
      }
      available.sort((a, b) => a.bedNum - b.bedNum);
    }

    return available;
  };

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
      <div className="bg-rose-50 border border-rose-100 p-6 rounded-2xl text-rose-700 space-y-4 max-w-md mx-auto mt-12 text-center shadow-sm">
        <AlertCircle className="h-10 w-10 text-rose-600 mx-auto" />
        <h3 className="font-extrabold text-lg">Error Memuat Bangsal</h3>
        <p className="text-sm">{error || "Bangsal tidak ditemukan."}</p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-rose-600 text-white py-2 px-4 rounded-xl shadow-md hover:bg-rose-700 transition cursor-pointer"
          >
            <span>Coba Lagi</span>
          </button>
          <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-rose-200 text-rose-700 py-2 px-4 rounded-xl hover:bg-rose-100/50 transition">
            <ArrowLeft className="h-4 w-4" /><span>Kembali ke Beranda</span>
          </Link>
        </div>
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
            <Link href="/dashboard/wards" className="hover:text-emerald-600">Bangsal</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-emerald-600">{ward.nama_bangsal}</span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Detail Bangsal {ward.nama_bangsal}
            </h1>
            {isAdmin && (
              <button
                onClick={handleOpenEditWard}
                className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                title="Edit Nama Bangsal / Lokasi (Lantai/Gedung/Sayap)"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Monitoring ketersediaan unit dan tempat tidur secara real-time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <button onClick={handleCetakLaporan} className="flex items-center gap-2 py-2.5 px-3 bg-white border border-slate-200 hover:border-emerald-100 hover:bg-emerald-50/20 text-slate-700 hover:text-emerald-700 text-xs font-semibold rounded-xl shadow-sm transition w-full sm:w-auto justify-center">
            <FileText className="h-4 w-4" /><span>Download PDF</span>
          </button>
          <button onClick={handleExportExcel} className="flex items-center gap-2 py-2.5 px-3 bg-white border border-slate-200 hover:border-emerald-100 hover:bg-emerald-50/20 text-slate-700 hover:text-emerald-700 text-xs font-semibold rounded-xl shadow-sm transition w-full sm:w-auto justify-center">
            <FileSpreadsheet className="h-4 w-4" /><span>Download Excel</span>
          </button>
          {isAdmin && (
            <button onClick={handleOpenAdd} className="flex items-center gap-2 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/10 transition w-full sm:w-auto justify-center">
              <Plus className="h-4 w-4" /><span>Tambah Pasien</span>
            </button>
          )}
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-slate-50 p-2.5 rounded-lg text-slate-500"><DoorOpen className="h-6 w-6" /></div>
          <div><span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Kamar</span><span className="text-lg sm:text-xl font-extrabold text-slate-800">{rooms.length} Unit</span></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-emerald-50 p-2.5 rounded-lg text-emerald-600"><Bed className="h-6 w-6" /></div>
          <div><span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tempat Tidur</span><span className="text-lg sm:text-xl font-extrabold text-slate-800">{totalBeds} TT</span></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-amber-50 p-2.5 rounded-lg text-amber-600"><UserCheck className="h-6 w-6" /></div>
          <div><span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Terisi</span><span className="text-lg sm:text-xl font-extrabold text-slate-800">{occupiedBeds} Pasien</span></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="bg-teal-50 p-2.5 rounded-lg text-teal-600"><UserX className="h-6 w-6" /></div>
          <div><span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tersedia</span><span className="text-lg sm:text-xl font-extrabold text-slate-800">{availableBeds} Kosong</span></div>
        </div>
      </div>

      {/* Room & Bed Visual Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">Layout Kamar & Tempat Tidur</h2>
          {isAdmin && (
            <button onClick={handleOpenAddRoom} className="flex items-center gap-1.5 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/10 transition cursor-pointer">
              <Plus className="h-4 w-4" /><span>Tambah Ruangan</span>
            </button>
          )}
        </div>

        {rooms.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center">
            <DoorOpen className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-400">Belum ada kamar</p>
            <p className="text-xs text-slate-300 mt-1">Klik "Tambah Kamar" untuk menambahkan kamar baru</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {rooms.map((room) => {
              const roomOccupied = room.patients.length;
              const patientMap = new Map(room.patients.map(p => [p.no_bed, p]));
              const hasSubs = room.sub_rooms && room.sub_rooms.length > 0;
              const isWlRuangan = room.nama_kamar.toUpperCase().includes("WL RUANGAN");
              const isWlTindakan = room.nama_kamar.toUpperCase().includes("WL TINDAKAN");
              const isWlSpecial = isWlRuangan || isWlTindakan;

              return (
                <div key={room.id} className={`rounded-2xl border shadow-sm overflow-hidden ${isWlSpecial ? "bg-amber-50/30 border-amber-300 ring-2 ring-amber-400/20" : "bg-white border-slate-100"}`}>
                  {/* Room Header */}
                  <div className={`px-4 py-3 border-b flex items-center justify-between ${isWlSpecial ? "bg-amber-400 text-slate-900 border-amber-400 font-extrabold" : "bg-slate-50 border-slate-100"}`}>
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isWlSpecial ? "bg-amber-500 text-white" : "bg-emerald-100 text-emerald-700"}`}>
                        <DoorOpen className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <span className={`text-xs font-extrabold block ${isWlSpecial ? "text-slate-950 uppercase tracking-wider" : "text-slate-800"}`}>{room.nama_kamar}</span>
                        <span className={`text-[9px] font-medium ${isWlSpecial ? "text-slate-800" : "text-slate-400"}`}>
                          {isWlRuangan ? "Waiting List Ruangan / Antrean Bed" : isWlTindakan ? "Observasi & Ruang Tindakan" : hasSubs ? room.sub_rooms.map(s => `${s.nama_sub} (${s.kapasitas_bed} TT)`).join(' · ') : `${room.kapasitas_bed} Bed`}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${roomOccupied === room.kapasitas_bed
                          ? 'bg-rose-50 text-rose-700 border border-rose-100'
                          : roomOccupied === 0
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : 'bg-amber-50 text-amber-700 border border-amber-100'
                        }`}>
                        {roomOccupied === room.kapasitas_bed ? 'Penuh' : roomOccupied === 0 ? 'Kosong' : `${roomOccupied}/${room.kapasitas_bed}`}
                      </span>
                      {isAdmin && <button onClick={() => handleOpenEditRoom(room)} className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition" title="Edit Kamar">
                        <Edit2 className="h-3 w-3" />
                      </button>}
                      {isAdmin && <button onClick={() => confirmDeleteRoom(room)} className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition" title="Hapus Kamar">
                        <Trash2 className="h-3 w-3" />
                      </button>}
                    </div>
                  </div>

                  {/* Bed Slots — grouped by sub-room jika ada, flat jika tidak */}
                  <div className="p-3 space-y-3">
                    {hasSubs ? (
                      // Render per sub-bagian
                      (() => {
                        let bedOffset = 0;
                        return room.sub_rooms.map((sub) => {
                          const subBeds = Array.from({ length: sub.kapasitas_bed }, (_, i) => {
                            const bedNum = bedOffset + i + 1;
                            const patient = patientMap.get(bedNum) || null;
                            return { bedNum, patient };
                          });
                          bedOffset += sub.kapasitas_bed;
                          const subOccupied = subBeds.filter(b => b.patient).length;

                          return (
                            <div key={sub.id}>
                              {/* Sub-section header */}
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-[9px] font-extrabold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-100 px-2 py-0.5 rounded-full">
                                  {sub.nama_sub}
                                </span>
                                <span className="text-[9px] text-slate-400 font-medium">
                                  {subOccupied}/{sub.kapasitas_bed} TT
                                </span>
                                <div className="flex-1 h-px bg-slate-100" />
                              </div>
                              {/* Beds in this sub */}
                              <div className="space-y-2">
                                {subBeds.map(({ bedNum, patient }) => (
                                  <div key={bedNum} className={`rounded-xl border p-3 transition-all duration-150 ${patient
                                      ? 'bg-emerald-50/40 border-emerald-100'
                                      : 'bg-slate-50/50 border-dashed border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/20'
                                    }`}>
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${patient ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                                          }`}>
                                          <Bed className="h-3.5 w-3.5" />
                                        </div>
                                        {patient ? (
                                          <div className="min-w-0 flex-1">
                                            <div className="text-xs font-bold text-slate-800 truncate" title={patient.nama}>{patient.nama}</div>
                                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                              <span className="text-[9px] text-slate-400 font-medium shrink-0">RM: {patient.no_rm}</span>
                                              {patient.cara_bayar && (
                                                <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full ${patient.cara_bayar === 'BPJS' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                                                    patient.cara_bayar === 'Asuransi' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                                                      'bg-slate-50 text-slate-600 border border-slate-200'
                                                  }`}>{patient.cara_bayar}</span>
                                              )}
                                              {patient.asal_pasien && (
                                                <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                                                  {patient.asal_pasien}
                                                </span>
                                              )}
                                            </div>
                                            {patient.diagnosa && <div className="text-[9px] text-rose-600 font-semibold mt-0.5 truncate" title={patient.diagnosa}>Dx: {patient.diagnosa}</div>}
                                            {patient.dokter_dpjp && <div className="text-[9px] text-slate-400 mt-0.5 truncate" title={patient.dokter_dpjp}>DPJP: {patient.dokter_dpjp}</div>}
                                            {patient.catatan && (
                                              <div className="text-[8.5px] bg-amber-50/80 border border-amber-200 text-amber-900 rounded-lg p-1.5 mt-1 break-words">
                                                📝 <span className="font-medium">{patient.catatan}</span>
                                              </div>
                                            )}
                                          </div>
                                        ) : (
                                          <div>
                                            <div className="text-xs font-medium text-slate-400">Bed {bedNum} — Tersedia</div>
                                            <div className="text-[9px] text-slate-300">Siap menerima pasien baru</div>
                                          </div>
                                        )}
                                      </div>
                                      {patient && (
                                        <div className="flex items-center gap-1 shrink-0 ml-2">
                                          <a
                                            href={`/api/patients/${patient.id}/pdf`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="p-1.5 bg-white text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition"
                                            title="Download Berkas PDF Pasien"
                                          >
                                            <FileText className="h-3 w-3" />
                                          </a>
                                          {isAdmin && (
                                            <>
                                              <button onClick={() => handleOpenEdit(patient)} className="p-1.5 bg-white text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition" title="Edit Pasien">
                                                <Edit2 className="h-3 w-3" />
                                              </button>
                                              <button onClick={() => confirmDeletePatient(patient.id, patient.nama)} className="p-1.5 bg-white text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200/60 transition" title="Hapus Pasien">
                                                <Trash2 className="h-3 w-3" />
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        });
                      })()
                    ) : (
                      // Render flat beds (kamar biasa tanpa sub)
                      Array.from({ length: room.kapasitas_bed }, (_, bedIdx) => {
                        const bedNum = bedIdx + 1;
                        const patient = patientMap.get(bedNum) || null;
                        return (
                          <div key={bedIdx} className={`rounded-xl border p-3 transition-all duration-150 ${patient
                              ? 'bg-emerald-50/40 border-emerald-100'
                              : 'bg-slate-50/50 border-dashed border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/20'
                            }`}>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${patient ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                                  }`}>
                                  <Bed className="h-3.5 w-3.5" />
                                </div>
                                {patient ? (
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-bold text-slate-800 truncate" title={patient.nama}>{patient.nama}</div>
                                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                      <span className="text-[9px] text-slate-400 font-medium shrink-0">RM: {patient.no_rm}</span>
                                      {patient.cara_bayar && (
                                        <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full ${patient.cara_bayar === 'BPJS' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                                            patient.cara_bayar === 'Asuransi' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                                              'bg-slate-50 text-slate-600 border border-slate-200'
                                          }`}>{patient.cara_bayar}</span>
                                      )}
                                      {patient.asal_pasien && (
                                        <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                                          {patient.asal_pasien}
                                        </span>
                                      )}
                                    </div>
                                    {patient.diagnosa && <div className="text-[9px] text-rose-600 font-semibold mt-0.5 truncate" title={patient.diagnosa}>Dx: {patient.diagnosa}</div>}
                                    {patient.dokter_dpjp && <div className="text-[9px] text-slate-400 mt-0.5 truncate" title={patient.dokter_dpjp}>DPJP: {patient.dokter_dpjp}</div>}
                                    {patient.rencana_pulang && <div className="text-[9px] text-teal-600 font-semibold mt-0.5 truncate">Rencana Pulang: {patient.rencana_pulang}</div>}
                                    {patient.catatan && (
                                      <div className="text-[8.5px] bg-amber-50/80 border border-amber-200 text-amber-900 rounded-lg p-1.5 mt-1 break-words">
                                        📝 <span className="font-medium">{patient.catatan}</span>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div>
                                    <div className="text-xs font-medium text-slate-400">Bed {bedNum} — Tersedia</div>
                                    <div className="text-[9px] text-slate-300">Siap menerima pasien baru</div>
                                  </div>
                                )}
                              </div>
                              {patient && (
                                <div className="flex items-center gap-1 shrink-0 ml-2">
                                  <a
                                    href={`/api/patients/${patient.id}/pdf`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1.5 bg-white text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition"
                                    title="Download Berkas PDF Pasien"
                                  >
                                    <FileText className="h-3.5 w-3.5 text-emerald-600" />
                                  </a>
                                  {isAdmin && (
                                    <>
                                      <button onClick={() => handleOpenEdit(patient)} className="p-1.5 bg-white text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition" title="Edit Pasien">
                                        <Edit2 className="h-3 w-3" />
                                      </button>
                                      <button onClick={() => confirmDeletePatient(patient.id, patient.nama)} className="p-1.5 bg-white text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200/60 transition" title="Hapus Pasien">
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ═══════ Add Patient Modal ═══════ */}
      <PatientFormModal
        mode="add" isOpen={isAddOpen} onClose={() => setIsAddOpen(false)}
        onSubmit={handleAddPatient} formLoading={formLoading} formError={formError}
        wards={[]} rooms={rooms}
        formNama={formNama} setFormNama={setFormNama}
        formNoRm={formNoRm} setFormNoRm={setFormNoRm}
        formTanggalMasuk={formTanggalMasuk} setFormTanggalMasuk={setFormTanggalMasuk}
        formTanggalKeluar={formTanggalKeluar} setFormTanggalKeluar={setFormTanggalKeluar}
        formTanggalLahir={formTanggalLahir} setFormTanggalLahir={setFormTanggalLahir}
        formUmur={formUmur} setFormUmur={setFormUmur}
        formDiagnosa={formDiagnosa} setFormDiagnosa={setFormDiagnosa}
        formCaraBayar={formCaraBayar} setFormCaraBayar={setFormCaraBayar}
        formDokterDpjp={formDokterDpjp} setFormDokterDpjp={setFormDokterDpjp}
        formJenisKelamin={formJenisKelamin} setFormJenisKelamin={setFormJenisKelamin}
        formAsalPasien={formAsalPasien} setFormAsalPasien={setFormAsalPasien}
        formLimitAsuransi={formLimitAsuransi} setFormLimitAsuransi={setFormLimitAsuransi}
        formHakKelas={formHakKelas} setFormHakKelas={setFormHakKelas}
        formRencanaPulang={formRencanaPulang} setFormRencanaPulang={setFormRencanaPulang}
        formCatatan={formCatatan} setFormCatatan={setFormCatatan}
        formIdKamar={formIdKamar} setFormIdKamar={setFormIdKamar}
        formNoBed={formNoBed} setFormNoBed={setFormNoBed}
        calculateAge={calculateAge}
      />

      {/* ═══════ Edit Patient Modal ═══════ */}
      <PatientFormModal
        mode="edit" isOpen={isEditOpen} onClose={() => setIsEditOpen(false)}
        onSubmit={handleEditPatient} formLoading={formLoading} formError={formError}
        wards={[]} rooms={rooms}
        formNama={formNama} setFormNama={setFormNama}
        formNoRm={formNoRm} setFormNoRm={setFormNoRm}
        formTanggalMasuk={formTanggalMasuk} setFormTanggalMasuk={setFormTanggalMasuk}
        formTanggalKeluar={formTanggalKeluar} setFormTanggalKeluar={setFormTanggalKeluar}
        formTanggalLahir={formTanggalLahir} setFormTanggalLahir={setFormTanggalLahir}
        formUmur={formUmur} setFormUmur={setFormUmur}
        formDiagnosa={formDiagnosa} setFormDiagnosa={setFormDiagnosa}
        formCaraBayar={formCaraBayar} setFormCaraBayar={setFormCaraBayar}
        formDokterDpjp={formDokterDpjp} setFormDokterDpjp={setFormDokterDpjp}
        formJenisKelamin={formJenisKelamin} setFormJenisKelamin={setFormJenisKelamin}
        formAsalPasien={formAsalPasien} setFormAsalPasien={setFormAsalPasien}
        formLimitAsuransi={formLimitAsuransi} setFormLimitAsuransi={setFormLimitAsuransi}
        formHakKelas={formHakKelas} setFormHakKelas={setFormHakKelas}
        formRencanaPulang={formRencanaPulang} setFormRencanaPulang={setFormRencanaPulang}
        formCatatan={formCatatan} setFormCatatan={setFormCatatan}
        formIdKamar={formIdKamar} setFormIdKamar={setFormIdKamar}
        formNoBed={formNoBed} setFormNoBed={setFormNoBed}
        calculateAge={calculateAge}
        createdBy={(selectedPatient as any)?.createdBy?.username}
        updatedBy={(selectedPatient as any)?.updatedBy?.username}
      />

      {/* ═══════ Add Room Modal ═══════ */}
      {isRoomAddOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => { if (!roomFormLoading) setIsRoomAddOpen(false); }} />
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]" style={{ animation: "zoomIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)" }}>
            {/* Header */}
            <div className="flex-shrink-0 px-6 py-5 bg-gradient-to-r from-emerald-500 to-teal-500">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <Plus className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-white tracking-tight">Tambah Kamar Baru</h3>
                    <p className="text-[10px] text-white/70 font-medium mt-0.5">Konfigurasi kamar dan tempat tidur</p>
                  </div>
                </div>
                <button onClick={() => setIsRoomAddOpen(false)} disabled={roomFormLoading} className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 text-white rounded-xl transition disabled:opacity-50 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            {/* Form */}
            <form onSubmit={handleAddRoom} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 text-xs font-medium">
                {roomFormError && (
                  <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" /><span>{roomFormError}</span>
                  </div>
                )}
                {/* Pilihan Kategori Ruangan */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Pilih Kategori Ruangan</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextNum = rooms.length + 1;
                        setRoomFormNama(`Kamar ${String(nextNum).padStart(2, '0')}`);
                        setRoomFormKapasitas("1");
                        setRoomFormHasSubs(false);
                      }}
                      className={`py-2.5 px-2 rounded-xl text-[10px] font-bold border transition text-center cursor-pointer ${
                        !roomFormNama.toUpperCase().includes("WL")
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      🚪 Kamar Perawatan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRoomFormNama("WL RUANGAN");
                        setRoomFormKapasitas("10");
                        setRoomFormHasSubs(false);
                      }}
                      className={`py-2.5 px-2 rounded-xl text-[10px] font-bold border transition text-center cursor-pointer ${
                        roomFormNama.toUpperCase().includes("WL RUANGAN")
                          ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/20"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      🟡 WL Ruangan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRoomFormNama("WL TINDAKAN");
                        setRoomFormKapasitas("10");
                        setRoomFormHasSubs(false);
                      }}
                      className={`py-2.5 px-2 rounded-xl text-[10px] font-bold border transition text-center cursor-pointer ${
                        roomFormNama.toUpperCase().includes("WL TINDAKAN")
                          ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/20"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      ⚡ WL Tindakan
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Nama Kamar</label>
                  <div className="relative">
                    <DoorOpen className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input type="text" required value={roomFormNama} onChange={(e) => setRoomFormNama(e.target.value)} placeholder="Contoh: Kamar 01" className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition placeholder:text-slate-300" />
                  </div>
                </div>
                {/* Toggle sub-bagian */}
                <div className="flex items-center gap-2 py-1">
                  <input type="checkbox" id="add_room_has_subs" checked={roomFormHasSubs} onChange={(e) => { setRoomFormHasSubs(e.target.checked); if (e.target.checked && roomFormSubs.length === 0) setRoomFormSubs([{ nama_sub: "", kapasitas_bed: "1" }]); }} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer" />
                  <label htmlFor="add_room_has_subs" className="text-xs text-slate-600 select-none cursor-pointer font-medium">Kamar ini memiliki sub-bagian (contoh: Ventilator / Non Ventilator)</label>
                </div>
                {roomFormHasSubs ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600">Sub-Bagian</span>
                      <div className="flex-1 h-px bg-slate-100" />
                      <button type="button" onClick={() => setRoomFormSubs([...roomFormSubs, { nama_sub: "", kapasitas_bed: "1" }])} className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-1 rounded-lg transition">
                        <Plus className="h-2.5 w-2.5" /> Tambah Sub
                      </button>
                    </div>
                    {roomFormSubs.map((sub, idx) => (
                      <div key={idx} className="flex items-end gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <div className="flex-1">
                          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Nama Sub</label>
                          <input type="text" required value={sub.nama_sub} onChange={(e) => { const u = [...roomFormSubs]; u[idx] = { ...u[idx], nama_sub: e.target.value }; setRoomFormSubs(u); }} placeholder="Contoh: Ventilator" className="w-full px-2 py-1.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-lg focus:outline-none focus:border-emerald-400" />
                        </div>
                        <div className="w-16">
                          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">TT</label>
                          <input type="number" required min="1" value={sub.kapasitas_bed} onChange={(e) => { const u = [...roomFormSubs]; u[idx] = { ...u[idx], kapasitas_bed: e.target.value }; setRoomFormSubs(u); }} className="w-full px-2 py-1.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-lg focus:outline-none focus:border-emerald-400" />
                        </div>
                        {roomFormSubs.length > 1 && (
                          <button type="button" onClick={() => setRoomFormSubs(roomFormSubs.filter((_, i) => i !== idx))} className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 transition mb-0.5">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    <div className="p-2 bg-emerald-50 border border-emerald-100 rounded-lg text-[9px] text-emerald-700 font-medium">
                      Total TT: {roomFormSubs.reduce((s, sub) => s + (parseInt(sub.kapasitas_bed) || 0), 0)} tempat tidur
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Kapasitas Bed</label>
                    <div className="relative">
                      <Bed className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input type="number" required min="1" value={roomFormKapasitas} onChange={(e) => setRoomFormKapasitas(e.target.value)} placeholder="Jumlah tempat tidur" className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition placeholder:text-slate-300" />
                    </div>
                  </div>
                )}
              </div>
              {/* Footer */}
              <div className="sticky bottom-0 flex-shrink-0 px-6 py-4 bg-white border-t border-slate-100 flex gap-3">
                <button type="button" disabled={roomFormLoading} onClick={() => setIsRoomAddOpen(false)} className="flex-1 py-2.5 px-4 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold transition disabled:opacity-50 cursor-pointer">Batal</button>
                <button type="submit" disabled={roomFormLoading} className="flex-1 py-2.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-500/25 transition disabled:opacity-80 flex items-center justify-center gap-2 cursor-pointer">
                  {roomFormLoading ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /><span>Menyimpan...</span></> : <><Plus className="h-3.5 w-3.5" /><span>Tambah Kamar</span></>}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ═══════ Edit Room Modal ═══════ */}
      {isRoomEditOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => { if (!roomFormLoading) setIsRoomEditOpen(false); }} />
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh]" style={{ animation: "zoomIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)" }}>
            {/* Header */}
            <div className="flex-shrink-0 px-6 py-5 bg-gradient-to-r from-teal-600 to-green-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <Pencil className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-white tracking-tight">Edit Kamar</h3>
                    <p className="text-[10px] text-white/70 font-medium mt-0.5">{selectedRoom?.nama_kamar}</p>
                  </div>
                </div>
                <button onClick={() => setIsRoomEditOpen(false)} disabled={roomFormLoading} className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 text-white rounded-xl transition disabled:opacity-50 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            {/* Form */}
            <form onSubmit={handleEditRoom} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 text-xs font-medium">
                {roomFormError && (
                  <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" /><span>{roomFormError}</span>
                  </div>
                )}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Nama Kamar</label>
                  <div className="relative">
                    <DoorOpen className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input type="text" required value={roomFormNama} onChange={(e) => setRoomFormNama(e.target.value)} className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition" />
                  </div>
                </div>
                {/* Toggle sub-bagian */}
                <div className="flex items-center gap-2 py-1">
                  <input type="checkbox" id="edit_room_has_subs" checked={roomFormHasSubs} onChange={(e) => { setRoomFormHasSubs(e.target.checked); if (e.target.checked && roomFormSubs.length === 0) setRoomFormSubs([{ nama_sub: "", kapasitas_bed: roomFormKapasitas || "1" }]); }} className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer" />
                  <label htmlFor="edit_room_has_subs" className="text-xs text-slate-600 select-none cursor-pointer font-medium">Kamar ini memiliki sub-bagian (contoh: Ventilator / Non Ventilator)</label>
                </div>
                {roomFormHasSubs ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-teal-50 text-teal-700">Sub-Bagian</span>
                      <div className="flex-1 h-px bg-slate-100" />
                      <button type="button" onClick={() => setRoomFormSubs([...roomFormSubs, { nama_sub: "", kapasitas_bed: "1" }])} className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-1 rounded-lg transition">
                        <Plus className="h-2.5 w-2.5" /> Tambah Sub
                      </button>
                    </div>
                    {roomFormSubs.map((sub, idx) => (
                      <div key={idx} className="flex items-end gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <div className="flex-1">
                          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Nama Sub</label>
                          <input type="text" required value={sub.nama_sub} onChange={(e) => { const u = [...roomFormSubs]; u[idx] = { ...u[idx], nama_sub: e.target.value }; setRoomFormSubs(u); }} placeholder="Contoh: Ventilator" className="w-full px-2 py-1.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-lg focus:outline-none focus:border-emerald-400" />
                        </div>
                        <div className="w-16">
                          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">TT</label>
                          <input type="number" required min="1" value={sub.kapasitas_bed} onChange={(e) => { const u = [...roomFormSubs]; u[idx] = { ...u[idx], kapasitas_bed: e.target.value }; setRoomFormSubs(u); }} className="w-full px-2 py-1.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-lg focus:outline-none focus:border-emerald-400" />
                        </div>
                        {roomFormSubs.length > 1 && (
                          <button type="button" onClick={() => setRoomFormSubs(roomFormSubs.filter((_, i) => i !== idx))} className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200 transition mb-0.5">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    <div className="p-2 bg-emerald-50 border border-emerald-100 rounded-lg text-[9px] text-emerald-700 font-medium">
                      Total TT: {roomFormSubs.reduce((s, sub) => s + (parseInt(sub.kapasitas_bed) || 0), 0)} tempat tidur
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Kapasitas Bed</label>
                    <div className="relative">
                      <Bed className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input type="number" required min="1" value={roomFormKapasitas} onChange={(e) => setRoomFormKapasitas(e.target.value)} className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition" />
                    </div>
                  </div>
                )}
              </div>
              {/* Footer */}
              <div className="sticky bottom-0 flex-shrink-0 px-6 py-4 bg-white border-t border-slate-100 flex gap-3">
                <button type="button" disabled={roomFormLoading} onClick={() => setIsRoomEditOpen(false)} className="flex-1 py-2.5 px-4 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold transition disabled:opacity-50 cursor-pointer">Batal</button>
                <button type="submit" disabled={roomFormLoading} className="flex-1 py-2.5 px-4 bg-gradient-to-r from-teal-600 to-green-700 hover:from-teal-700 hover:to-green-800 text-white rounded-xl text-xs font-bold shadow-lg shadow-teal-600/25 transition disabled:opacity-80 flex items-center justify-center gap-2 cursor-pointer">
                  {roomFormLoading ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /><span>Menyimpan...</span></> : <><span>Simpan Perubahan</span><ChevronRight className="h-3.5 w-3.5" /></>}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={deleteType === "patient" ? handleDeletePatient : handleDeleteRoom}
        title={deleteType === "patient" ? "Hapus Data Pasien" : "Hapus Kamar"}
        message={deleteType === "patient" ? "Apakah Anda yakin ingin menghapus data pasien ini secara permanen?" : "Apakah Anda yakin ingin menghapus kamar ini secara permanen?"}
        itemName={deleteName}
        isLoading={deleteLoading}
      />

      {/* Edit Ward Modal */}
      {isEditWardOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => { if (!editWardLoading) setIsEditWardOpen(false); }} />
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-5 bg-gradient-to-r from-emerald-600 to-teal-700 flex items-center justify-between">
              <div className="flex items-center gap-3 text-white">
                <Pencil className="h-5 w-5" />
                <div>
                  <h3 className="font-extrabold text-sm">Edit Nama Bangsal / Lokasi</h3>
                  <p className="text-[10px] text-white/70">Ubah nama lantai, gedung, atau sayap bangsal ini</p>
                </div>
              </div>
              <button onClick={() => setIsEditWardOpen(false)} disabled={editWardLoading} className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 text-white rounded-xl transition cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditWard} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Nama Bangsal / Lokasi Physical</label>
                <input
                  type="text"
                  required
                  value={editWardName}
                  onChange={(e) => setEditWardName(e.target.value)}
                  placeholder="Contoh: Lt 6 Gedung 2 Sayap Kiri"
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 text-slate-800 text-xs rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 transition"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" disabled={editWardLoading} onClick={() => setIsEditWardOpen(false)} className="flex-1 py-2.5 px-4 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold transition">Batal</button>
                <button type="submit" disabled={editWardLoading} className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2">
                  {editWardLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Simpan Nama"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Toast */}
      <Toast
        show={toast.show}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, show: false }))}
      />
    </div>
  );
}
