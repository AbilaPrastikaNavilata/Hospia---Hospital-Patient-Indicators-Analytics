import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/auth";

// GET /api/wards/[id]/rooms — Get all rooms for a ward with patient counts
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const rooms = await db.room.findMany({
      where: { id_bangsal: id },
      include: {
        sub_rooms: {
          orderBy: { nama_sub: "asc" },
        },
        patients: {
          where: { status: "Dirawat" },
          select: {
            id: true,
            nama: true,
            no_rm: true,
            no_bed: true,
            cara_bayar: true,
            diagnosa: true,
            dokter_dpjp: true,
            tanggal_masuk: true,
            umur: true,
            tanggal_lahir: true,
            status: true,
          },
          orderBy: { no_bed: "asc" },
        },
      },
      orderBy: { nama_kamar: "asc" },
    });

    return NextResponse.json(rooms);
  } catch (error) {
    console.error("Error fetching rooms:", error);
    return NextResponse.json(
      { error: "Gagal memuat data kamar" },
      { status: 500 }
    );
  }
}

// POST /api/wards/[id]/rooms — Create a new room (admin only)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if ((session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Akses ditolak. Hanya admin yang dapat menambah kamar." }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { nama_kamar, kapasitas_bed, sub_rooms } = body;

    if (!nama_kamar) {
      return NextResponse.json(
        { error: "Nama kamar harus diisi" },
        { status: 400 }
      );
    }

    const hasSubs = Array.isArray(sub_rooms) && sub_rooms.length > 0;
    const finalKapasitas = hasSubs
      ? sub_rooms.reduce((s: number, sr: any) => s + (parseInt(sr.kapasitas_bed) || 0), 0)
      : parseInt(kapasitas_bed);

    if (!finalKapasitas || finalKapasitas < 1) {
      return NextResponse.json(
        { error: "Kapasitas bed harus diisi" },
        { status: 400 }
      );
    }

    // Check ward exists
    const ward = await db.ward.findUnique({ where: { id } });
    if (!ward) {
      return NextResponse.json(
        { error: "Bangsal tidak ditemukan" },
        { status: 404 }
      );
    }

    // Check duplicate room name
    const existing = await db.room.findUnique({
      where: { id_bangsal_nama_kamar: { id_bangsal: id, nama_kamar } },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Kamar "${nama_kamar}" sudah ada di bangsal ini` },
        { status: 409 }
      );
    }

    const room = await db.room.create({
      data: {
        id_bangsal: id,
        nama_kamar,
        kapasitas_bed: finalKapasitas,
      },
    });

    // Buat sub_rooms jika ada
    if (hasSubs) {
      for (const sub of sub_rooms) {
        await db.subRoom.create({
          data: {
            id_kamar: room.id,
            nama_sub: sub.nama_sub,
            kapasitas_bed: parseInt(sub.kapasitas_bed) || 0,
          },
        });
      }
    }

    // Update ward total beds
    const totalBeds = await db.room.aggregate({
      where: { id_bangsal: id },
      _sum: { kapasitas_bed: true },
    });
    await db.ward.update({
      where: { id },
      data: { jumlah_tempat_tidur: totalBeds._sum.kapasitas_bed || 0 },
    });

    return NextResponse.json(room, { status: 201 });
  } catch (error) {
    console.error("Error creating room:", error);
    return NextResponse.json(
      { error: "Gagal membuat kamar baru" },
      { status: 500 }
    );
  }
}
