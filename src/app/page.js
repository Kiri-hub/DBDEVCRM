
async function loadStats() {
  try {
    const { getEntityManager } = await import("../lib/db/mikro-orm.js");
    const em = await getEntityManager();

    const [students, active, coaches, subs, assignments, payments] =
      await Promise.all([
        em.count("Student", {}),
        em.count("Student", { isActive: true }),
        em.count("Coach", {}),
        em.count("Subscription", {}),
        em.count("StudentSubscription", {}),
        em.find("Payment", {}),
      ]);

    const unpaid = payments.filter(
      (p) => String(p.status).toLowerCase() !== "paid"
    );

    return {
      students,
      active,
      coaches,
      subs,
      assignments,
      payments: payments.length,
      unpaid: unpaid.length,
    };
  } catch (e) {
    return { error: e.message };
  }
}

function Card({ title, value, tone = "" }) {
  return (
    <div className={`metric ${tone}`}>
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default async function Home() {
  const s = await loadStats();

  return (
    <>
      <header className="topbar">
        <div>
          <span className="eyebrow">MICS / DASHBOARD</span>
          <h1>Огляд школи</h1>
        </div>
        <span className="live">SQL Server</span>
      </header>

      {s.error ? (
        <div className="notice error">
          <b>Помилка підключення</b>
          <p>{s.error}</p>
          <small>
            Перевірте .env.local та доступність SQL Server.
          </small>
        </div>
      ) : (
        <>
          <div className="intro">
            <h2>Вітаємо в MICS</h2>
            <p>Поточні показники з вашої бази даних.</p>
          </div>

          <div className="metrics">
            <Card title="Усього учнів" value={s.students} />
            <Card title="Активні учні" value={s.active} tone="green" />
            <Card title="Тренери" value={s.coaches} />
            <Card title="Абонементи" value={s.subs} />
          </div>

          <h3 className="section-title">
            Призначення та оплати
          </h3>

          <div className="metrics">
            <Card title="Призначення" value={s.assignments} />
            <Card title="Платежів" value={s.payments} />
            <Card
              title="Не зі статусом paid"
              value={s.unpaid}
              tone="amber"
            />
          </div>

          <div className="notice">
            <b>Примітка</b>
            <p>
              Правила визначення прострочення ще потребують
              узгодження з календарем оплат MICS. Поки що
              панель не позначає платіж як прострочений автоматично.
            </p>
          </div>
        </>
      )}
    </>
  );
}
