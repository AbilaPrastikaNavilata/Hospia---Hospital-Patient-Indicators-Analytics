import { db } from "@/lib/db";
import {
  differenceInCalendarDays,
  startOfDay,
  endOfDay,
  getDaysInMonth,
  startOfMonth,
  endOfMonth
} from "date-fns";

// Calculate care days in a specific month for a patient (Option A - Sensus Harian/Partisi)
export function getPatientDaysInMonth(
  tanggalMasuk: Date,
  tanggalKeluar: Date | null,
  monthStart: Date,
  monthEnd: Date,
  today: Date
): number {
  const masuk = startOfDay(new Date(tanggalMasuk));
  const keluar = tanggalKeluar ? startOfDay(new Date(tanggalKeluar)) : null;
  const limitEnd = keluar ? keluar : startOfDay(today);

  // No overlap conditions
  if (masuk > monthEnd || (keluar && keluar < monthStart)) {
    return 0;
  }

  const calcStart = masuk < monthStart ? monthStart : masuk;
  const calcEnd = limitEnd > monthEnd ? monthEnd : limitEnd;

  if (calcStart > calcEnd) {
    return 0;
  }

  const diffDays = differenceInCalendarDays(calcEnd, calcStart);

  if (diffDays === 0) {
    return 1; // Minimum 1 day of care
  }

  // If the patient discharged in this month, the discharge day is not counted as HP.
  // (Standard hospital metric: day of discharge is excluded if day of admission is counted).
  const dischargedInMonth = keluar && keluar <= monthEnd;
  if (dischargedInMonth) {
    return diffDays;
  } else {
    // If they remain in the hospital past the end of this month
    return diffDays + 1;
  }
}

// Calculate Length of Stay (LOS) for a patient
export function getPatientLOS(tanggalMasuk: Date, tanggalKeluar: Date | null, today: Date): number {
  const masuk = startOfDay(new Date(tanggalMasuk));
  const keluar = tanggalKeluar ? startOfDay(new Date(tanggalKeluar)) : startOfDay(today);
  const diff = differenceInCalendarDays(keluar, masuk);
  return Math.max(1, diff); // Minimum 1 day
}

export async function calculateIndicators(month: number, year: number) {
  const today = new Date();
  const monthStart = startOfMonth(new Date(year, month - 1, 1));
  const monthEnd = endOfMonth(new Date(year, month - 1, 1));
  const daysInMonth = getDaysInMonth(monthStart);

  // 1. Fetch active wards
  const wards = await db.ward.findMany({
    where: { status_aktif: true },
  });

  // Hapus stale indicators — ward UUID berubah setelah seed ulang
  // Hapus semua indicator bulan/tahun ini yang id_bangsal-nya tidak ada di wards aktif
  const activeWardIds = wards.map(w => w.id);
  if (activeWardIds.length > 0) {
    await db.indicator.deleteMany({
      where: {
        bulan: month,
        tahun: year,
        AND: [
          { id_bangsal: { not: null } },
          { id_bangsal: { notIn: activeWardIds } },
        ],
      },
    });
  } else {
    // Kalau tidak ada ward aktif, hapus semua indicator untuk bulan/tahun ini
    await db.indicator.deleteMany({
      where: { bulan: month, tahun: year, id_bangsal: { not: null } },
    });
  }

  // 2. Fetch all patients who have overlap with this month
  const patients = await db.patient.findMany({
    where: {
      tanggal_masuk: { lte: monthEnd },
      OR: [
        { tanggal_keluar: null },
        { tanggal_keluar: { gte: monthStart } }
      ]
    }
  });

  const wardReports: any[] = [];
  let totalHospitalBeds = 0;
  let totalHospitalHP = 0;
  let totalHospitalPK = 0;
  let totalHospitalLOSForALOS = 0;

  // Process per ward
  for (const ward of wards) {
    const wardPatients = patients.filter(p => p.id_bangsal === ward.id);

    // Calculate Hari Perawatan (HP) for BOR & TOI
    let hp = 0;
    // Calculate Pasien Keluar (PK) in this month
    let pk = 0;
    // Calculate total LOS of patients who discharged in this month (for ALOS)
    let totalLOSOfDischarged = 0;

    for (const patient of wardPatients) {
      // Add care days in this month
      hp += getPatientDaysInMonth(patient.tanggal_masuk, patient.tanggal_keluar, monthStart, monthEnd, today);

      // Check if patient discharged in this month
      const isDischargedInMonth =
        patient.tanggal_keluar &&
        patient.tanggal_keluar >= monthStart &&
        patient.tanggal_keluar <= monthEnd;

      if (isDischargedInMonth) {
        pk += 1;
        totalLOSOfDischarged += getPatientLOS(patient.tanggal_masuk, patient.tanggal_keluar, today);
      }
    }

    const tt = ward.jumlah_tempat_tidur;
    
    // Indicators Formulas
    // BOR = (HP / (TT * Hari)) * 100
    const BOR = tt > 0 ? (hp / (tt * daysInMonth)) * 100 : 0;
    
    // ALOS = HP_discharged / PK
    const ALOS = pk > 0 ? totalLOSOfDischarged / pk : 0;
    
    // TOI = ((A - O) * t) / D
    // A: tt, O: hp / daysInMonth, t: daysInMonth, D: pk
    const O = hp / daysInMonth;
    const TOI = pk > 0 ? ((tt - O) * daysInMonth) / pk : 0;
    
    // BTO = PK / TT
    const BTO = tt > 0 ? pk / tt : 0;

    // Average LOS for all active/discharged patients in this ward during this month
    let totalLOSForAvg = 0;
    const activeOrDischargedPatients = wardPatients.length;
    for (const patient of wardPatients) {
      totalLOSForAvg += getPatientLOS(patient.tanggal_masuk, patient.tanggal_keluar, today);
    }
    const avgLOS = activeOrDischargedPatients > 0 ? totalLOSForAvg / activeOrDischargedPatients : 0;

    // Save/update indicators in the database
    const existingWardInd = await db.indicator.findFirst({
      where: {
        bulan: month,
        tahun: year,
        id_bangsal: ward.id,
      },
    });

    if (existingWardInd) {
      await db.indicator.update({
        where: { id: existingWardInd.id },
        data: { BOR, ALOS, TOI, BTO, LOS: avgLOS },
      });
    } else {
      await db.indicator.create({
        data: {
          bulan: month,
          tahun: year,
          id_bangsal: ward.id,
          BOR,
          ALOS,
          TOI,
          BTO,
          LOS: avgLOS,
        },
      });
    }

    wardReports.push({
      wardId: ward.id,
      nama_bangsal: ward.nama_bangsal,
      tt,
      hp,
      pk,
      BOR,
      ALOS,
      TOI,
      BTO,
      LOS: avgLOS,
    });

    totalHospitalBeds += tt;
    totalHospitalHP += hp;
    totalHospitalPK += pk;
    totalHospitalLOSForALOS += totalLOSOfDischarged;
  }

  // 3. Calculate Total Hospital (Total RS)
  const totalRSBOR = totalHospitalBeds > 0 ? (totalHospitalHP / (totalHospitalBeds * daysInMonth)) * 100 : 0;
  const totalRSALOS = totalHospitalPK > 0 ? totalHospitalLOSForALOS / totalHospitalPK : 0;
  // TOI = ((A - O) * t) / D
  // A: totalHospitalBeds, O: totalHospitalHP / daysInMonth, t: daysInMonth, D: totalHospitalPK
  const totalHospitalO = totalHospitalHP / daysInMonth;
  const totalRSTOI = totalHospitalPK > 0 ? ((totalHospitalBeds - totalHospitalO) * daysInMonth) / totalHospitalPK : 0;
  const totalRSBTO = totalHospitalBeds > 0 ? totalHospitalPK / totalHospitalBeds : 0;

  // Average LOS across all patients in hospital
  let totalHospitalLOSAll = 0;
  for (const patient of patients) {
    totalHospitalLOSAll += getPatientLOS(patient.tanggal_masuk, patient.tanggal_keluar, today);
  }
  const totalRSAvgLOS = patients.length > 0 ? totalHospitalLOSAll / patients.length : 0;

  const existingHospitalInd = await db.indicator.findFirst({
    where: {
      bulan: month,
      tahun: year,
      id_bangsal: null,
    },
  });

  if (existingHospitalInd) {
    await db.indicator.update({
      where: { id: existingHospitalInd.id },
      data: {
        BOR: totalRSBOR,
        ALOS: totalRSALOS,
        TOI: totalRSTOI,
        BTO: totalRSBTO,
        LOS: totalRSAvgLOS,
      },
    });
  } else {
    await db.indicator.create({
      data: {
        bulan: month,
        tahun: year,
        id_bangsal: null,
        BOR: totalRSBOR,
        ALOS: totalRSALOS,
        TOI: totalRSTOI,
        BTO: totalRSBTO,
        LOS: totalRSAvgLOS,
      },
    });
  }

  return {
    month,
    year,
    daysInMonth,
    wards: wardReports,
    totalRS: {
      tt: totalHospitalBeds,
      hp: totalHospitalHP,
      pk: totalHospitalPK,
      BOR: totalRSBOR,
      ALOS: totalRSALOS,
      TOI: totalRSTOI,
      BTO: totalRSBTO,
      LOS: totalRSAvgLOS,
    }
  };
}
