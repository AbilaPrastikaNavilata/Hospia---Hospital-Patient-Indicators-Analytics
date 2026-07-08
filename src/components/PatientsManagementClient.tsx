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
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { Toast, ToastType } from "./Toast";
import { PatientFormModal } from "./PatientFormModal";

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
  umur?: number | null;
  tanggal_lahir?: string | null;
  diagnosa?: string | null;
  cara_bayar?: string | null;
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
  const selectedStatus = "Dirawat";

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
  const [formWardId, setFormWardId] = useState("");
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
    setFormWardId(p.id_bangsal);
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
          id_bangsal: formWardId,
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
      await fetchPatients();
      showToast(`Pasien ${formNama} berhasil ditambahkan`, "success");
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
      setSelectedPatient(null);
      await fetchPatients();
      showToast(`Data pasien ${formNama} berhasil diperbarui`, "success");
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
      fetchPatients();
      setDeleteId(null);
    } catch (err: any) {
      showToast(err.message || "Gagal menghapus pasien", "error");
    } finally {
      setDeleteLoading(false);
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
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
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

        {/* Total stats */}
        <div className="text-right text-xs font-bold text-slate-500 pr-2">
          Total: {patients.length} Pasien aktif ditemukan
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
                  <th className="py-3 px-5">Nama / Diagnosa</th>
                  <th className="py-3 px-5">Umur / Tgl. Lahir</th>
                  <th className="py-3 px-5">Cara Bayar</th>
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
                      <div>{patient.nama}</div>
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
                        onClick={() => confirmDeletePatient(patient.id, patient.nama)}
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
      <PatientFormModal
        mode="add"
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSubmit={handleAddPatient}
        formLoading={formLoading}
        formError={formError}
        wards={wards}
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
        formTipeKamar={formTipeKamar} setFormTipeKamar={setFormTipeKamar}
        calculateAge={calculateAge}
      />


      {/* Edit Patient Modal */}
      <PatientFormModal
        mode="edit"
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleEditPatient}
        formLoading={formLoading}
        formError={formError}
        wards={wards}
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
        formTipeKamar={formTipeKamar} setFormTipeKamar={setFormTipeKamar}
        calculateAge={calculateAge}
        createdBy={selectedPatient?.createdBy?.username}
        updatedBy={selectedPatient?.updatedBy?.username}
      />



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
