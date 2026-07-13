import { auth } from "@/auth";
import { db } from "@/lib/db";
import { calculateIndicators } from "@/lib/indicators";
import * as XLSX from "xlsx";

export const GET = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const monthStr = searchParams.get("month");
    const yearStr = searchParams.get("year");

    const today = new Date();
    const month = monthStr ? parseInt(monthStr) : today.getMonth() + 1;
    const year = yearStr ? parseInt(yearStr) : today.getFullYear();

    // 1. Calculate / Get indicators
    const report = await calculateIndicators(month, year);

    // 2. Fetch all patients active or discharged in this month
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
    
    const patients = await db.patient.findMany({
      where: {
        tanggal_masuk: { lte: monthEnd },
        OR: [
          { tanggal_keluar: null },
          { tanggal_keluar: { gte: monthStart } }
        ]
      },
      include: {
        ward: { select: { nama_bangsal: true, kelas: true } }
      },
      orderBy: { tanggal_masuk: "desc" }
    });

    // 3. Create Workbook
    const wb = XLSX.utils.book_new();

    // Sheet 1: Indicators Summary
    const indicatorRows = [
      ["LAPORAN INDIKATOR PELAYANAN RAWAT INAP (HOSPIA)"],
      [`Periode: ${month}/${year}`],
      [],
      ["Bangsal / Unit", "Kelas", "Kapasitas Bed (TT)", "BOR (%)", "ALOS (Hari)", "TOI (Hari)", "BTO (Kali)", "Avg LOS (Hari)"]
    ];

    // Add ward rows
    report.wards.forEach((w: any) => {
      const dbWard = report.wards.find((x: any) => x.wardId === w.wardId);
      const kelas = patients.find(p => p.id_bangsal === w.wardId)?.ward?.kelas || "-";
      indicatorRows.push([
        w.nama_bangsal,
        kelas,
        w.tt.toString(),
        w.BOR.toFixed(1),
        w.ALOS.toFixed(1),
        w.TOI.toFixed(1),
        w.BTO.toFixed(1),
        w.LOS.toFixed(1)
      ]);
    });

    // Add hospital wide total
    indicatorRows.push([]);
    indicatorRows.push([
      "TOTAL RUMAH SAKIT",
      "-",
      report.totalRS.tt.toString(),
      report.totalRS.BOR.toFixed(1),
      report.totalRS.ALOS.toFixed(1),
      report.totalRS.TOI.toFixed(1),
      report.totalRS.BTO.toFixed(1),
      report.totalRS.LOS.toFixed(1)
    ]);

    const wsIndicators = XLSX.utils.aoa_to_sheet(indicatorRows);
    XLSX.utils.book_append_sheet(wb, wsIndicators, "Ringkasan Indikator");

    // Sheet 2: Patient details
    const patientHeaders = [
      ["DAFTAR PASIEN RAWAT INAP"],
      [`Periode: ${month}/${year}`],
      [],
      ["No. RM", "Nama Pasien", "Umur", "Tanggal Lahir", "Diagnosa", "Penjaminan", "Dokter DPJP", "Bangsal", "Kelas", "Tanggal Masuk", "Tanggal Keluar", "Status"]
    ];

    const patientRows = patients.map(p => [
      p.no_rm,
      p.nama,
      p.umur !== null && p.umur !== undefined ? `${p.umur} Tahun` : "-",
      p.tanggal_lahir ? new Date(p.tanggal_lahir).toLocaleDateString("id-ID") : "-",
      p.diagnosa || "-",
      p.cara_bayar || "-",
      p.dokter_dpjp || "-",
      p.ward?.nama_bangsal || "-",
      p.ward?.kelas || "-",
      p.tanggal_masuk.toLocaleDateString("id-ID"),
      p.tanggal_keluar ? p.tanggal_keluar.toLocaleDateString("id-ID") : "-",
      p.status
    ]);

    const wsPatients = XLSX.utils.aoa_to_sheet([...patientHeaders, ...patientRows]);
    XLSX.utils.book_append_sheet(wb, wsPatients, "Daftar Pasien");

    // Generate buffer
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    const fileName = `Hospia_Report_${month}_${year}.xlsx`;

    return new Response(buf, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (error: any) {
    return new Response(error.message || "Failed to export Excel", { status: 500 });
  }
}) as any;
