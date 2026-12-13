"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export default function CoachesPage() {
  const [coaches, setCoaches] = useState([]);

  const [fullName, setFullName] = useState("");
  const [elo, setElo] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadCoaches = useCallback(async () => {
  setLoading(true);

  try {
    const response = await fetch("/api/coaches");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Не вдалося завантажити тренерів.");
    }

    setCoaches(Array.isArray(data) ? data : data.coaches || []);
    setError("");
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
    loadCoaches();
  }, [loadCoaches]);

  function resetForm() {
    setFullName("");
    setElo("");
    setEditingId(null);
  }

  function startEditing(coach) {
    setEditingId(coach.id);
    setFullName(coach.fullName);
    setElo(String(coach.elo ?? ""));
    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!fullName.trim()) {
      setError("Вкажіть ПІБ тренера.");
      return;
    }

    if (elo === "" || !Number.isInteger(Number(elo)) || Number(elo) < 0) {
      setError("Вкажіть коректний рейтинг ELO.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        editingId ? `/api/coaches/${editingId}` : "/api/coaches",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fullName: fullName.trim(),
            elo: Number(elo),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Не вдалося зберегти дані тренера."
        );
      }

      setSuccess(
        editingId
          ? "Дані тренера успішно оновлено."
          : "Тренера успішно додано."
      );

      resetForm();
      await loadCoaches();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteCoach(coach) {
    const confirmed = window.confirm(
      `Ви дійсно хочете видалити тренера "${coach.fullName}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/coaches/${coach.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося видалити тренера.");
      }

      setSuccess("Тренера успішно видалено.");

      if (editingId === coach.id) {
        resetForm();
      }

      await loadCoaches();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="simple-page">
      <h1>Тренери</h1>
      <p className="sub">
        Управління тренерами та їхніми рейтингами ELO.
      </p>

      <section className="notice" style={{ marginBottom: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 20 }}>
          {editingId ? `Редагування тренера №${editingId}` : "Додати тренера"}
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={formGrid}>
            <label style={fieldStyle}>
              <span>ПІБ тренера</span>
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                maxLength={200}
                placeholder="Введіть ПІБ тренера"
                required
                style={inputStyle}
              />
            </label>

            <label style={fieldStyle}>
              <span>Рейтинг ELO</span>
              <input
                type="number"
                min="0"
                step="1"
                value={elo}
                onChange={(event) => setElo(event.target.value)}
                placeholder="Наприклад, 1800"
                required
                style={inputStyle}
              />
            </label>
          </div>

          <div style={actionsStyle}>
            <button
              type="submit"
              disabled={saving}
              style={buttonStyle}
            >
              {saving
                ? "Збереження..."
                : editingId
                  ? "Зберегти зміни"
                  : "Додати тренера"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                style={secondaryButtonStyle}
              >
                Скасувати редагування
              </button>
            )}
          </div>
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
              <th>ПІБ тренера</th>
              <th>ELO</th>
              <th>Дії</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4}>Завантаження...</td>
              </tr>
            ) : coaches.length === 0 ? (
              <tr>
                <td colSpan={4}>Тренерів поки немає.</td>
              </tr>
            ) : (
              coaches.map((coach) => (
                <tr key={coach.id}>
                  <td>{coach.id}</td>
                  <td>{coach.fullName}</td>
                  <td>{coach.elo}</td>
                  <td>
                    <div style={actionsStyle}>
                      <Link
                        href={`/coaches/${coach.id}`}
                        style={{
                          padding: "7px 11px",
                          border: "1px solid #bfdbfe",
                          borderRadius: 7,
                          background: "#eff6ff",
                          color: "#1d4ed8",
                          textDecoration: "none",
                        }}
                      >
                        Детальніше
                      </Link>
                      <button
                        type="button"
                        onClick={() => startEditing(coach)}
                        style={secondaryButtonStyle}
                      >
                        Редагувати
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteCoach(coach)}
                        style={dangerButtonStyle}
                      >
                        Видалити
                      </button>
                    </div>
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

const actionsStyle = {
  display: "flex",
  gap: 8,
  flexWrap: "wrap",
  marginTop: 16,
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

const secondaryButtonStyle = {
  padding: "7px 11px",
  border: "1px solid #d1d5db",
  borderRadius: 7,
  background: "#ffffff",
  color: "#1e293b",
  cursor: "pointer",
};

const dangerButtonStyle = {
  padding: "7px 11px",
  border: "1px solid #fecaca",
  borderRadius: 7,
  background: "#fff1f2",
  color: "#b91c1c",
  cursor: "pointer",
};
