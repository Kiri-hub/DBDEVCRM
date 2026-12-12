
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

function addOneMonth(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);

  const nextMonth = new Date(Date.UTC(year, month, 1));
  const lastDay = new Date(
    Date.UTC(nextMonth.getUTCFullYear(), nextMonth.getUTCMonth() + 1, 0)
  ).getUTCDate();

  const resultDay = Math.min(day, lastDay);

  return [
    nextMonth.getUTCFullYear(),
    String(nextMonth.getUTCMonth() + 1).padStart(2, "0"),
    String(resultDay).padStart(2, "0"),
  ].join("-");
}

export async function GET() {
  try {
    const em = await getEntityManager();

    const [assignments, students, subscriptions, coaches] = await Promise.all([
      em.find("StudentSubscription", {}, { orderBy: { id: "ASC" } }),
      em.find("Student", {}, { orderBy: { fullName: "ASC" } }),
      em.find("Subscription", {}, { orderBy: { id: "ASC" } }),
      em.find("Coach", {}, { orderBy: { fullName: "ASC" } }),
    ]);

    const rows = await Promise.all(
      assignments.map(async (assignment) => {
        const [student, subscription, coach] = await Promise.all([
          assignment.student.load(),
          assignment.subscription.load(),
          assignment.coach.load(),
        ]);

        return {
          id: assignment.id,
          studentName: student.fullName,
          subscriptionName: subscription.name,
          coachName: coach.fullName,
        };
      })
    );

    return NextResponse.json({
      assignments: rows,
      students: students.map((item) => ({
        id: item.id,
        fullName: item.fullName,
        isActive: item.isActive,
      })),
      subscriptions: subscriptions.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
      })),
      coaches: coaches.map((item) => ({
        id: item.id,
        fullName: item.fullName,
      })),
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося завантажити призначення." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();

    const studentId = Number(body.studentId);
    const subscriptionId = Number(body.subscriptionId);
    const coachId = Number(body.coachId);
    const firstPaymentDate = body.firstPaymentDate;

    if (
      !Number.isInteger(studentId) || studentId <= 0 ||
      !Number.isInteger(subscriptionId) || subscriptionId <= 0 ||
      !Number.isInteger(coachId) || coachId <= 0
    ) {
      return NextResponse.json(
        { error: "Оберіть учня, абонемент і тренера." },
        { status: 400 }
      );
    }

    if (
      typeof firstPaymentDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(firstPaymentDate) ||
      new Date(`${firstPaymentDate}T00:00:00.000Z`).toISOString().slice(0, 10) !== firstPaymentDate
    ) {
      return NextResponse.json(
        { error: "Вкажіть коректну дату першого платежу." },
        { status: 400 }
      );
    }

    const em = await getEntityManager();

    const result = await em.transactional(async (tx) => {
      const [student, subscription, coach] = await Promise.all([
        tx.findOne("Student", { id: studentId }),
        tx.findOne("Subscription", { id: subscriptionId }),
        tx.findOne("Coach", { id: coachId }),
      ]);

      if (!student || !subscription || !coach) {
        return null;
      }

      const assignment = tx.create("StudentSubscription", {
        student,
        subscription,
        coach,
      });

      tx.create("Payment", {
        studentSubscription: assignment,
        cost: String(subscription.price),
        firstPaymentDate,
        periodStart: firstPaymentDate,
        periodEnd: addOneMonth(firstPaymentDate),
        paidAt: null,
        status: "unpaid",
      });

      return {
        id: assignment.id,
        studentName: student.fullName,
        subscriptionName: subscription.name,
        coachName: coach.fullName,
      };
    });

    if (!result) {
      return NextResponse.json(
        { error: "Учня, абонемент або тренера не знайдено." },
        { status: 404 }
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося створити призначення та перший платіж." },
      { status: 500 }
    );
  }
}
