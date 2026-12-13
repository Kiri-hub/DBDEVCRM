
"use client";

import { useEffect, useMemo, useState } from "react";

function formatMoney(value) {
  return `${Math.round(Number(value || 0)).toLocaleString("uk-UA")} ₴`;
}

function formatDate(value) {
  return value ? String(value).slice(0, 10) : "—";
}

function formatMonth(value) {
  if (!value) return "";

  const [year, month] = value.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);

  return new Intl.DateTimeFormat("uk-UA", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function Card({ title, value, tone = "", description }) {
  return (
    <div className={`metric ${tone}`}>
      <span>{title}</span>
      <strong>{value}</strong>
      {description && (
        <small style={{ display: "block", color: "#7b8497", marginTop: 8 }}>
          {description}
        </small>
      )}
    </div>
  );
}

const filters = [
  { id: "current", label: "Оплачені та прострочені" },
  { id: "paid", label: "Оплачені" },
  { id: "overdue", label: "Прострочені" },
  { id: "future", label: "Майбутні" },
  { id: "cancelled", label: "Скасовані" },
];

const filterButtonStyle = (active) => ({
  padding: "9px 13px",
  border: active ? "1px solid #2563eb" : "1px solid #d1d5db",
  borderRadius: 8,
  background: active ? "#2563eb" : "#ffffff",
  color: active ? "#ffffff" : "#334155",
  cursor: "pointer",
  fontWeight: 600,
  whiteSpace: "nowrap",
});

const dateInputStyle = {
  padding: "9px 11px",
  border: "1px solid #d1d5db",
  borderRadius: 8,
  background: "#ffffff",
  color: "#334155",
  fontSize: 14,
};

function getCategoryLabel(category) {
  if (category === "paid") return "Оплачено";
  if (category === "overdue") return "Просрочено";
  if (category === "future") return "Майбутній платіж";
  if (category === "cancelled") return "Скасовано";
  return "Невизначено";
}

function getCategoryStyle(category) {
  if (category === "paid") {
    return {
      background: "#e6f5ed",
      color: "#18774e",
    };
  }

  if (category === "overdue") {
    return {
      background: "#fff0f0",
      color: "#b91c1c",
    };
  }

  if (category === "future") {
    return {
      background: "#eff6ff",
      color: "#1d4ed8",
    };
  }

  return {
    background: "#f1f5f9",
    color: "#475569",
  };
}

export default function Home() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("current");
  const [selectedDate, setSelectedDate] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await fetch("/api/dashboard");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Не вдалося завантажити статистику.");
        }

        setStats(data);
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const filteredPayments = useMemo(() => {
    if (!stats?.payments) return [];

    if (filter === "current") {
      return stats.payments.filter(
        (payment) =>
          payment.category === "paid" ||
          payment.category === "overdue"
      );
    }

    return stats.payments.filter(
      (payment) => payment.category === filter
    );
  }, [stats, filter]);

  const evaluationDate = selectedDate || stats?.today || "";

  const overdueOnDatePayments = useMemo(() => {
    if (!stats?.payments || !evaluationDate) return [];

    return stats.payments
      .filter((payment) => {
        const status = String(payment.status).toLowerCase();

        if (status !== "unpaid") return false;
        if (!payment.dueDate) return false;

        return payment.dueDate <= evaluationDate;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [stats, evaluationDate]);

  const overdueOnDateAmount = overdueOnDatePayments.reduce(
    (total, payment) => total + Number(payment.cost || 0),
    0
  );

  if (loading) {
    return (
      <div className="notice">
        Завантаження огляду школи...
      </div>
    );
  }

  if (error || !stats) {
    return (
      <>
        <header className="topbar">
          <div>
            <span className="eyebrow">MICS / DASHBOARD</span>
            <h1>Огляд школи</h1>
          </div>
          <span className="live">SQL Server</span>
        </header>

        <div className="notice error">
          <b>Помилка завантаження</b>
          <p>{error || "Не вдалося отримати дані."}</p>
        </div>
      </>
    );
  }

  const monthName = formatMonth(stats.currentMonth);

  return (
    <>
      <header className="topbar">
        <div>
          <span className="eyebrow">MICS / DASHBOARD</span>
          <h1>Огляд школи</h1>
        </div>
        <span className="live">SQL Server</span>
      </header>

      <div className="intro">
        <h2>Вітаємо в MICS</h2>
        <p>Поточні показники з вашої бази даних.</p>
      </div>

      <div className="metrics">
        <Card title="Усього учнів" value={stats.students} />
        <Card
          title="Активні учні"
          value={stats.activeStudents}
          tone="green"
        />
        <Card title="Тренери" value={stats.coaches} />
        <Card title="Абонементи" value={stats.subscriptions} />
      </div>

      <h3 className="section-title">
        Призначення та оплати
      </h3>

      <div className="metrics">
        <Card title="Призначення" value={stats.assignments} />
        <Card title="Платежів" value={stats.paymentCount} />
        <Card
          title="Просрочені"
          value={stats.overdueCount}
          tone="red"
          description={formatMoney(stats.overdueAmount)}
        />
      </div>

      <h3 className="section-title">
        Фінансова статистика · {monthName}
      </h3>

      <div className="metrics">
        <Card
          title="Отримано за місяць"
          value={formatMoney(stats.paidThisMonthAmount)}
          tone="green"
          description={`${stats.paidThisMonthCount} платежів`}
        />

        <Card
          title="Майбутні платежі цього місяця"
          value={formatMoney(stats.futureThisMonthAmount)}
          description={`${stats.futureThisMonthCount} платежів`}
        />

        <Card
          title="Усі майбутні платежі"
          value={formatMoney(stats.futureAllAmount)}
          description={`${stats.futureAllCount} платежів`}
        />

        <Card
          title="Прострочена заборгованість"
          value={formatMoney(stats.overdueAmount)}
          tone="red"
          description={`${stats.overdueCount} платежів`}
        />
      </div>

      <h3 className="section-title">
        Прострочені платежі на конкретну дату
      </h3>

      <div
        className="notice"
        style={{
          marginBottom: 20,
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          alignItems: "end",
        }}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span>Перевірити заборгованість станом на дату</span>
          <input
            type="date"
            value={evaluationDate}
            onChange={(event) => setSelectedDate(event.target.value)}
            style={dateInputStyle}
          />
        </label>

        <button
          type="button"
          onClick={() => setSelectedDate(stats.today)}
          style={filterButtonStyle(false)}
        >
          Сьогодні
        </button>

        <div style={{ marginLeft: "auto" }}>
          <div style={{ color: "#64748b", fontSize: 13 }}>
            Прострочена заборгованість на {formatDate(evaluationDate)}
          </div>
          <strong style={{ fontSize: 23 }}>
            {formatMoney(overdueOnDateAmount)}
          </strong>
          <div style={{ color: "#64748b", fontSize: 13 }}>
            {overdueOnDatePayments.length} платежів
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Учень</th>
              <th>Абонемент</th>
              <th>Тренер</th>
              <th>Сума</th>
              <th>Дата платежу</th>
              <th>Статус на вибрану дату</th>
            </tr>
          </thead>

          <tbody>
            {overdueOnDatePayments.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty">
                  На вибрану дату прострочених платежів немає.
                </td>
              </tr>
            ) : (
              overdueOnDatePayments.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.id}</td>
                  <td>{payment.studentName}</td>
                  <td>{payment.subscriptionName}</td>
                  <td>{payment.coachName}</td>
                  <td>{formatMoney(payment.cost)}</td>
                  <td>{formatDate(payment.dueDate)}</td>
                  <td>
                    <span
                      style={{
                        ...getCategoryStyle("overdue"),
                        display: "inline-block",
                        padding: "6px 9px",
                        borderRadius: 7,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      Прострочено
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h3 className="section-title">
        Платежі
      </h3>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 16,
        }}
      >
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            style={filterButtonStyle(filter === item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Учень</th>
              <th>Абонемент</th>
              <th>Тренер</th>
              <th>Сума</th>
              <th>Період</th>
              <th>Дата оплати</th>
              <th>Статус</th>
            </tr>
          </thead>

          <tbody>
            {filteredPayments.length === 0 ? (
              <tr>
                <td colSpan={8} className="empty">
                  Платежів у цій категорії немає.
                </td>
              </tr>
            ) : (
              filteredPayments.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.id}</td>
                  <td>{payment.studentName}</td>
                  <td>{payment.subscriptionName}</td>
                  <td>{payment.coachName}</td>
                  <td>{formatMoney(payment.cost)}</td>
                  <td>
                    {formatDate(payment.periodStart)}
                    <br />
                    {formatDate(payment.periodEnd)}
                  </td>
                  <td>{formatDate(payment.paidAt)}</td>
                  <td>
                    <span
                      style={{
                        ...getCategoryStyle(payment.category),
                        display: "inline-block",
                        padding: "6px 9px",
                        borderRadius: 7,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {getCategoryLabel(payment.category)}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
