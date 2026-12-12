
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Некоректний ID учня." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const em = await getEntityManager();

    const student = await em.findOne("Student", { id });

    if (!student) {
      return NextResponse.json(
        { error: "Учня не знайдено." },
        { status: 404 }
      );
    }

    const changes = {};

    if (Object.hasOwn(body, "fullName")) {
      const fullName = body.fullName?.trim();

      if (!fullName || fullName.length > 150) {
        return NextResponse.json(
          { error: "ПІБ має містити від 1 до 150 символів." },
          { status: 400 }
        );
      }

      const duplicate = await em.findOne("Student", {
        fullName,
        id: { $ne: id },
      });

      if (duplicate) {
        return NextResponse.json(
          { error: "Інший учень вже має таке ПІБ." },
          { status: 409 }
        );
      }

      changes.fullName = fullName;
    }

    if (Object.hasOwn(body, "isActive")) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { error: "Некоректне значення активності." },
          { status: 400 }
        );
      }

      changes.isActive = body.isActive;
    }

    if (Object.keys(changes).length === 0) {
      return NextResponse.json(
        { error: "Немає даних для оновлення." },
        { status: 400 }
      );
    }

    await em.nativeUpdate("Student", { id }, changes);

    return NextResponse.json({
      id,
      fullName: changes.fullName ?? student.fullName,
      isActive: changes.isActive ?? student.isActive,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося оновити учня." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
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

    const assignmentsCount = await em.count(
      "StudentSubscription",
      { student: id }
    );

    if (assignmentsCount > 0) {
      return NextResponse.json(
        {
          error: `У цього учня є ${assignmentsCount} призначень. Видалення неможливе. Деактивуйте учня.`,
        },
        { status: 409 }
      );
    }

    await em.nativeDelete("Student", { id });

    return NextResponse.json({
      success: true,
      message: "Учня успішно видалено.",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося видалити учня." },
      { status: 500 }
    );
  }
}
