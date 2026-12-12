
"use client";

import { useCallback, useEffect, useState } from "react";

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [isGroup, setIsGroup] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/subscriptions");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося завантажити абонементи.");
      }

      setSubscriptions(data);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  function resetForm() {
    setName("");
    setDescription("");
    setPrice("");
    setIsGroup(false);
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        editingId
          ? `/api/subscriptions/${editingId}`
          : "/api/subscriptions",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            description,
            price,
            isGroup,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося зберегти абонемент.");
      }

      setSuccess(
        editingId
          ? "Абонемент успішно оновлено."
          : "Абонемент успішно створено."
      );

      resetForm();
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEditing(subscription) {
    setEditingId(subscription.id);
    setName(subscription.name);
    setDescription(subscription.description || "");
    setPrice(String(subscription.price));
    setIsGroup(Boolean(subscription.isGroup));
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteSubscription(subscription) {
    const confirmed = window.confirm(
      `Ви дійсно хочете видалити абонемент "${subscription.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/subscriptions/${subscription.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося видалити абонемент.");
      }

      setSuccess(data.message);
      await loadSubscriptions();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="simple-page">
      <h1>Абонементи</h1>
      <p className="sub">
        Управління абонементами та їхньою вартістю MICS Chess.
      </p>

      <section className="notice" style={{ marginBottom: 24 }}>
        <h2 style={{ marginTop: 0, fontSize: 20 }}>
          {editingId ? "Редагування абонемента" : "Створення абонемента"}
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={formGrid}>
            <label style={fieldStyle}>
              <span>Назва</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={150}
                placeholder="Наприклад, Група (А1)"
                required
                style={inputStyle}
              />
            </label>

            <label style={fieldStyle}>
              <span>Вартість, ₴</span>
              <input
                type="number"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                min="0"
                step="0.01"
                placeholder="0.00"
                required
                style={inputStyle}
              />
            </label>

            <label style={{ ...fieldStyle, gridColumn: "1 / -1" }}>
              <span>Опис</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                rows={3}
                placeholder="Опис абонемента (необов'язково)"
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </label>

            <label style={checkboxStyle}>
              <input
                type="checkbox"
                checked={isGroup}
                onChange={(event) => setIsGroup(event.target.checked)}
              />
              <span>Груповий абонемент</span>
            </label>
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button type="submit" disabled={saving} style={buttonStyle}>
              {saving
                ? "Збереження..."
                : editingId
                  ? "Зберегти зміни"
                  : "Додати абонемент"}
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
              <th>Назва</th>
              <th>Тип</th>
              <th>Опис</th>
              <th>Вартість</th>
              <th>Дії</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Завантаження...</td>
              </tr>
            ) : subscriptions.length === 0 ? (
              <tr>
                <td colSpan={6}>Абонементів поки немає.</td>
              </tr>
            ) : (
              subscriptions.map((subscription) => (
                <tr key={subscription.id}>
                  <td>{subscription.id}</td>
                  <td>{subscription.name}</td>
                  <td>
                    {subscription.isGroup ? "Груповий" : "Індивідуальний"}
                  </td>
                  <td>{subscription.description || "—"}</td>
                  <td>{Number(subscription.price).toFixed(2)} ₴</td>
                  <td>
                    <div style={actionsStyle}>
                      <button
                        type="button"
                        onClick={() => startEditing(subscription)}
                        style={secondaryButtonStyle}
                      >
                        Редагувати
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteSubscription(subscription)}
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

const checkboxStyle = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  cursor: "pointer",
  gridColumn: "1 / -1",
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
