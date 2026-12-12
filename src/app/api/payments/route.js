
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const em = await getEntityManager();

    const payments = await em.find(
      "Payment",
      {},
      { orderBy: { id: "DESC" } }
    );

    const result = await Promise.all(
      payments.map(async (payment) => {
        const assignment = await payment.studentSubscription.load();

        const [student, subscription, coach] = await Promise.all([
          assignment.student.load(),
          assignment.subscription.load(),
          assignment.coach.load(),
        ]);

        return {
          id: payment.id,
          studentSubscriptionId: assignment.id,
          studentName: student.fullName,
          subscriptionName: subscription.name,
          coachName: coach.fullName,
          cost: payment.cost,
          firstPaymentDate: payment.firstPaymentDate,
          periodStart: payment.periodStart,
          periodEnd: payment.periodEnd,
          paidAt: payment.paidAt ?? null,
          status: payment.status,
        };
      })
    );

    return NextResponse.json({ payments: result });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося завантажити оплати." },
      { status: 500 }
    );
  }
}
