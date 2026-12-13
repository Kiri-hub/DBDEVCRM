
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

export default function CoachDetailsPage() {
  const params = useParams();
  const id = params.id;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCoach() {
      try {
        const response = await fetch(`/api/coaches/${id}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Не вдалося завантажити тренера.");
        }

        setData(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    if (id) loadCoach();
  }, [id]);

  if (loading) {
    return <main className="simple-page">Завантаження...</main>;
  }

  if (error) {
    return (
      <main className="simple-page">
        <div className="notice error">{error}</div>
        <Link href="/coaches">Повернутися до тренерів</Link>
      </main>
    );
  }

  return (
    <main className="simple-page">
      <Link href="/coaches" style={backLinkStyle}>
        ← До списку тренерів
      </Link>

      <h1>{data.coach.fullName}</h1>
      <p className="sub">Детальна інформація про тренера</p>

      <section style={statsGrid}>
        <div className="notice" style={statCard}>
          <div style={statLabel}>Рейтинг ELO</div>
          <div style={statValue}>{data.coach.elo}</div>
        </div>

        <div className="notice" style={statCard}>
          <div style={statLabel}>Кількість призначень</div>
          <div style={statValue}>{data.statistics.assignmentsCount}</div>
        </div>

        <div className="notice" style={statCard}>
          <div style={statLabel}>Унікальні учні</div>
          <div style={statValue}>{data.statistics.uniqueStudentsCount}</div>
        </div>
      </section>

      <h2 style={{ marginTop: 32, marginBottom: 16 }}>
        Учні та абонементи
      </h2>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID призначення</th>
              <th>Учень</th>
              <th>Абонемент</th>
              <th>Тип</th>
              <th>Вартість</th>
            </tr>
          </thead>

          <tbody>
            {data.assignments.length === 0 ? (
              <tr>
                <td colSpan={5}>У тренера поки немає призначень.</td>
              </tr>
            ) : (
              data.assignments.map((assignment) => (
                <tr key={assignment.assignmentId}>
                  <td>{assignment.assignmentId}</td>
                  <td>{assignment.studentFullName}</td>
                  <td>{assignment.subscriptionName}</td>
                  <td>
                    {assignment.subscriptionIsGroup ? "Груповий" : "Індивідуальний"}
                  </td>
                  <td>
                    {Number(assignment.subscriptionPrice).toLocaleString("uk-UA")} грн
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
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
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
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
  fontSize: 28,
  fontWeight: 700,
};
