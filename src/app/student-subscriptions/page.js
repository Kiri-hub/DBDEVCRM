
"use client";

import { useCallback, useEffect, useState } from "react";

export default function StudentSubscriptionsPage() {
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [coaches, setCoaches] = useState([]);

  const [studentId, setStudentId] = useState("");
  const [subscriptionId, setSubscriptionId] = useState("");
  const [coachId, setCoachId] = useState("");
  const [firstPaymentDate, setFirstPaymentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/student-subscriptions");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося завантажити дані.");
      }

      setAssignments(data.assignments);
      setStudents(data.students);
      setSubscriptions(data.subscriptions);
      setCoaches(data.coaches);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!studentId || !subscriptionId || !coachId || !firstPaymentDate) {
      setError("Необхідно обрати учня, абонемент, тренера та дату першого платежу.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/student-subscriptions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentId,
          subscriptionId,
          coachId,
          firstPaymentDate,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося створити призначення.");
      }

      setSuccess("Призначення та перший платіж успішно створено.");
      setStudentId("");
      setSubscriptionId("");
      setCoachId("");

      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="simple-page">
      <h1>Призначення</h1>
      <p className="sub">
        Прив'язка учнів до абонементів і тренерів.
      </p>

      <section className="notice" style={{ marginBottom: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 20 }}>
          Нове призначення
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={formGrid}>
            <label style={fieldStyle}>
              <span>Учень</span>
              <select
                value={studentId}
                onChange={(event) => setStudentId(event.target.value)}
                required
                style={inputStyle}
              >
                <option value="">Оберіть учня</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.fullName}
                    {student.isActive ? "" : " (неактивний)"}
                  </option>
                ))}
              </select>
            </label>

            <label style={fieldStyle}>
              <span>Абонемент</span>
              <select
                value={subscriptionId}
                onChange={(event) => setSubscriptionId(event.target.value)}
                required
                style={inputStyle}
              >
                <option value="">Оберіть абонемент</option>
                {subscriptions.map((subscription) => (
                  <option key={subscription.id} value={subscription.id}>
                    {subscription.name} · {subscription.price} ₴
                  </option>
                ))}
              </select>
            </label>

            <label style={fieldStyle}>
              <span>Тренер</span>
              <select
                value={coachId}
                onChange={(event) => setCoachId(event.target.value)}
                required
                style={inputStyle}
              >
                <option value="">Оберіть тренера</option>
                {coaches.map((coach) => (
                  <option key={coach.id} value={coach.id}>
                    {coach.fullName}
                  </option>
                ))}
              </select>
            </label>

            <label style={fieldStyle}>
              <span>Дата першого платежу</span>
              <input
                type="date"
                value={firstPaymentDate}
                onChange={(event) => setFirstPaymentDate(event.target.value)}
                required
                style={inputStyle}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{ ...buttonStyle, marginTop: 16 }}
          >
            {saving ? "Збереження..." : "Створити призначення"}
          </button>
        </form>
      </section>

      {error && (
        <div className="notice error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {success && (
        <div className="notice" style={{ marginBottom: 16 }}>
          {success}
        </div>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Учень</th>
              <th>Абонемент</th>
              <th>Тренер</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4}>Завантаження...</td>
              </tr>
            ) : assignments.length === 0 ? (
              <tr>
                <td colSpan={4}>Призначень поки немає.</td>
              </tr>
            ) : (
              assignments.map((assignment) => (
                <tr key={assignment.id}>
                  <td>{assignment.id}</td>
                  <td>{assignment.studentName}</td>
                  <td>{assignment.subscriptionName}</td>
                  <td>{assignment.coachName}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

const formGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 16,
};

const fieldStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 8,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "11px 12px",
  border: "1px solid #d1d5db",
  borderRadius: 8,
  background: "#ffffff",
  fontSize: 15,
};

const buttonStyle = {
  padding: "11px 18px",
  border: "none",
  borderRadius: 8,
  background: "#2563eb",
  color: "#ffffff",
  fontWeight: 600,
  cursor: "pointer",
};
