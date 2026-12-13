
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../lib/db/mikro-orm.js";
import { Subscription } from "../../../entities-mssql/Subscription";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const em = await getEntityManager();

    const rows = await em
      .createQueryBuilder(Subscription, "sub")
      .select([
        "sub.id as groupId",
        "sub.name as groupName",
        "sub.description as groupDescription",
        "sub.price as groupPrice",
        "ss.id as assignmentId",
        "s.id as studentId",
        "s.fullName as studentName",
        "s.isActive as isActive",
        "c.id as coachId",
        "c.fullName as coachName",
      ])
      .leftJoin("sub.studentSubscriptionCollection", "ss")
      .leftJoin("ss.student", "s")
      .leftJoin("ss.coach", "c")
      .where({ "sub.isGroup": true })
      .orderBy({
        "sub.name": "ASC",
        "s.fullName": "ASC",
      })
      .execute("all");

    const groupsMap = new Map();

    for (const row of rows) {
      if (!groupsMap.has(row.groupId)) {
        groupsMap.set(row.groupId, {
          id: row.groupId,
          name: row.groupName,
          description: row.groupDescription,
          price: row.groupPrice,
          students: [],
          coaches: [],
          studentsCount: 0,
          activeStudentsCount: 0,
        });
      }

      const group = groupsMap.get(row.groupId);

      if (row.studentId !== null && row.studentId !== undefined) {
        group.students.push({
          assignmentId: row.assignmentId,
          studentId: row.studentId,
          studentName: row.studentName,
          isActive: Boolean(row.isActive),
          coachName: row.coachName,
        });
      }

      if (
        row.coachId !== null &&
        row.coachId !== undefined &&
        !group.coaches.some((coach) => coach.id === row.coachId)
      ) {
        group.coaches.push({
          id: row.coachId,
          fullName: row.coachName,
        });
      }
    }

    const groups = Array.from(groupsMap.values()).map((group) => {
      const uniqueStudents = new Map();

      for (const student of group.students) {
        if (!uniqueStudents.has(student.studentId)) {
          uniqueStudents.set(student.studentId, student);
        }
      }

      const uniqueStudentsList = Array.from(uniqueStudents.values());

      return {
        ...group,
        studentsCount: uniqueStudentsList.length,
        activeStudentsCount: uniqueStudentsList.filter(
          (student) => student.isActive
        ).length,
      };
    });

    groups.sort((a, b) => {
      if (b.studentsCount !== a.studentsCount) {
        return b.studentsCount - a.studentsCount;
      }

      return a.name.localeCompare(b.name);
    });

    return NextResponse.json(groups);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося завантажити групи." },
      { status: 500 }
    );
  }
}
