
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const em = await getEntityManager();

    const students = await em.find(
      "Student",
      {},
      { orderBy: { id: "ASC" } }
    );

    return NextResponse.json(
      students.map((student) => ({
        id: student.id,
        fullName: student.fullName,
        isActive: student.isActive,
      }))
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося завантажити учнів." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const fullName = body.fullName?.trim();

    if (!fullName || fullName.length > 150) {
      return NextResponse.json(
        { error: "ПІБ має містити від 1 до 150 символів." },
        { status: 400 }
      );
    }

    const em = await getEntityManager();

    const existing = await em.findOne("Student", { fullName });

    if (existing) {
      return NextResponse.json(
        { error: "Учень з таким ПІБ вже існує." },
        { status: 409 }
      );
    }

    const student = em.create("Student", {
      fullName,
      isActive: true,
    });

    await em.flush();

    return NextResponse.json(
      {
        id: student.id,
        fullName: student.fullName,
        isActive: student.isActive,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося створити учня." },
      { status: 500 }
    );
  }
}
