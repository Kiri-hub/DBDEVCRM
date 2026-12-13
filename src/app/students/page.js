"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export default function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [fullName, setFullName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadStudents = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/students");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося завантажити учнів.");
      }

      setStudents(data);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  function resetForm() {
    setFullName("");
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        editingId ? `/api/students/${editingId}` : "/api/students",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ fullName }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося зберегти учня.");
      }

      setSuccess(
        editingId
          ? "Дані учня оновлено."
          : "Учня успішно додано."
      );

      resetForm();
      await loadStudents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEditing(student) {
    setEditingId(student.id);
    setFullName(student.fullName);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleActive(student) {
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/students/${student.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isActive: !student.isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося змінити статус.");
      }

      setSuccess(
        student.isActive ? "Учня деактивовано." : "Учня активовано."
      );

      await loadStudents();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteStudent(student) {
    const confirmed = window.confirm(
      `Видалити учня "${student.fullName}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/students/${student.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося видалити учня.");
      }

      setSuccess(data.message);
      await loadStudents();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="simple-page">
      <h1>Учні</h1>
      <p className="sub">
        Управління учнями школи MICS Chess.
      </p>

      <section className="notice" style={{ marginBottom: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 20 }}>
          {editingId ? "Редагування учня" : "Додавання учня"}
        </h2>

        <form onSubmit={handleSubmit}>
          <label style={fieldStyle}>
            <span>ПІБ учня</span>
            <input
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              maxLength={150}
              placeholder="Введіть ім'я та прізвище"
              required
              style={inputStyle}
            />
          </label>

          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button type="submit" disabled={saving} style={buttonStyle}>
              {saving
                ? "Збереження..."
                : editingId
                  ? "Зберегти зміни"
                  : "Додати учня"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                style={secondaryButtonStyle}
              >
                Скасувати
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
              <th>ПІБ</th>
              <th>Статус</th>
              <th>Дії</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4}>Завантаження...</td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={4}>Учнів поки немає.</td>
              </tr>
            ) : (
              students.map((student) => (
                <tr key={student.id}>
                  <td>{student.id}</td>
                  <td>{student.fullName}</td>
                  <td>
                    <span
                      style={{
                        color: student.isActive ? "#15803d" : "#64748b",
                        fontWeight: 600,
                      }}
                    >
                      {student.isActive ? "Активний" : "Неактивний"}
                    </span>
                  </td>
                  <td>
                    <div style={actionsStyle}>
                      <Link
                        href={`/students/${student.id}`}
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
                        onClick={() => startEditing(student)}
                        style={secondaryButtonStyle}
                      >
                        Редагувати
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleActive(student)}
                        style={secondaryButtonStyle}
                      >
                        {student.isActive ? "Деактивувати" : "Активувати"}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteStudent(student)}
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
