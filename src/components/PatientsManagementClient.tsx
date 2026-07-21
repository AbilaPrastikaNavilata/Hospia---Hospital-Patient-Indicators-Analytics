"use client";

import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Loader2,
  CheckCircle,
  Clock,
  Building2,
  FileText,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { Toast, ToastType } from "./Toast";
import { PatientFormModal } from "./PatientFormModal";

interface SubRoom {
  id: string;
  nama_sub: string;
  kapasitas_bed: number;
}

interface RoomPatient {
  no_bed: number | null;
  status: string;
}

interface Room {
  id: string;
  nama_kamar: string;
  kapasitas_bed: number;
  sub_rooms: SubRoom[];
  patients: RoomPatient[];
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
  jenis_kelamin?: string | null;
  ward?: { nama_bangsal: string; kelas: string };
  room?: { nama_kamar: string } | null;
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
}

interface Ward {
  id: string;
  nama_bangsal: string;
  kelas: string;
  gedung?: string;
  status_aktif: boolean;
}

export default function PatientsManagementClient() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "admin";
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") || "";

  const [patients, setPatients] = useState<Patient[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search & Filter State
  const [search, setSearch] = useState(initialSearch);
  const [selectedWard, setSelectedWard] = useState("");
  const selectedStatus = "Dirawat";

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

  // Delete modal & Toast states
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; message: string; type: ToastType }>({
    show: false, message: "", type: "success",
  });

  const showToast = (message: string, type: ToastType = "success") => {
    setToast({ show: true, message, type });
  };

  // Form states
  const [formNama, setFormNama] = useState("");
  const [formNoRm, setFormNoRm] = useState("");
  const [formWardId, setFormWardId] = useState("");
  const [formTanggalMasuk, setFormTanggalMasuk] = useState("");
  const [formTanggalKeluar, setFormTanggalKeluar] = useState("");
  const [formDokterDpjp, setFormDokterDpjp] = useState("");
  const [formJenisKelamin, setFormJenisKelamin] = useState("");
  const [formIdKamar, setFormIdKamar] = useState("");
  const [formNoBed, setFormNoBed] = useState("");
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
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age >= 0 ? age.toString() : "";
  };

  useEffect(() => { fetchWards(); }, []);

  useEffect(() => {
    const urlQuery = searchParams.get("search");
    if (urlQuery !== null && urlQuery !== search) setSearch(urlQuery);
  }, [searchParams]);

  useEffect(() => { fetchPatients(); }, [search, selectedWard, selectedStatus]);

  // Fetch rooms saat ward form berubah
  useEffect(() => {
    if (formWardId) {
      fetch(`/api/wards/${formWardId}/rooms`)
        .then(r => r.ok ? r.json() : [])
        .then(data => setRooms(data))
        .catch(() => setRooms([]));
    } else {
      setRooms([]);
    }
  }, [formWardId]);

  const fetchWards = async () => {
    try {
      const res = await fetch("/api/wards");
      if (res.ok) setWards(await res.json());
    } catch (err) {
      console.error("Failed to load wards", err);
    }
  };

  const fetchPatients = async () => {
    setLoading(true); setError("");
    try {
      const queryParams = new URLSearchParams();
      if (search) queryParams.append("search", search);
      if (selectedWard) queryParams.append("wardId", selectedWard);
      if (selectedStatus) queryParams.append("status", selectedStatus);
      const res = await fetch(`/api/patients?${queryParams.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil data pasien");
      setPatients(await res.json());
    } catch (err: any) {
      setError(err.message || "Gagal memuat pasien");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setFormNama(""); setFormNoRm("");
    setFormWardId(wards.length > 0 ? wards[0].id : "");
    setFormTanggalMasuk(new Date().toISOString().split("T")[0]);
    setFormTanggalKeluar(""); setFormDokterDpjp("");
    setFormJenisKelamin(""); setFormIdKamar(""); setFormNoBed("");
    setFormUmur(""); setFormTanggalLahir("");
    setFormDiagnosa(""); setFormCaraBayar("Umum");
    setFormError(""); setIsAddOpen(true);
  };

  const handleOpenEdit = (p: Patient) => {
    setSelectedPatient(p);
    setFormNama(p.nama); setFormNoRm(p.no_rm);
    setFormWardId(p.id_bangsal);
    setFormTanggalMasuk(new Date(p.tanggal_masuk).toISOString().split("T")[0]);
    setFormTanggalKeluar(p.tanggal_keluar ? new Date(p.tanggal_keluar).toISOString().split("T")[0] : "");
    setFormDokterDpjp(p.dokter_dpjp || "");
    setFormJenisKelamin(p.jenis_kelamin || "");
    setFormIdKamar(p.id_kamar || "");
    setFormNoBed(p.no_bed ? p.no_bed.toString() : "");
    setFormUmur(p.umur ? p.umur.toString() : "");
    setFormTanggalLahir(p.tanggal_lahir ? new Date(p.tanggal_lahir).toISOString().split("T")[0] : "");
    setFormDiagnosa(p.diagnosa || "");
    setFormCaraBayar(p.cara_bayar || "Umum");
    setFormError(""); setIsEditOpen(true);
  };

  const handleAddPatient = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError(""); setFormLoading(true);
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: formNama, no_rm: formNoRm, id_bangsal: formWardId,
          tanggal_masuk: formTanggalMasuk, tanggal_keluar: formTanggalKeluar || null,
          dokter_dpjp: formDokterDpjp || null,
          jenis_kelamin: formJenisKelamin || null,
          id_kamar: formIdKamar || null,
          no_bed: formNoBed ? parseInt(formNoBed) : null,
          umur: formUmur ? parseInt(formUmur) : null,
          tanggal_lahir: formTanggalLahir || null,
          diagnosa: formDiagnosa || null, cara_bayar: formCaraBayar,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal menyimpan data pasien");
      setIsAddOpen(false);
      await fetchPatients();
      showToast(`Pasien ${formNama} berhasil ditambahkan`);
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditPatient = async (e: React.FormEvent) => {
    e.preventDefault(); if (!selectedPatient) return;
    setFormError(""); setFormLoading(true);
    try {
      const res = await fetch(`/api/patients/${selectedPatient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: formNama, no_rm: formNoRm, id_bangsal: formWardId,
          tanggal_masuk: formTanggalMasuk, tanggal_keluar: formTanggalKeluar || null,
          dokter_dpjp: formDokterDpjp || null,
          jenis_kelamin: formJenisKelamin || null,
          id_kamar: formIdKamar || null,
          no_bed: formNoBed ? parseInt(formNoBed) : null,
          umur: formUmur ? parseInt(formUmur) : null,
          tanggal_lahir: formTanggalLahir || null,
          diagnosa: formDiagnosa || null, cara_bayar: formCaraBayar,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal memperbarui data pasien");
      setIsEditOpen(false); setSelectedPatient(null);
      await fetchPatients();
      showToast(`Data pasien ${formNama} berhasil diperbarui`);
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDeletePatient = (id: string, name: string) => {
    setDeleteId(id); setDeleteName(name);
  };

  const handleDeletePatient = async () => {
    if (!deleteId) return; setDeleteLoading(true);
    try {
      const res = await fetch(`/api/patients/${deleteId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Gagal menghapus pasien");
      }
      showToast("Data pasien berhasil dihapus");
      fetchPatients(); setDeleteId(null);
    } catch (err: any) {
      showToast(err.message || "Gagal menghapus pasien", "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">Kelola Data Pasien</h1>
          <p className="text-xs text-slate-400 mt-1">Manajemen pendaftaran, status rawat, dan histori pasien rawat inap RS.</p>
        </div>
        {isAdmin && (
          <button onClick={handleOpenAdd} className="flex items-center gap-2 py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/10 transition w-full sm:w-auto justify-center">
            <Plus className="h-4 w-4" /><span>Tambah Pasien Baru</span>
          </button>
        )}
      </div>

      {/* Filter & Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="relative">
          <input type="text" placeholder="Cari nama atau No. RM..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 pr-4 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition" />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>
        <div className="relative">
          <select value={selectedWard} onChange={e => setSelectedWard(e.target.value)} className="appearance-none w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white cursor-pointer">
            <option value="">Semua Bangsal</option>
            {wards.map(w => <option key={w.id} value={w.id}>[{w.gedung || "Gedung 1"}] {w.nama_bangsal}</option>)}
          </select>
          <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
        </div>
        <div className="text-right text-xs font-bold text-slate-500 pr-2">Total: {patients.length} Pasien aktif</div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-64 flex items-center justify-center text-slate-400 gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            <span className="text-xs font-medium">Memuat data pasien...</span>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-600 text-xs font-semibold">{error}</div>
        ) : patients.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium">Tidak ada data pasien yang cocok.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider">
                  <th className="py-3 px-5">No. RM</th>
                  <th className="py-3 px-5">Nama / Diagnosa</th>
                  <th className="py-3 px-5">Umur / L-P</th>
                  <th className="py-3 px-5">Penjaminan</th>
                  <th className="py-3 px-5">Bangsal / Kamar</th>
                  <th className="py-3 px-5">Dokter DPJP</th>
                  <th className="py-3 px-5">Tgl. Masuk</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map(patient => (
                  <tr key={patient.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-slate-800">{patient.no_rm}</td>
                    <td className="py-3.5 px-5 font-semibold text-slate-700 max-w-[200px]">
                      <div className="truncate" title={patient.nama}>{patient.nama}</div>
                      {patient.diagnosa && <div className="text-[10px] text-rose-600 font-bold mt-0.5 truncate" title={patient.diagnosa}>Dx: {patient.diagnosa}</div>}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-600">
                      <div>{patient.umur ? `${patient.umur} Thn` : "-"}</div>
                      {patient.jenis_kelamin && <div className="text-[10px] text-slate-400">{patient.jenis_kelamin}</div>}
                    </td>
                    <td className="py-3.5 px-5">
                      {patient.cara_bayar === "BPJS" && <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-100">BPJS</span>}
                      {patient.cara_bayar === "Asuransi" && <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-100">Asuransi</span>}
                      {patient.cara_bayar === "Umum" && <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-50 text-slate-700 border border-slate-200">Umum</span>}
                      {!patient.cara_bayar && <span className="text-slate-300 italic">-</span>}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-600">
                      {patient.ward ? (
                        <div>
                          <div>{patient.ward.nama_bangsal}</div>
                          {patient.room && <div className="text-[10px] text-slate-400">{patient.room.nama_kamar}{patient.no_bed ? ` · Bed ${patient.no_bed}` : ""}</div>}
                        </div>
                      ) : "-"}
                    </td>
                    <td className="py-3.5 px-5 font-medium text-slate-500">{patient.dokter_dpjp || <span className="text-slate-300 italic">-</span>}</td>
                    <td className="py-3.5 px-5 font-semibold text-slate-500">{new Date(patient.tanggal_masuk).toLocaleDateString("id-ID")}</td>
                    <td className="py-3.5 px-5">
                      {patient.status === "Dirawat"
                        ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100"><CheckCircle className="h-3 w-3" />Dirawat</span>
                        : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold bg-slate-100 text-slate-600 border border-slate-200"><Clock className="h-3 w-3" />Keluar</span>
                      }
                    </td>
                    <td className="py-3.5 px-5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <a
                          href={`/api/patients/${patient.id}/pdf`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 bg-slate-50 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition"
                          title="Download Berkas PDF Pasien"
                        >
                          <FileText className="h-3.5 w-3.5 text-emerald-600" />
                        </a>
                        {isAdmin && <button onClick={() => handleOpenEdit(patient)} className="p-1.5 bg-slate-50 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg border border-slate-200/60 transition" title="Edit"><Edit2 className="h-3.5 w-3.5" /></button>}
                        {isAdmin && <button onClick={() => confirmDeletePatient(patient.id, patient.nama)} className="p-1.5 bg-slate-50 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-slate-200/60 transition" title="Hapus"><Trash2 className="h-3.5 w-3.5" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Patient Modal */}
      <PatientFormModal
        mode="add" isOpen={isAddOpen} onClose={() => setIsAddOpen(false)}
        onSubmit={handleAddPatient} formLoading={formLoading} formError={formError}
        wards={wards} rooms={rooms}
        formNama={formNama} setFormNama={setFormNama}
        formNoRm={formNoRm} setFormNoRm={setFormNoRm}
        formWardId={formWardId} setFormWardId={setFormWardId}
        formTanggalMasuk={formTanggalMasuk} setFormTanggalMasuk={setFormTanggalMasuk}
        formTanggalKeluar={formTanggalKeluar} setFormTanggalKeluar={setFormTanggalKeluar}
        formTanggalLahir={formTanggalLahir} setFormTanggalLahir={setFormTanggalLahir}
        formUmur={formUmur} setFormUmur={setFormUmur}
        formDiagnosa={formDiagnosa} setFormDiagnosa={setFormDiagnosa}
        formCaraBayar={formCaraBayar} setFormCaraBayar={setFormCaraBayar}
        formDokterDpjp={formDokterDpjp} setFormDokterDpjp={setFormDokterDpjp}
        formJenisKelamin={formJenisKelamin} setFormJenisKelamin={setFormJenisKelamin}
        formIdKamar={formIdKamar} setFormIdKamar={setFormIdKamar}
        formNoBed={formNoBed} setFormNoBed={setFormNoBed}
        calculateAge={calculateAge}
      />

      {/* Edit Patient Modal */}
      <PatientFormModal
        mode="edit" isOpen={isEditOpen} onClose={() => setIsEditOpen(false)}
        onSubmit={handleEditPatient} formLoading={formLoading} formError={formError}
        wards={wards} rooms={rooms}
        formNama={formNama} setFormNama={setFormNama}
        formNoRm={formNoRm} setFormNoRm={setFormNoRm}
        formWardId={formWardId} setFormWardId={setFormWardId}
        formTanggalMasuk={formTanggalMasuk} setFormTanggalMasuk={setFormTanggalMasuk}
        formTanggalKeluar={formTanggalKeluar} setFormTanggalKeluar={setFormTanggalKeluar}
        formTanggalLahir={formTanggalLahir} setFormTanggalLahir={setFormTanggalLahir}
        formUmur={formUmur} setFormUmur={setFormUmur}
        formDiagnosa={formDiagnosa} setFormDiagnosa={setFormDiagnosa}
        formCaraBayar={formCaraBayar} setFormCaraBayar={setFormCaraBayar}
        formDokterDpjp={formDokterDpjp} setFormDokterDpjp={setFormDokterDpjp}
        formJenisKelamin={formJenisKelamin} setFormJenisKelamin={setFormJenisKelamin}
        formIdKamar={formIdKamar} setFormIdKamar={setFormIdKamar}
        formNoBed={formNoBed} setFormNoBed={setFormNoBed}
        calculateAge={calculateAge}
        createdBy={selectedPatient?.createdBy?.username}
        updatedBy={selectedPatient?.updatedBy?.username}
      />

      <DeleteConfirmModal
        isOpen={deleteId !== null} onClose={() => setDeleteId(null)}
        onConfirm={handleDeletePatient} title="Hapus Data Pasien"
        itemName={deleteName}
        message="Apakah Anda yakin ingin menghapus data pasien ini secara permanen? Tindakan ini tidak dapat dibatalkan."
        isLoading={deleteLoading}
      />

      <Toast show={toast.show} message={toast.message} type={toast.type} onClose={() => setToast(prev => ({ ...prev, show: false }))} />
    </div>
  );
}
