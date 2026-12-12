
"use client";

import { useCallback, useEffect, useState } from "react";

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const [cost, setCost] = useState("");
  const [firstPaymentDate, setFirstPaymentDate] = useState("");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/payments");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося завантажити оплати.");
      }

      setPayments(data.payments || []);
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

  function resetForm() {
    setCost("");
    setFirstPaymentDate("");
    setPeriodStart("");
    setPeriodEnd("");
    setEditingId(null);
  }

  function startEditing(payment) {
    setEditingId(payment.id);
    setCost(String(payment.cost));
    setFirstPaymentDate(String(payment.firstPaymentDate).slice(0, 10));
    setPeriodStart(
      payment.periodStart ? String(payment.periodStart).slice(0, 10) : ""
    );
    setPeriodEnd(
      payment.periodEnd ? String(payment.periodEnd).slice(0, 10) : ""
    );

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!editingId) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/payments/${editingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          cost,
          firstPaymentDate,
          periodStart,
          periodEnd,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося оновити оплату.");
      }

      setSuccess("Оплату успішно оновлено.");
      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function getLocalDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  async function confirmPayment(payment) {
    const confirmed = window.confirm(
      `Підтвердити оплату №${payment.id} від ${payment.studentName}? Після підтвердження буде створено наступний платіж.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/payments/${payment.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "confirm",
          paidAt: getLocalDate(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося підтвердити оплату.");
      }

      setSuccess(
        data.nextPaymentCreated
          ? "Оплату підтверджено. Наступний платіж автоматично створено."
          : "Оплату підтверджено. Наступний платіж уже існував."
      );

      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function cancelPayment(payment) {
    const confirmed = window.confirm(
      `Скасувати оплату №${payment.id}? Запис залишиться в історії.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/payments/${payment.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "cancel",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося скасувати оплату.");
      }

      setSuccess("Оплату успішно скасовано.");
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  function formatDate(value) {
    return value ? String(value).slice(0, 10) : "—";
  }

  function formatMoney(value) {
    return `${Number(value || 0).toLocaleString("uk-UA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ₴`;
  }

  function getStatusLabel(value) {
    if (value === "paid") return "Оплачено";
    if (value === "cancelled") return "Скасовано";
    return "Не оплачено";
  }

  return (
    <main className="simple-page">
      <h1>Оплати</h1>

      <p className="sub">
        Управління платежами та історією оплат учнів.
      </p>

      {editingId && (
        <section className="notice" style={{ marginBottom: 24 }}>
          <h2 style={{ marginTop: 0, fontSize: 20 }}>
            Редагування оплати №{editingId}
          </h2>

          <form onSubmit={handleSubmit}>
            <div style={formGrid}>
              <label style={fieldStyle}>
                <span>Сума, грн</span>
                <input
                  type="number"
                  min="0"
                  max="99999999.99"
                  step="0.01"
                  value={cost}
                  onChange={(event) => setCost(event.target.value)}
                  required
                  style={inputStyle}
                />
              </label>

              <label style={fieldStyle}>
                <span>Дата першого платежу</span>
                <input
                  type="date"
                  value={firstPaymentDate}
                  onChange={(event) =>
                    setFirstPaymentDate(event.target.value)
                  }
                  required
                  style={inputStyle}
                />
              </label>

              <label style={fieldStyle}>
                <span>Початок періоду</span>
                <input
                  type="date"
                  value={periodStart}
                  onChange={(event) => setPeriodStart(event.target.value)}
                  required
                  style={inputStyle}
                />
              </label>

              <label style={fieldStyle}>
                <span>Кінець періоду</span>
                <input
                  type="date"
                  value={periodEnd}
                  onChange={(event) => setPeriodEnd(event.target.value)}
                  required
                  style={inputStyle}
                />
              </label>
            </div>

            <div style={actionsStyle}>
              <button
                type="submit"
                disabled={saving}
                style={{ ...buttonStyle, marginTop: 16 }}
              >
                {saving ? "Збереження..." : "Зберегти зміни"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                style={{ ...secondaryButtonStyle, marginTop: 16 }}
              >
                Скасувати редагування
              </button>
            </div>
          </form>
        </section>
      )}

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

      <div className="table-wrap payments-table">
        <table style={tableStyle}>
          <colgroup>
            <col style={{ width: 55 }} />
            <col style={{ width: 230 }} />
            <col style={{ width: 190 }} />
            <col style={{ width: 230 }} />
            <col style={{ width: 125 }} />
            <col style={{ width: 135 }} />
            <col style={{ width: 140 }} />
            <col style={{ width: 130 }} />
            <col style={{ width: 190 }} />
          </colgroup>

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
              <th style={actionsColumnStyle}>Дії</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9}>Завантаження...</td>
              </tr>
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={9}>Оплат поки немає.</td>
              </tr>
            ) : (
              payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.id}</td>

                  <td style={textCellStyle}>
                    {payment.studentName}
                  </td>

                  <td style={textCellStyle}>
                    {payment.subscriptionName}
                  </td>

                  <td style={textCellStyle}>
                    {payment.coachName}
                  </td>

                  <td>{formatMoney(payment.cost)}</td>

                  <td>
                    {formatDate(payment.periodStart)}
                    <br />
                    {formatDate(payment.periodEnd)}
                  </td>

                  <td>{formatDate(payment.paidAt)}</td>

                  <td>{getStatusLabel(payment.status)}</td>

                  <td style={actionsColumnStyle}>
                    {payment.status !== "cancelled" && (
                      <div style={paymentActionsStyle}>
                        {payment.status === "unpaid" && (
                          <button
                            type="button"
                            onClick={() => confirmPayment(payment)}
                            style={successButtonStyle}
                          >
                            Підтвердити оплату
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => startEditing(payment)}
                          style={secondaryButtonStyle}
                        >
                          Редагувати
                        </button>

                        <button
                          type="button"
                          onClick={() => cancelPayment(payment)}
                          style={dangerButtonStyle}
                        >
                          Скасувати
                        </button>
                      </div>
                    )}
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
};

const paymentActionsStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: 8,
  width: "100%",
};

const tableStyle = {
  width: "100%",
  minWidth: 1425,
  tableLayout: "fixed",
  borderCollapse: "collapse",
};

const textCellStyle = {
  whiteSpace: "normal",
  overflowWrap: "anywhere",
  wordBreak: "normal",
  lineHeight: 1.4,
  verticalAlign: "middle",
};

const actionsColumnStyle = {
  width: 190,
  minWidth: 190,
  whiteSpace: "normal",
  verticalAlign: "middle",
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
  minWidth: 145,
  whiteSpace: "nowrap",
};

const dangerButtonStyle = {
  padding: "7px 11px",
  border: "1px solid #fecaca",
  borderRadius: 7,
  background: "#fff1f2",
  color: "#b91c1c",
  cursor: "pointer",
  minWidth: 145,
  whiteSpace: "nowrap",
};

const successButtonStyle = {
  padding: "7px 11px",
  border: "1px solid #bbf7d0",
  borderRadius: 7,
  background: "#f0fdf4",
  color: "#166534",
  cursor: "pointer",
  minWidth: 170,
  whiteSpace: "nowrap",
};
