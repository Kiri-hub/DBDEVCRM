
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const em = await getEntityManager();

    const subscriptions = await em.find(
      "Subscription",
      {},
      { orderBy: { id: "ASC" } }
    );

    return NextResponse.json(
      subscriptions.map((subscription) => ({
        id: subscription.id,
        name: subscription.name,
        description: subscription.description,
        price: subscription.price,
        isGroup: subscription.isGroup,
      }))
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося завантажити абонементи." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const name = body.name?.trim();
    const description = body.description?.trim() || null;
    const price = Number(body.price);
    const isGroup = body.isGroup ?? false;

    if (!name || name.length > 150) {
      return NextResponse.json(
        { error: "Назва має містити від 1 до 150 символів." },
        { status: 400 }
      );
    }

    if (description && description.length > 500) {
      return NextResponse.json(
        { error: "Опис не може перевищувати 500 символів." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json(
        { error: "Вкажіть коректну невід'ємну вартість." },
        { status: 400 }
      );
    }

    if (typeof isGroup !== "boolean") {
      return NextResponse.json(
        { error: "Некоректний тип абонемента." },
        { status: 400 }
      );
    }

    const em = await getEntityManager();

    const subscription = em.create("Subscription", {
      name,
      description,
      price: price.toFixed(2),
      isGroup,
    });

    await em.flush();

    return NextResponse.json(
      {
        id: subscription.id,
        name: subscription.name,
        description: subscription.description,
        price: subscription.price,
        isGroup: subscription.isGroup,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося створити абонемент." },
      { status: 500 }
    );
  }
}
