
import { NextResponse } from "next/server";
import { getEntityManager } from "../../../../lib/db/mikro-orm.js";

export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Некоректний ID абонемента." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const em = await getEntityManager();
    const subscription = await em.findOne("Subscription", { id });

    if (!subscription) {
      return NextResponse.json(
        { error: "Абонемент не знайдено." },
        { status: 404 }
      );
    }

    const changes = {};

    if (Object.hasOwn(body, "name")) {
      const name = body.name?.trim();

      if (!name || name.length > 150) {
        return NextResponse.json(
          { error: "Назва має містити від 1 до 150 символів." },
          { status: 400 }
        );
      }

      changes.name = name;
    }

    if (Object.hasOwn(body, "description")) {
      const description = body.description?.trim() || null;

      if (description && description.length > 500) {
        return NextResponse.json(
          { error: "Опис не може перевищувати 500 символів." },
          { status: 400 }
        );
      }

      changes.description = description;
    }

    if (Object.hasOwn(body, "price")) {
      const price = Number(body.price);

      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json(
          { error: "Вкажіть коректну невід'ємну вартість." },
          { status: 400 }
        );
      }

      changes.price = price.toFixed(2);
    }

    if (Object.hasOwn(body, "isGroup")) {
      if (typeof body.isGroup !== "boolean") {
        return NextResponse.json(
          { error: "Некоректний тип абонемента." },
          { status: 400 }
        );
      }

      changes.isGroup = body.isGroup;
    }

    if (Object.keys(changes).length === 0) {
      return NextResponse.json(
        { error: "Немає даних для оновлення." },
        { status: 400 }
      );
    }

    await em.nativeUpdate("Subscription", { id }, changes);

    return NextResponse.json({
      id,
      name: changes.name ?? subscription.name,
      description: Object.hasOwn(changes, "description")
        ? changes.description
        : subscription.description,
      price: changes.price ?? subscription.price,
      isGroup: changes.isGroup ?? subscription.isGroup,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося оновити абонемент." },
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
        { error: "Некоректний ID абонемента." },
        { status: 400 }
      );
    }

    const em = await getEntityManager();
    const subscription = await em.findOne("Subscription", { id });

    if (!subscription) {
      return NextResponse.json(
        { error: "Абонемент не знайдено." },
        { status: 404 }
      );
    }

    const assignmentsCount = await em.count(
      "StudentSubscription",
      { subscription: id }
    );

    if (assignmentsCount > 0) {
      return NextResponse.json(
        {
          error: `Цей абонемент використовується у ${assignmentsCount} призначеннях. Видалення неможливе.`,
        },
        { status: 409 }
      );
    }

    await em.nativeDelete("Subscription", { id });

    return NextResponse.json({
      success: true,
      message: "Абонемент успішно видалено.",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Не вдалося видалити абонемент." },
      { status: 500 }
    );
  }
}
