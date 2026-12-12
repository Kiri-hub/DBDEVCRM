
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const em = await getEntityManager();

    const [subscriptions, assignments] = await Promise.all([
      em.find(
        "Subscription",
        { isGroup: true },
        { orderBy: { name: "ASC" } }
      ),
      em.find("StudentSubscription", {}, { orderBy: { id: "ASC" } }),
    ]);

    const groups = await Promise.all(
      subscriptions.map(async (subscription) => {
        const groupAssignments = await Promise.all(
          assignments.map(async (assignment) => {
            const assignedSubscription = await assignment.subscription.load();

            if (assignedSubscription.id !== subscription.id) {
              return null;
            }

            const [student, coach] = await Promise.all([
              assignment.student.load(),
              assignment.coach.load(),
            ]);

            return {
              assignmentId: assignment.id,
              studentId: student.id,
              studentName: student.fullName,
              isActive: student.isActive,
              coachName: coach.fullName,
            };
          })
        );

        const students = groupAssignments.filter(Boolean);

        return {
          id: subscription.id,
          name: subscription.name,
          description: subscription.description,
          price: subscription.price,
          students,
          studentsCount: students.length,
          activeStudentsCount: students.filter(
            (student) => student.isActive
          ).length,
        };
      })
    );

    return NextResponse.json(groups);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося завантажити групи." },
      { status: 500 }
    );
  }
}
