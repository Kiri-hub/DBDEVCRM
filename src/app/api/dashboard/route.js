
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../lib/db/mikro-orm.js";
import { Payment } from "../../../entities-mssql/Payment";

export const dynamic = "force-dynamic";

function dateToString(value) {
  if (!value) return null;

  if (typeof value === "string") {
    return value.slice(0, 10);
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  return String(value).slice(0, 10);
}

function getTodayKyiv() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function addDays(dateString, days) {
  if (!dateString) return null;

  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));

  return date.toISOString().slice(0, 10);
}

function isCurrentMonth(dateString, yearMonth) {
  return Boolean(dateString && dateString.slice(0, 7) === yearMonth);
}

function getPaymentCategory(payment, today) {
  if (payment.status === "paid") return "paid";
  if (payment.status === "cancelled") return "cancelled";

  if (!payment.dueDate) return "unknown";

  return payment.dueDate <= today ? "overdue" : "future";
}

export async function GET() {
  try {
    const em = await getEntityManager();

    const [
      students,
      activeStudents,
      coaches,
      subscriptions,
      assignments,
      payments,
    ] = await Promise.all([
      em.count("Student", {}),
      em.count("Student", { isActive: true }),
      em.count("Coach", {}),
      em.count("Subscription", {}),
      em.count("StudentSubscription", {}),
      em
        .createQueryBuilder(Payment, "p")
        .select([
          "p.id as id",
          "p.cost as cost",
          "p.firstPaymentDate as firstPaymentDate",
          "p.periodStart as periodStart",
          "p.periodEnd as periodEnd",
          "p.paidAt as paidAt",
          "p.status as status",
          "s.fullName as studentName",
          "sub.name as subscriptionName",
          "coach.fullName as coachName",
        ])
        .join("p.studentSubscription", "ss")
        .join("ss.student", "s")
        .join("ss.subscription", "sub")
        .join("ss.coach", "coach")
        .orderBy({ "p.id": "DESC" })
        .execute("all"),
    ]);

    const today = getTodayKyiv();
    const currentMonth = today.slice(0, 7);

    const paymentRows = payments.map((payment) => {
      const periodStart = dateToString(payment.periodStart);
      const periodEnd = dateToString(payment.periodEnd);
      const dueDate = addDays(dateToString(payment.periodStart), 1);

      const row = {
        id: payment.id,
        studentName: payment.studentName,
        subscriptionName: payment.subscriptionName,
        coachName: payment.coachName,
        cost: Number(payment.cost),
        firstPaymentDate: dateToString(payment.firstPaymentDate),
        periodStart,
        periodEnd,
        dueDate,
        paidAt: dateToString(payment.paidAt),
        status: String(payment.status).toLowerCase(),
      };

      return {
        ...row,
        category: getPaymentCategory(row, today),
      };
    });

    const paidThisMonth = paymentRows.filter(
      (payment) =>
        payment.category === "paid" &&
        isCurrentMonth(payment.periodStart, currentMonth)
    );

    const futureThisMonth = paymentRows.filter(
      (payment) =>
        payment.category === "future" &&
        isCurrentMonth(payment.periodStart, currentMonth)
    );

    const futureAll = paymentRows.filter(
      (payment) => payment.category === "future"
    );

    const overdue = paymentRows.filter(
      (payment) => payment.category === "overdue"
    );

    const sum = (items) =>
      items.reduce((total, payment) => total + payment.cost, 0);

    return NextResponse.json({
      today,
      currentMonth,
      students,
      activeStudents,
      coaches,
      subscriptions,
      assignments,
      paymentCount: payments.length,
      overdueCount: overdue.length,
      paidThisMonthAmount: sum(paidThisMonth),
      paidThisMonthCount: paidThisMonth.length,
      futureThisMonthAmount: sum(futureThisMonth),
      futureThisMonthCount: futureThisMonth.length,
      futureAllAmount: sum(futureAll),
      futureAllCount: futureAll.length,
      overdueAmount: sum(overdue),
      payments: paymentRows,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося завантажити огляд школи." },
      { status: 500 }
    );
  }
}
