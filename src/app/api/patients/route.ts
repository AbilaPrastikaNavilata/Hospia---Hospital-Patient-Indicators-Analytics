import { auth } from "@/auth";
import { db } from "@/lib/db";

// GET /api/patients - Get/search patients
export const GET = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const wardId = searchParams.get("wardId") || "";
    const status = searchParams.get("status") || ""; // "Dirawat" or "Keluar"

    // Construct filters
    const where: any = {};
    
    if (search) {
      where.OR = [
        { nama: { contains: search, mode: "insensitive" } },
        { no_rm: { contains: search, mode: "insensitive" } }
      ];
    }
    
    if (wardId) {
      where.id_bangsal = wardId;
    }
    
    if (status) {
      where.status = status;
    }

    const patients = await db.patient.findMany({
      where,
      orderBy: { tanggal_masuk: "desc" },
      include: {
        ward: { select: { nama_bangsal: true, kelas: true } },
        createdBy: { select: { username: true } },
        updatedBy: { select: { username: true } }
      }
    });

    return Response.json(patients);
  } catch (error: any) {
    return Response.json({ message: error.message || "Failed to fetch patients" }, { status: 500 });
  }
}) as any;

// POST /api/patients - Create a new patient
export const POST = auth(async (req) => {
  if (!req.auth || !req.auth.user) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { nama, no_rm, id_bangsal, tanggal_masuk, tanggal_keluar, dokter_dpjp, tipe_kamar, umur, tanggal_lahir, diagnosa, cara_bayar } = body;

    if (!nama || !no_rm || !id_bangsal || !tanggal_masuk) {
      return Response.json({ message: "Missing required fields" }, { status: 400 });
    }

    const userId = (req.auth.user as any).id;

    // Check if ward has empty bed before admitting
    const ward = await db.ward.findUnique({
      where: { id: id_bangsal },
      include: {
        _count: {
          select: {
            patients: {
              where: { status: "Dirawat" }
            }
          }
        }
      }
    });

    if (!ward) {
      return Response.json({ message: "Bangsal tidak ditemukan" }, { status: 404 });
    }

    // Only check capacity if patient is being admitted ("Dirawat")
    const isNewPatientActive = !tanggal_keluar;
    if (isNewPatientActive && ward._count.patients >= ward.jumlah_tempat_tidur) {
      return Response.json({ message: `Bangsal ${ward.nama_bangsal} sudah penuh! Kapasitas bed: ${ward.jumlah_tempat_tidur}` }, { status: 400 });
    }

    const patientStatus = tanggal_keluar ? "Keluar" : "Dirawat";

    const newPatient = await db.patient.create({
      data: {
        nama,
        no_rm,
        id_bangsal,
        tanggal_masuk: new Date(tanggal_masuk),
        tanggal_keluar: tanggal_keluar ? new Date(tanggal_keluar) : null,
        status: patientStatus,
        dokter_dpjp: dokter_dpjp || null,
        tipe_kamar: tipe_kamar || "Deluxe",
        umur: (umur !== undefined && umur !== null && umur !== "") ? parseInt(umur) : null,
        tanggal_lahir: tanggal_lahir ? new Date(tanggal_lahir) : null,
        diagnosa: diagnosa || null,
        cara_bayar: cara_bayar || null,
        createdById: userId,
        updatedById: userId,
      },
    });

    return Response.json(newPatient, { status: 201 });
  } catch (error: any) {
    if (error.code === "P2002") {
      return Response.json({ message: "Nomor Rekam Medis (No RM) sudah terdaftar" }, { status: 400 });
    }
    return Response.json({ message: error.message || "Failed to create patient" }, { status: 500 });
  }
}) as any;
