
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

export default function StudentDetailsPage() {
  const params = useParams();
  const id = params.id;

  const [data, setData] = useState(null);
  const [debt, setDebt] = useState(null);
  const [debtError, setDebtError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStudent() {
      try {
        const response = await fetch(`/api/students/${id}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Не вдалося завантажити учня.");
        }

        setData(result);

        try {
          const debtResponse = await fetch(`/api/students/${id}/debt`);
          const debtResult = await debtResponse.json();

          if (!debtResponse.ok) {
            throw new Error(
              debtResult.error || "Не вдалося завантажити заборгованість."
            );
          }

          setDebt(Number(debtResult.debt));
        } catch (err) {
          setDebtError(err.message);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    if (id) loadStudent();
  }, [id]);

  if (loading) {
    return <main className="simple-page">Завантаження...</main>;
  }

  if (error) {
    return (
      <main className="simple-page">
        <div className="notice error">{error}</div>
        <Link href="/students">Повернутися до учнів</Link>
      </main>
    );
  }

  return (
    <main className="simple-page">
      <Link href="/students" style={backLinkStyle}>
        ← До списку учнів
      </Link>

      <h1>{data.student.fullName}</h1>
      <p className="sub">
        Детальна інформація про учня
      </p>

      <section style={statsGrid}>
        <div className="notice" style={statCard}>
          <div style={statLabel}>Статус</div>
          <div style={statValue}>
            {data.student.isActive ? "Активний" : "Неактивний"}
          </div>
        </div>

        <div className="notice" style={statCard}>
          <div style={statLabel}>Призначення</div>
          <div style={statValue}>
            {data.statistics.assignmentsCount}
          </div>
        </div>

        <div className="notice" style={statCard}>
          <div style={statLabel}>Тренери</div>
          <div style={statValue}>
            {data.statistics.coachesCount}
          </div>
        </div>

        <div className="notice" style={statCard}>
          <div style={statLabel}>Платежі</div>
          <div style={statValue}>
            {data.statistics.paymentsCount}
          </div>
        </div>

        <div className="notice" style={statCard}>
          <div style={statLabel}>Заборгованість</div>
          <div
            style={{
              ...statValue,
              color: debtError
                ? "#64748b"
                : debt > 0
                  ? "#dc2626"
                  : "#15803d",
            }}
          >
            {debtError
              ? "Недоступно"
              : debt === null
                ? "Завантаження..."
                : `${debt.toLocaleString("uk-UA", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })} грн`}
          </div>
        </div>
      </section>

      <h2 style={sectionTitle}>Абонементи та тренери</h2>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID призначення</th>
              <th>Абонемент</th>
              <th>Тип</th>
              <th>Тренер</th>
              <th>ELO</th>
              <th>Вартість</th>
            </tr>
          </thead>

          <tbody>
            {data.assignments.length === 0 ? (
              <tr>
                <td colSpan={6}>У учня поки немає призначень.</td>
              </tr>
            ) : (
              data.assignments.map((assignment) => (
                <tr key={assignment.assignmentId}>
                  <td>{assignment.assignmentId}</td>
                  <td>{assignment.subscriptionName}</td>
                  <td>
                    {assignment.subscriptionIsGroup
                      ? "Груповий"
                      : "Індивідуальний"}
                  </td>
                  <td>{assignment.coachFullName}</td>
                  <td>{assignment.coachElo}</td>
                  <td>
                    {Number(assignment.subscriptionPrice).toLocaleString("uk-UA")} грн
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h2 style={sectionTitle}>Історія платежів</h2>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID платежу</th>
              <th>Абонемент</th>
              <th>Тренер</th>
              <th>Період з</th>
              <th>Період до</th>
              <th>Сума</th>
              <th>Статус</th>
              <th>Дата оплати</th>
            </tr>
          </thead>

          <tbody>
            {data.payments.length === 0 ? (
              <tr>
                <td colSpan={8}>Платежів поки немає.</td>
              </tr>
            ) : (
              data.payments.map((payment) => (
                <tr key={payment.paymentId}>
                  <td>{payment.paymentId}</td>
                  <td>{payment.subscriptionName}</td>
                  <td>{payment.coachFullName}</td>
                  <td>{formatDate(payment.periodStart)}</td>
                  <td>{formatDate(payment.periodEnd)}</td>
                  <td>
                    {Number(payment.cost).toLocaleString("uk-UA")} грн
                  </td>
                  <td>
                    <span style={statusStyle(payment.status)}>
                      {payment.status === "paid"
                        ? "Оплачено"
                        : payment.status === "unpaid"
                          ? "Не оплачено"
                          : "Скасовано"}
                    </span>
                  </td>
                  <td>{formatDate(payment.paidAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = String(value).slice(0, 10);
  const [year, month, day] = date.split("-");

  return `${day}.${month}.${year}`;
}

function statusStyle(status) {
  const colors = {
    paid: { color: "#15803d", background: "#dcfce7" },
    unpaid: { color: "#b45309", background: "#fef3c7" },
    cancelled: { color: "#64748b", background: "#f1f5f9" },
  };

  return {
    display: "inline-block",
    padding: "4px 8px",
    borderRadius: 6,
    fontWeight: 600,
    fontSize: 13,
    ...colors[status],
  };
}

const backLinkStyle = {
  display: "inline-block",
  marginBottom: 20,
  color: "#2563eb",
  textDecoration: "none",
  fontWeight: 600,
};

const statsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
  gap: 16,
  marginTop: 24,
};

const statCard = {
  margin: 0,
};

const statLabel = {
  color: "#64748b",
  fontSize: 14,
  marginBottom: 8,
};

const statValue = {
  fontSize: 26,
  fontWeight: 700,
};

const sectionTitle = {
  marginTop: 32,
  marginBottom: 16,
};
