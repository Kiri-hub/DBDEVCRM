
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../../lib/db/mikro-orm.js";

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

    const assignments = await em
      .createQueryBuilder("StudentSubscription", "ss")
      .select([
        "ss.id as assignmentId",
        "sub.id as subscriptionId",
        "sub.name as subscriptionName",
        "sub.price as subscriptionPrice",
        "sub.isGroup as subscriptionIsGroup",
        "coach.id as coachId",
        "coach.fullName as coachFullName",
        "coach.elo as coachElo",
      ])
      .join("ss.subscription", "sub")
      .join("ss.coach", "coach")
      .where({ "ss.student": id })
      .orderBy({ "ss.id": "DESC" })
      .execute("all");

    const payments = await em
      .createQueryBuilder("Payment", "p")
      .select([
        "p.id as paymentId",
        "ss.id as assignmentId",
        "sub.name as subscriptionName",
        "coach.fullName as coachFullName",
        "p.cost as cost",
        "p.firstPaymentDate as firstPaymentDate",
        "p.periodStart as periodStart",
        "p.periodEnd as periodEnd",
        "p.paidAt as paidAt",
        "p.status as status",
      ])
      .join("p.studentSubscription", "ss")
      .join("ss.subscription", "sub")
      .join("ss.coach", "coach")
      .where({ "ss.student": id })
      .orderBy({ "p.id": "DESC" })
      .execute("all");

    const uniqueCoaches = new Set(
      assignments.map((assignment) => assignment.coachId)
    );

    return NextResponse.json({
      student: {
        id: student.id,
        fullName: student.fullName,
        isActive: student.isActive,
      },
      statistics: {
        assignmentsCount: assignments.length,
        coachesCount: uniqueCoaches.size,
        paymentsCount: payments.length,
      },
      assignments,
      payments,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося завантажити інформацію про учня." },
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
