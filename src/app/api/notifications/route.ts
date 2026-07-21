import { auth } from "@/auth";
import { db } from "@/lib/db";

export const GET = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const today = new Date();
    const alerts: any[] = [];

    // 1. Alert Kapasitas Bed (Penuh / Kritis >= 85%)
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
      if (totalBeds > 0) {
        const percentage = (activeCount / totalBeds) * 100;
        if (activeCount >= totalBeds) {
          alerts.push({
            id: `ward-full-${w.id}`,
            type: "urgent",
            title: "🚨 Kapasitas Penuh (100%)",
            message: `${w.nama_bangsal} telah terisi penuh (${activeCount}/${totalBeds} Bed).`,
            link: `/dashboard/wards/${w.id}`,
            rawTime: new Date().toISOString(),
          });
        } else if (percentage >= 85) {
          alerts.push({
            id: `ward-critical-${w.id}`,
            type: "warning",
            title: "⚠️ Kapasitas Kritis (>85%)",
            message: `${w.nama_bangsal} sisa ${totalBeds - activeCount} Bed kosong (${activeCount}/${totalBeds} Bed).`,
            link: `/dashboard/wards/${w.id}`,
            rawTime: new Date().toISOString(),
          });
        }
      }
    }

    // 2. Pasien di Waiting List (WL RUANGAN / WL TINDAKAN)
    const wlPatients = await db.patient.findMany({
      where: {
        status: "Dirawat",
        room: {
          nama_kamar: { in: ["WL RUANGAN", "WL TINDAKAN"] }
        }
      },
      include: {
        ward: { select: { id: true, nama_bangsal: true } },
        room: { select: { nama_kamar: true } }
      }
    });

    if (wlPatients.length > 0) {
      for (const p of wlPatients) {
        alerts.push({
          id: `wl-patient-${p.id}`,
          type: "waiting_list",
          title: `🟡 Pasien di ${p.room?.nama_kamar}`,
          message: `${p.nama} (${p.no_rm}) di ${p.room?.nama_kamar} bangsal ${p.ward?.nama_bangsal || "-"} menantikan bed.`,
          link: `/dashboard/wards/${p.id_bangsal}`,
          rawTime: p.createdAt.toISOString(),
        });
      }
    }

    // 3. Pasien Rencana Pulang (Rencana Pulang terisi & tidak null)
    const dischargeReady = await db.patient.findMany({
      where: {
        status: "Dirawat",
        rencana_pulang: { not: null }
      },
      take: 5,
      orderBy: { updatedAt: "desc" },
      include: {
        ward: { select: { id: true, nama_bangsal: true } },
        room: { select: { nama_kamar: true } }
      }
    });

    for (const p of dischargeReady) {
      if (!p.rencana_pulang || p.rencana_pulang.trim() === "") continue;
      alerts.push({
        id: `rencana-pulang-${p.id}`,
        type: "discharge_plan",
        title: "📋 Rencana Pemulangan",
        message: `${p.nama} (${p.room?.nama_kamar || "Bed " + p.no_bed}): ${p.rencana_pulang}`,
        link: `/dashboard/wards/${p.id_bangsal}`,
        rawTime: p.updatedAt.toISOString(),
      });
    }

    // 4. Pasien Masuk Baru (24 jam terakhir, format ringkas)
    const twentyFourHoursAgo = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const recentAdmissions = await db.patient.findMany({
      where: {
        tanggal_masuk: { gte: twentyFourHoursAgo }
      },
      take: 4,
      orderBy: { tanggal_masuk: "desc" },
      include: {
        ward: { select: { id: true, nama_bangsal: true } },
        room: { select: { nama_kamar: true } }
      }
    });

    for (const p of recentAdmissions) {
      alerts.push({
        id: `admit-${p.id}`,
        type: "admission",
        title: "🟢 Pasien Baru Masuk",
        message: `${p.nama} masuk ke ${p.ward?.nama_bangsal || "-"} (${p.room?.nama_kamar || "Bed " + p.no_bed}).`,
        link: `/dashboard/wards/${p.id_bangsal}`,
        rawTime: p.tanggal_masuk.toISOString(),
      });
    }

    // Sort priority: urgent -> warning -> waiting_list -> discharge_plan -> admission -> rawTime desc
    const priorityMap: Record<string, number> = {
      urgent: 1,
      warning: 2,
      waiting_list: 3,
      discharge_plan: 4,
      admission: 5,
    };

    const sortedAlerts = alerts.sort((a, b) => {
      const pA = priorityMap[a.type] || 99;
      const pB = priorityMap[b.type] || 99;
      if (pA !== pB) return pA - pB;
      return new Date(b.rawTime).getTime() - new Date(a.rawTime).getTime();
    });

    return Response.json(sortedAlerts.slice(0, 10));
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to compile notifications" }, { status: 500 });
  }
}) as any;
