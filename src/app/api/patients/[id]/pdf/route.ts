import { auth } from "@/auth";
import { db } from "@/lib/db";

export const GET = auth(async (req, ctx: any) => {
  if (!req.auth || !req.auth.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { id } = await ctx.params;

  try {
    const patient = await db.patient.findUnique({
      where: { id },
      include: {
        ward: true,
        room: true,
        createdBy: { select: { username: true, role: true } },
        updatedBy: { select: { username: true, role: true } },
      },
    });

    if (!patient) {
      return new Response("Pasien tidak ditemukan", { status: 404 });
    }

    const formatDate = (d: Date | null | undefined) => {
      if (!d) return "-";
      return new Date(d).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
    };

    const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Berkas Pasien - ${patient.nama} (${patient.no_rm})</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      margin: 40px;
      color: #1e293b;
      background: #fff;
      font-size: 13px;
      line-height: 1.5;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 3px double #0f766e;
      padding-bottom: 15px;
      margin-bottom: 25px;
    }
    .hospital-title {
      font-size: 20px;
      font-weight: bold;
      color: #0f766e;
      margin: 0;
      letter-spacing: 0.5px;
    }
    .hospital-sub {
      font-size: 11px;
      color: #64748b;
      margin-top: 3px;
    }
    .doc-title {
      text-align: center;
      font-size: 16px;
      font-weight: bold;
      text-transform: uppercase;
      margin-bottom: 20px;
      color: #334155;
      background: #f1f5f9;
      padding: 8px;
      border-radius: 6px;
      letter-spacing: 1px;
    }
    .section-title {
      font-size: 13px;
      font-weight: bold;
      color: #0f766e;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 4px;
      margin-top: 20px;
      margin-bottom: 12px;
      text-transform: uppercase;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 15px;
    }
    td {
      padding: 6px 8px;
      vertical-align: top;
    }
    td.label {
      width: 30%;
      font-weight: bold;
      color: #475569;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
    }
    td.value {
      width: 70%;
      border: 1px solid #e2e8f0;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: bold;
    }
    .badge-bpjs { background: #dbeafe; color: #1e40af; }
    .badge-asuransi { background: #f3e8ff; color: #6b21a8; }
    .badge-umum { background: #f1f5f9; color: #334155; }
    .catatan-box {
      background: #fffbeb;
      border: 1px solid #fde68a;
      padding: 12px;
      border-radius: 8px;
      color: #92400e;
      font-size: 12px;
      margin-top: 10px;
    }
    .footer {
      margin-top: 40px;
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #64748b;
    }
    .signature-box {
      text-align: center;
      width: 200px;
    }
    .signature-space {
      height: 60px;
    }
    .no-print {
      margin-bottom: 20px;
      text-align: right;
    }
    .btn-print {
      background: #0d9488;
      color: white;
      border: none;
      padding: 8px 16px;
      font-size: 12px;
      font-weight: bold;
      border-radius: 6px;
      cursor: pointer;
    }
    @media print {
      .no-print { display: none; }
      body { margin: 0; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()" class="btn-print">🖨️ Cetak / Simpan PDF Berkas</button>
  </div>

  <div class="header">
    <div>
      <div class="hospital-title">RS HOSPIA ANALYTICS</div>
      <div class="hospital-sub">Sistem Informasi Manajemen Pelayanan & Rawat Inap</div>
    </div>
    <div style="text-align: right;">
      <div style="font-size: 14px; font-weight: bold; color: #0f766e;">RINGKASAN DATA PASIEN</div>
      <div style="font-size: 11px; color: #64748b;">Dicetak pada: ${new Date().toLocaleString("id-ID")}</div>
    </div>
  </div>

  <div class="doc-title">BERKAS INFOMASI PASIEN RAWAT INAP</div>

  <div class="section-title">1. IDENTITAS PASIEN</div>
  <table>
    <tr>
      <td class="label">Nama Lengkap Pasien</td>
      <td class="value"><strong>${patient.nama}</strong></td>
    </tr>
    <tr>
      <td class="label">No. Rekam Medis (RM)</td>
      <td class="value"><strong>${patient.no_rm}</strong></td>
    </tr>
    <tr>
      <td class="label">Jenis Kelamin</td>
      <td class="value">${patient.jenis_kelamin || "-"}</td>
    </tr>
    <tr>
      <td class="label">Umur / Tanggal Lahir</td>
      <td class="value">${patient.umur ? `${patient.umur} Tahun` : "-"} (${formatDate(patient.tanggal_lahir)})</td>
    </tr>
    <tr>
      <td class="label">Asal Pasien (Rujukan/Unit)</td>
      <td class="value"><strong>${patient.asal_pasien || "-"}</strong></td>
    </tr>
  </table>

  <div class="section-title">2. RINCIAN PERAWATAN & BANGSAL</div>
  <table>
    <tr>
      <td class="label">Bangsal / Lokasi</td>
      <td class="value">${patient.ward?.nama_bangsal || "-"}</td>
    </tr>
    <tr>
      <td class="label">Kamar & Bed</td>
      <td class="value"><strong>${patient.room?.nama_kamar || "-"} ${patient.no_bed ? `(Bed ${patient.no_bed})` : ""}</strong></td>
    </tr>
    <tr>
      <td class="label">Tanggal Masuk Rawat Inap</td>
      <td class="value">${formatDate(patient.tanggal_masuk)}</td>
    </tr>
    <tr>
      <td class="label">Tanggal Keluar / Status</td>
      <td class="value">${patient.tanggal_keluar ? formatDate(patient.tanggal_keluar) : `<strong>${patient.status}</strong>`}</td>
    </tr>
    <tr>
      <td class="label">Dokter DPJP Penanggung Jawab</td>
      <td class="value"><strong>${patient.dokter_dpjp || "-"}</strong></td>
    </tr>
    <tr>
      <td class="label">Diagnosa Masuk Medis</td>
      <td class="value" style="color: #b91c1c; font-weight: bold;">${patient.diagnosa || "-"}</td>
    </tr>
    <tr>
      <td class="label">Rencana Pemulangan</td>
      <td class="value" style="color: #0d9488; font-weight: bold;">${patient.rencana_pulang || "-"}</td>
    </tr>
  </table>

  <div class="section-title">3. PENJAMINAN & JAMINAN</div>
  <table>
    <tr>
      <td class="label">Cara Pembayaran / Penjamin</td>
      <td class="value">
        <span class="badge ${
          patient.cara_bayar === 'BPJS' ? 'badge-bpjs' :
          patient.cara_bayar === 'Asuransi' ? 'badge-asuransi' : 'badge-umum'
        }">${patient.cara_bayar || "Umum"}</span>
      </td>
    </tr>
    <tr>
      <td class="label">Limit Plafond Asuransi</td>
      <td class="value">${patient.limit_asuransi || "-"}</td>
    </tr>
    <tr>
      <td class="label">Hak Kelas Jaminan</td>
      <td class="value">${patient.hak_kelas || "-"}</td>
    </tr>
  </table>

  <div class="section-title">4. CATATAN KHUSUS PASIEN</div>
  <div class="catatan-box">
    <strong>Catatan Perawat / Dokter:</strong><br>
    ${patient.catatan ? patient.catatan : "<em>Tidak ada catatan khusus untuk pasien ini.</em>"}
  </div>

  <div class="footer">
    <div>
      <p>Petugas Input: ${patient.createdBy?.username || "-"}</p>
      <p>Pembaruan Terakhir: ${patient.updatedBy?.username || "-"}</p>
    </div>
    <div class="signature-box">
      <p>Petugas Penanggung Jawab,</p>
      <div class="signature-space"></div>
      <p>__________________________</p>
    </div>
  </div>

  <script>
    window.onload = function() {
      // Automatic trigger print dialog if requested
      if (window.location.search.includes('print=true')) {
        window.print();
      }
    };
  </script>
</body>
</html>`;

    return new Response(htmlContent, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
      },
    });
  } catch (error: any) {
    return new Response("Gagal membuat berkas PDF pasien: " + error.message, { status: 500 });
  }
}) as any;
