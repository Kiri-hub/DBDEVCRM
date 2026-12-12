
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const em = await getEntityManager();
    const coaches = await em.find("Coach", {}, { orderBy: { id: "ASC" } });

    return NextResponse.json(
      coaches.map((coach) => ({
        id: coach.id,
        fullName: coach.fullName,
        elo: coach.elo,
      }))
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Не вдалося завантажити тренерів." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const fullName = body.fullName?.trim();
    const elo = Number(body.elo);

    if (!fullName || fullName.length > 200) {
      return NextResponse.json(
        { error: "ПІБ має містити від 1 до 200 символів." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(elo) || elo < 0) {
      return NextResponse.json(
        { error: "ELO має бути цілим невід'ємним числом." },
        { status: 400 }
      );
    }

    const em = await getEntityManager();
    const existing = await em.findOne("Coach", { fullName });

    if (existing) {
      return NextResponse.json(
        { error: "Тренер з таким ПІБ вже існує." },
        { status: 409 }
      );
    }

    const coach = em.create("Coach", { fullName, elo });
    await em.flush();

    return NextResponse.json(
      {
        id: coach.id,
        fullName: coach.fullName,
        elo: coach.elo,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Не вдалося створити тренера." },
      { status: 500 }
    );
  }
}
