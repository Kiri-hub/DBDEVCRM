
"use client";

import { useCallback, useEffect, useState } from "react";

export default function GroupsPage() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadGroups = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/groups");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Не вдалося завантажити групи.");
      }

      setGroups(data);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const totalStudents = groups.reduce(
    (sum, group) => sum + group.activeStudentsCount,
    0
  );

  return (
    <main className="simple-page">
      <div style={headerStyle}>
        <div>
          <h1>Групи</h1>
          <p className="sub">
            Управління навчальними групами MICS Chess та їхніми учнями.
          </p>
        </div>

        <button
          type="button"
          onClick={loadGroups}
          disabled={loading}
          style={refreshButtonStyle}
        >
          {loading ? "Завантаження..." : "Оновити"}
        </button>
      </div>

      <div style={statsGrid}>
        <div className="notice" style={statCardStyle}>
          <div style={statLabelStyle}>Усього груп</div>
          <div style={statValueStyle}>{groups.length}</div>
        </div>

        <div className="notice" style={statCardStyle}>
          <div style={statLabelStyle}>Активних учнів у групах</div>
          <div style={statValueStyle}>{totalStudents}</div>
        </div>
      </div>

      {error && (
        <div className="notice error" style={{ marginBottom: 20 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="notice">Завантаження груп...</div>
      ) : groups.length === 0 ? (
        <div className="notice">
          Групових абонементів поки немає.
        </div>
      ) : (
        <div style={groupsGrid}>
          {groups.map((group) => (
            <section key={group.id} className="notice" style={groupCardStyle}>
              <div style={groupHeaderStyle}>
                <div>
                  <h2 style={groupTitleStyle}>{group.name}</h2>
                  <div style={groupDescriptionStyle}>
                    {group.description || "Груповий абонемент"}
                  </div>
                </div>

                <div style={countBadgeStyle}>
                  {group.activeStudentsCount} активних
                </div>
              </div>

              <div style={groupInfoStyle}>
                <div>
                  <span style={infoLabelStyle}>Вартість абонемента</span>
                  <strong>
                    {Number(group.price).toFixed(2)} ₴
                  </strong>
                </div>

                <div>
                  <span style={infoLabelStyle}>Усього призначень</span>
                  <strong>{group.studentsCount}</strong>
                </div>
              </div>

              <div style={dividerStyle} />

              <h3 style={studentsTitleStyle}>Учні групи</h3>

              {group.students.length === 0 ? (
                <div style={emptyStudentsStyle}>
                  У цій групі поки немає учнів.
                </div>
              ) : (
                <div style={studentsListStyle}>
                  {group.students.map((student) => (
                    <div
                      key={student.assignmentId}
                      style={studentRowStyle}
                    >
                      <div style={studentNameStyle}>
                        <strong>{student.studentName}</strong>

                        {!student.isActive && (
                          <span style={inactiveBadgeStyle}>
                            Неактивний
                          </span>
                        )}
                      </div>

                      <div style={coachStyle}>
                        Тренер: {student.coachName}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 16,
  flexWrap: "wrap",
  marginBottom: 24,
};

const refreshButtonStyle = {
  padding: "10px 16px",
  border: "1px solid #d1d5db",
  borderRadius: 8,
  background: "#ffffff",
  color: "#1e293b",
  cursor: "pointer",
  fontWeight: 600,
};

const statsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: 16,
  marginBottom: 24,
};

const statCardStyle = {
  padding: 20,
};

const statLabelStyle = {
  color: "#64748b",
  fontSize: 14,
  marginBottom: 8,
};

const statValueStyle = {
  fontSize: 28,
  fontWeight: 700,
};

const groupsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
  gap: 20,
  alignItems: "start",
};

const groupCardStyle = {
  padding: 20,
  minWidth: 0,
};

const groupHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: 12,
};

const groupTitleStyle = {
  margin: 0,
  fontSize: 21,
};

const groupDescriptionStyle = {
  color: "#64748b",
  fontSize: 13,
  marginTop: 6,
};

const countBadgeStyle = {
  whiteSpace: "nowrap",
  padding: "6px 10px",
  borderRadius: 20,
  background: "#dcfce7",
  color: "#166534",
  fontSize: 12,
  fontWeight: 600,
};

const groupInfoStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: 16,
  marginTop: 22,
};

const infoLabelStyle = {
  display: "block",
  color: "#64748b",
  fontSize: 12,
  marginBottom: 5,
};

const dividerStyle = {
  height: 1,
  background: "#e2e8f0",
  margin: "18px 0",
};

const studentsTitleStyle = {
  fontSize: 16,
  margin: "0 0 12px",
};

const studentsListStyle = {
  display: "flex",
  flexDirection: "column",
};

const studentRowStyle = {
  padding: "12px 0",
  borderBottom: "1px solid #e2e8f0",
};

const studentNameStyle = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  flexWrap: "wrap",
};

const coachStyle = {
  color: "#64748b",
  fontSize: 13,
  marginTop: 5,
};

const inactiveBadgeStyle = {
  padding: "3px 7px",
  borderRadius: 10,
  background: "#f1f5f9",
  color: "#64748b",
  fontSize: 11,
};

const emptyStudentsStyle = {
  color: "#64748b",
  fontSize: 14,
  padding: "12px 0",
};
