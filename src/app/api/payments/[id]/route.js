
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function addMonthsFromAnchor(dateString, offset) {
  const [year, month, day] = dateString.split("-").map(Number);

  const targetMonth = new Date(Date.UTC(year, month - 1 + offset, 1));
  const lastDay = new Date(
    Date.UTC(
      targetMonth.getUTCFullYear(),
      targetMonth.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  const resultDay = Math.min(day, lastDay);

  return [
    targetMonth.getUTCFullYear(),
    String(targetMonth.getUTCMonth() + 1).padStart(2, "0"),
    String(resultDay).padStart(2, "0"),
  ].join("-");
}

function getPeriodOffset(firstPaymentDate, periodStart) {
  for (let offset = 0; offset <= 1200; offset++) {
    const calculatedDate = addMonthsFromAnchor(firstPaymentDate, offset);

    if (calculatedDate === periodStart) {
      return offset;
    }

    if (calculatedDate > periodStart) {
      break;
    }
  }

  return -1;
}

export async function PATCH(request, { params }) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Некоректний ID оплати." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const em = await getEntityManager();

    if (body.action === "confirm") {
      if (!isValidDate(body.paidAt)) {
        return NextResponse.json(
          { error: "Вкажіть коректну дату фактичної оплати." },
          { status: 400 }
        );
      }

      const result = await em.transactional(async (tx) => {
        const payment = await tx.findOne("Payment", { id });

        if (!payment) {
          return { error: "Оплату не знайдено.", status: 404 };
        }

        if (payment.status === "cancelled") {
          return {
            error: "Скасовану оплату не можна підтвердити.",
            status: 400,
          };
        }

        const firstPaymentDate = String(payment.firstPaymentDate).slice(0, 10);
        const periodStart = payment.periodStart
          ? String(payment.periodStart).slice(0, 10)
          : null;

        if (!isValidDate(firstPaymentDate) || !isValidDate(periodStart)) {
          return {
            error: "Неможливо розрахувати наступний період платежу.",
            status: 400,
          };
        }

        const periodOffset = getPeriodOffset(
          firstPaymentDate,
          periodStart
        );

        if (periodOffset < 0) {
          return {
            error: "Початок періоду не відповідає початковій даті платежу.",
            status: 400,
          };
        }

        const assignment = await payment.studentSubscription.load();

        const nextPeriodStart = addMonthsFromAnchor(
          firstPaymentDate,
          periodOffset + 1
        );

        const nextPeriodEnd = addMonthsFromAnchor(
          firstPaymentDate,
          periodOffset + 2
        );

        let nextPayment = await tx.findOne("Payment", {
          studentSubscription: assignment,
          firstPaymentDate,
          periodStart: nextPeriodStart,
        });

        let nextPaymentCreated = false;

        if (!nextPayment) {
          const subscription = await assignment.subscription.load();
          const currentPrice = Number(subscription.price);

          if (
            !Number.isFinite(currentPrice) ||
            currentPrice < 0 ||
            currentPrice > 99999999.99
          ) {
            return {
              error: "Некоректна поточна ціна абонемента.",
              status: 400,
            };
          }

          nextPayment = tx.create("Payment", {
            studentSubscription: assignment,
            cost: currentPrice.toFixed(2),
            firstPaymentDate,
            periodStart: nextPeriodStart,
            periodEnd: nextPeriodEnd,
            paidAt: null,
            status: "unpaid",
          });

          nextPaymentCreated = true;
        }

        if (payment.status !== "paid") {
          payment.status = "paid";
          payment.paidAt = body.paidAt;
        }

        return {
          id: payment.id,
          status: payment.status,
          paidAt: payment.paidAt,
          nextPaymentId: nextPayment.id,
          nextPaymentCreated,
        };
      });

      if (result.error) {
        return NextResponse.json(
          { error: result.error },
          { status: result.status }
        );
      }

      return NextResponse.json(result);
    }

    const payment = await em.findOne("Payment", { id });

    if (!payment) {
      return NextResponse.json(
        { error: "Оплату не знайдено." },
        { status: 404 }
      );
    }

    if (payment.status === "cancelled") {
      return NextResponse.json(
        { error: "Скасовану оплату не можна редагувати." },
        { status: 400 }
      );
    }

    const changes = {};

    if (body.action === "cancel") {
      changes.status = "cancelled";
    } else {
      if (body.cost !== undefined) {
        const cost = Number(body.cost);

        if (
          !Number.isFinite(cost) ||
          cost < 0 ||
          cost > 99999999.99
        ) {
          return NextResponse.json(
            { error: "Вкажіть коректну суму." },
            { status: 400 }
          );
        }

        changes.cost = cost.toFixed(2);
      }

      for (const field of [
        "firstPaymentDate",
        "periodStart",
        "periodEnd",
      ]) {
        if (body[field] !== undefined) {
          if (!isValidDate(body[field])) {
            return NextResponse.json(
              { error: "Перевірте правильність дат." },
              { status: 400 }
            );
          }

          changes[field] = body[field];
        }
      }

      if (body.paidAt !== undefined) {
        if (body.paidAt !== null && !isValidDate(body.paidAt)) {
          return NextResponse.json(
            { error: "Перевірте дату фактичної оплати." },
            { status: 400 }
          );
        }

        changes.paidAt = body.paidAt;
      }

      if (body.status !== undefined) {
        if (!["paid", "unpaid"].includes(body.status)) {
          return NextResponse.json(
            { error: "Некоректний статус оплати." },
            { status: 400 }
          );
        }

        changes.status = body.status;
      }

      const nextStatus = changes.status ?? payment.status;
      const nextPaidAt = changes.paidAt !== undefined
        ? changes.paidAt
        : payment.paidAt;

      if (nextStatus === "paid" && !nextPaidAt) {
        return NextResponse.json(
          { error: "Для оплаченої операції вкажіть дату оплати." },
          { status: 400 }
        );
      }

      const nextPeriodStart = changes.periodStart ?? payment.periodStart;
      const nextPeriodEnd = changes.periodEnd ?? payment.periodEnd;

      if (
        nextPeriodStart &&
        nextPeriodEnd &&
        nextPeriodEnd < nextPeriodStart
      ) {
        return NextResponse.json(
          { error: "Кінець періоду не може бути раніше його початку." },
          { status: 400 }
        );
      }
    }

    if (Object.keys(changes).length === 0) {
      return NextResponse.json(
        { error: "Немає даних для оновлення." },
        { status: 400 }
      );
    }

    await em.nativeUpdate("Payment", { id }, changes);

    const updated = await em.findOne("Payment", { id });

    return NextResponse.json({
      id: updated.id,
      cost: updated.cost,
      firstPaymentDate: updated.firstPaymentDate,
      periodStart: updated.periodStart,
      periodEnd: updated.periodEnd,
      paidAt: updated.paidAt ?? null,
      status: updated.status,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося оновити оплату." },
      { status: 500 }
    );
  }
}
