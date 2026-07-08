import { auth } from "@/auth";
import { db } from "@/lib/db";

export const GET = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const today = new Date();
    const alerts: any[] = [];

    // 1. Check full wards
    const wards = await db.ward.findMany({
      include: {
        patients: {
          where: { status: "Dirawat" }
        }
      }
    });

    for (const w of wards) {
      const activeCount = w.patients.length;
      const totalBeds = w.jumlah_tempat_tidur;
      if (totalBeds > 0 && activeCount >= totalBeds) {
        alerts.push({
          id: `ward-full-${w.id}`,
          type: "warning",
          title: "Kapasitas Penuh!",
          message: `Bangsal ${w.nama_bangsal} (${w.kelas}) telah terisi penuh (${activeCount}/${totalBeds} Bed).`,
          rawTime: new Date().toISOString(),
        });
      }
    }

    // 2. Fetch 5 most recent patient admissions
    const recentAdmissions = await db.patient.findMany({
      take: 5,
      orderBy: { tanggal_masuk: "desc" },
      include: {
        ward: { select: { nama_bangsal: true, kelas: true } },
        createdBy: { select: { username: true, role: true } }
      }
    });

    for (const p of recentAdmissions) {
      const admitDate = new Date(p.tanggal_masuk);
      const hoursAgo = (today.getTime() - admitDate.getTime()) / (1000 * 60 * 60);

      // Only show if within the last 7 days
      if (hoursAgo <= 24 * 7) {
        const creatorRole = p.createdBy?.role === "admin" ? "Admin" : "Perawat";
        const creatorName = p.createdBy?.username || "Sistem";
        alerts.push({
          id: `admit-${p.id}`,
          type: "info_admission",
          title: "Pasien Masuk Baru",
          message: `${p.nama} masuk ke bangsal ${p.ward?.nama_bangsal || "-"} (${p.ward?.kelas || "-"}), didaftarkan oleh ${creatorName} (${creatorRole}).`,
          rawTime: admitDate.toISOString(),
        });
      }
    }

    // 3. Fetch 5 most recent patient discharges
    const recentDischarges = await db.patient.findMany({
      where: { tanggal_keluar: { not: null } },
      take: 5,
      orderBy: { tanggal_keluar: "desc" },
      include: {
        ward: { select: { nama_bangsal: true, kelas: true } },
        updatedBy: { select: { username: true, role: true } }
      }
    });

    for (const p of recentDischarges) {
      if (!p.tanggal_keluar) continue;
      const dischargeDate = new Date(p.tanggal_keluar);
      const hoursAgo = (today.getTime() - dischargeDate.getTime()) / (1000 * 60 * 60);

      if (hoursAgo <= 24 * 7) {
        const updaterRole = p.updatedBy?.role === "admin" ? "Admin" : "Perawat";
        const updaterName = p.updatedBy?.username || "Sistem";
        alerts.push({
          id: `discharge-${p.id}`,
          type: "info_discharge",
          title: "Pasien Keluar (Discharge)",
          message: `${p.nama} telah keluar dari bangsal ${p.ward?.nama_bangsal || "-"} (${p.ward?.kelas || "-"}), diproses oleh ${updaterName} (${updaterRole}).`,
          rawTime: dischargeDate.toISOString(),
        });
      }
    }

    // Sort: Warning first, then by time desc
    const sortedAlerts = alerts.sort((a, b) => {
      if (a.type === "warning" && b.type !== "warning") return -1;
      if (a.type !== "warning" && b.type === "warning") return 1;
      return new Date(b.rawTime).getTime() - new Date(a.rawTime).getTime();
    });

    return Response.json(sortedAlerts.slice(0, 8));
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to fetch notifications" }, { status: 500 });
  }
}) as any;
