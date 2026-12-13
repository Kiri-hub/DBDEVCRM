
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../../lib/db/mikro-orm.js";
import { StudentSubscription } from "../../../../entities-mssql/StudentSubscription";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Некоректний ID тренера." },
        { status: 400 }
      );
    }

    const em = await getEntityManager();
    const coach = await em.findOne("Coach", { id });

    if (!coach) {
      return NextResponse.json(
        { error: "Тренера не знайдено." },
        { status: 404 }
      );
    }

    const assignments = await em
      .createQueryBuilder(StudentSubscription, "ss")
      .select([
        "ss.id as assignmentId",
        "s.id as studentId",
        "s.fullName as studentFullName",
        "sub.id as subscriptionId",
        "sub.name as subscriptionName",
        "sub.price as subscriptionPrice",
        "sub.isGroup as subscriptionIsGroup",
      ])
      .join("ss.student", "s")
      .join("ss.subscription", "sub")
      .where({ "ss.coach": id })
      .orderBy({
        "s.fullName": "ASC",
        "sub.name": "ASC",
      })
      .execute("all");

    const uniqueStudents = new Set(
      assignments.map((assignment) => assignment.studentId)
    );

    return NextResponse.json({
      coach: {
        id: coach.id,
        fullName: coach.fullName,
        elo: coach.elo,
      },
      statistics: {
        assignmentsCount: assignments.length,
        uniqueStudentsCount: uniqueStudents.size,
      },
      assignments,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Не вдалося завантажити інформацію про тренера." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Некоректний ID тренера." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const em = await getEntityManager();
    const coach = await em.findOne("Coach", { id });

    if (!coach) {
      return NextResponse.json(
        { error: "Тренера не знайдено." },
        { status: 404 }
      );
    }

    const changes = {};

    if (Object.hasOwn(body, "fullName")) {
      const fullName = body.fullName?.trim();

      if (!fullName || fullName.length > 200) {
        return NextResponse.json(
          { error: "ПІБ має містити від 1 до 200 символів." },
          { status: 400 }
        );
      }

      const duplicate = await em.findOne("Coach", {
        fullName,
        id: { $ne: id },
      });

      if (duplicate) {
        return NextResponse.json(
          { error: "Інший тренер вже має таке ПІБ." },
          { status: 409 }
        );
      }

      changes.fullName = fullName;
    }

    if (Object.hasOwn(body, "elo")) {
      const elo = Number(body.elo);

      if (!Number.isInteger(elo) || elo < 0) {
        return NextResponse.json(
          { error: "ELO має бути цілим невід'ємним числом." },
          { status: 400 }
        );
      }

      changes.elo = elo;
    }

    if (Object.keys(changes).length === 0) {
      return NextResponse.json(
        { error: "Немає даних для оновлення." },
        { status: 400 }
      );
    }

    await em.nativeUpdate("Coach", { id }, changes);

    return NextResponse.json({
      id,
      fullName: changes.fullName ?? coach.fullName,
      elo: changes.elo ?? coach.elo,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Не вдалося оновити тренера." },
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
        { error: "Некоректний ID тренера." },
        { status: 400 }
      );
    }

    const em = await getEntityManager();
    const coach = await em.findOne("Coach", { id });

    if (!coach) {
      return NextResponse.json(
        { error: "Тренера не знайдено." },
        { status: 404 }
      );
    }

    const assignmentsCount = await em.count(
      "StudentSubscription",
      { coach: id }
    );

    if (assignmentsCount > 0) {
      return NextResponse.json(
        {
          error: `У тренера є ${assignmentsCount} призначень. Видалення неможливе.`,
        },
        { status: 409 }
      );
    }

    await em.nativeDelete("Coach", { id });

    return NextResponse.json({
      success: true,
      message: "Тренера успішно видалено.",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Не вдалося видалити тренера." },
      { status: 500 }
    );
  }
}
