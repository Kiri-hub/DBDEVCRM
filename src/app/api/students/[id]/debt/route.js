import { NextResponse } from "next/server";
import { getEntityManager } from "../../../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Некоректний ID учня." },
        { status: 400 }
      );
    }

    const em = await getEntityManager();

    const student = await em.findOne("Student", { id });

    if (!student) {
      return NextResponse.json(
        { error: "Учня не знайдено." },
        { status: 404 }
      );
    }

    const result = await em.getConnection().execute(
      "SELECT dbo.GetStudentDebt(?) AS student_debt",
      [id]
    );

    const debt = Number(result[0]?.student_debt ?? 0);

    return NextResponse.json({
      studentId: id,
      fullName: student.fullName,
      debt,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося розрахувати заборгованість учня." },
      { status: 500 }
    );
  }
}