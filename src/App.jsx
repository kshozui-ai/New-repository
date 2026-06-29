import React, { useState, useEffect, useMemo } from "react";
import { Plus, X, Users, Phone, Clock, ChevronLeft, ChevronRight, Flame, Trash2 } from "lucide-react";

/* ----------------------------------------------------------------
  焼肉 予約一覧 — 名前・時間・人数・連絡先だけをパッと見やすく
  時間順のカードリストで、今日の予約が一目でわかる
------------------------------------------------------------------*/

const STORAGE_KEY = "yakiniku-reservations-simple-v1";

function pad(n) { return n.toString().padStart(2, "0"); }

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fmtDateLabel(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const days = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getMonth() + 1}月${d.getDate()}日(${days[d.getDay()]})`;
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addMonths(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00");
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
}

function fmtMonthLabel(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return `${d.getFullYear()}年${d.getMonth() + 1}月`;
}

function buildMonthGrid(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const year = d.getFullYear();
  const month = d.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay(); // 0=日
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(`${year}-${pad(month + 1)}-${pad(day)}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function timeOptions() {
  const opts = [];
  for (let h = 11; h <= 23; h++) {
    for (let m = 0; m < 60; m += 15) {
      opts.push(`${pad(h)}:${pad(m)}`);
    }
  }
  return opts;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

const emptyForm = (date) => ({
  id: uid(),
  date,
  time: "18:00",
  name: "",
  people: 2,
  phone: "",
  note: "",
});

export default function ReservationApp() {
  const [view, setView] = useState("calendar"); // 'calendar' | 'day'
  const [month, setMonth] = useState(`${todayStr().slice(0, 7)}-01`);
  const [date, setDate] = useState(todayStr());
  const [reservations, setReservations] = useState([]);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setReservations(JSON.parse(raw));
    } catch (e) {
      /* 保存データが無い場合は何もしない */
    }
  }, []);

  function persist(next) {
    setReservations(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      setError("保存に失敗しました。もう一度お試しください。");
      setTimeout(() => setError(""), 3000);
    }
  }

  const dayList = useMemo(
    () =>
      reservations
        .filter((r) => r.date === date)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [reservations, date]
  );

  const totalPeople = dayList.reduce((s, r) => s + Number(r.people || 0), 0);

  const dayStats = useMemo(() => {
    const map = {};
    reservations.forEach((r) => {
      if (!map[r.date]) map[r.date] = { count: 0, people: 0 };
      map[r.date].count += 1;
      map[r.date].people += Number(r.people || 0);
    });
    return map;
  }, [reservations]);

  function openDay(d) {
    setDate(d);
    setView("day");
  }

  function openNew() {
    setModal({ mode: "new", data: emptyForm(date) });
  }
  function openEdit(r) {
    setModal({ mode: "edit", data: { ...r } });
  }
  function closeModal() {
    setModal(null);
  }
  function saveModal(data) {
    if (!data.name.trim()) {
      setError("お名前を入力してください。");
      setTimeout(() => setError(""), 2500);
      return;
    }
    const exists = reservations.some((r) => r.id === data.id);
    const next = exists
      ? reservations.map((r) => (r.id === data.id ? data : r))
      : [...reservations, data];
    persist(next);
    setModal(null);
  }
  function deleteReservation(id) {
    persist(reservations.filter((r) => r.id !== id));
    setModal(null);
  }

  return (
    <div style={styles.page}>
      <style>{globalCss}</style>

      {view === "calendar" ? (
        <>
          <header style={styles.header}>
            <div style={styles.brandRow}>
              <Flame size={22} color="#e0762f" strokeWidth={2.2} />
              <span style={styles.brandText}>予約カレンダー</span>
            </div>
            <div style={styles.dateNav}>
              <button style={styles.navBtn} onClick={() => setMonth(addMonths(month, -1))} aria-label="前月">
                <ChevronLeft size={18} />
              </button>
              <div style={styles.dateLabel}>{fmtMonthLabel(month)}</div>
              <button style={styles.navBtn} onClick={() => setMonth(addMonths(month, 1))} aria-label="翌月">
                <ChevronRight size={18} />
              </button>
              <button style={styles.todayBtn} onClick={() => setMonth(`${todayStr().slice(0, 7)}-01`)}>今月</button>
            </div>
          </header>

          <CalendarGrid month={month} dayStats={dayStats} onSelectDay={openDay} />
        </>
      ) : (
        <>
          <header style={styles.header}>
            <button style={styles.backBtn} onClick={() => setView("calendar")} aria-label="カレンダーへ戻る">
              <ChevronLeft size={18} />
              カレンダー
            </button>
            <div style={styles.dateNav}>
              <button style={styles.navBtn} onClick={() => setDate(addDays(date, -1))} aria-label="前日">
                <ChevronLeft size={18} />
              </button>
              <div style={styles.dateLabel}>{fmtDateLabel(date)}</div>
              <button style={styles.navBtn} onClick={() => setDate(addDays(date, 1))} aria-label="翌日">
                <ChevronRight size={18} />
              </button>
              <button style={styles.todayBtn} onClick={() => setDate(todayStr())}>今日</button>
            </div>
          </header>

          <div style={styles.summaryBar}>
            <div style={styles.summaryItem}>
              <span style={styles.summaryNum}>{dayList.length}</span>
              <span style={styles.summaryLabel}>件の予約</span>
            </div>
            <div style={styles.summaryDivider} />
            <div style={styles.summaryItem}>
              <span style={styles.summaryNum}>{totalPeople}</span>
              <span style={styles.summaryLabel}>名 来店予定</span>
            </div>
          </div>

          {error && <div style={styles.errorBanner}>{error}</div>}

          <div style={styles.listWrap}>
            {dayList.length === 0 && (
              <div style={styles.emptyState}>
                この日の予約はまだありません
              </div>
            )}

            {dayList.map((r) => (
              <button key={r.id} style={styles.card} onClick={() => openEdit(r)}>
                <div style={styles.cardTime}>{r.time}</div>
                <div style={styles.cardMain}>
                  <div style={styles.cardName}>{r.name}様</div>
                  <div style={styles.cardRow}>
                    <span style={styles.cardPeople}>
                      <Users size={15} style={{ marginRight: 4 }} />
                      <span style={styles.cardPeopleNum}>{r.people}</span>名
                    </span>
                    {r.phone && (
                      <span style={styles.cardPhone}>
                        <Phone size={14} style={{ marginRight: 4 }} />
                        {r.phone}
                      </span>
                    )}
                  </div>
                  {r.note && <div style={styles.cardNote}>{r.note}</div>}
                </div>
              </button>
            ))}
          </div>

          <button style={styles.fab} onClick={openNew} aria-label="予約を追加">
            <Plus size={24} color="#1c1714" />
          </button>
        </>
      )}

      {modal && (
        <ReservationModal
          mode={modal.mode}
          data={modal.data}
          onSave={saveModal}
          onDelete={deleteReservation}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

function CalendarGrid({ month, dayStats, onSelectDay }) {
  const cells = buildMonthGrid(month);
  const weekLabels = ["日", "月", "火", "水", "木", "金", "土"];
  const today = todayStr();

  return (
    <div style={styles.calendarWrap}>
      <div style={styles.calendarWeekRow}>
        {weekLabels.map((w, i) => (
          <div key={w} style={{ ...styles.calendarWeekLabel, color: i === 0 ? "#d97a7a" : i === 6 ? "#7a9ad9" : "#a3927d" }}>
            {w}
          </div>
        ))}
      </div>
      <div style={styles.calendarGrid}>
        {cells.map((d, i) => {
          if (!d) return <div key={i} style={styles.calendarCellEmpty} />;
          const stats = dayStats[d];
          const isToday = d === today;
          const dayNum = Number(d.slice(-2));
          return (
            <button
              key={d}
              style={{
                ...styles.calendarCell,
                ...(isToday ? styles.calendarCellToday : {}),
              }}
              onClick={() => onSelectDay(d)}
            >
              <span style={{ ...styles.calendarDayNum, ...(isToday ? { color: "#e0762f" } : {}) }}>
                {dayNum}
              </span>
              {stats && (
                <span style={styles.calendarBadge}>
                  {stats.count}件 ・ {stats.people}名
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ReservationModal({ mode, data, onSave, onDelete, onClose }) {
  const [form, setForm] = useState(data);
  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>{mode === "new" ? "予約を追加" : "予約を編集"}</h2>
          <button style={styles.iconBtn} onClick={onClose} aria-label="閉じる">
            <X size={18} />
          </button>
        </div>

        <div style={styles.modalBody}>
          <div style={styles.formRow}>
            <label style={styles.label}>お名前</label>
            <input
              style={styles.input}
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="山田 様"
              autoFocus
            />
          </div>

          <div style={styles.formGrid2}>
            <div style={styles.formRow}>
              <label style={styles.label}>
                <Clock size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                時間
              </label>
              <select style={styles.input} value={form.time} onChange={(e) => update("time", e.target.value)}>
                {timeOptions().map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div style={styles.formRow}>
              <label style={styles.label}>
                <Users size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                人数
              </label>
              <input
                type="number"
                min={1}
                style={styles.input}
                value={form.people}
                onChange={(e) => update("people", Number(e.target.value))}
              />
            </div>
          </div>

          <div style={styles.formRow}>
            <label style={styles.label}>
              <Phone size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
              連絡先
            </label>
            <input
              style={styles.input}
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder="090-xxxx-xxxx"
            />
          </div>

          <div style={styles.formRow}>
            <label style={styles.label}>備考(予算・テーブル希望など)</label>
            <textarea
              style={styles.textarea}
              value={form.note}
              onChange={(e) => update("note", e.target.value)}
              placeholder="予算5000円/個室希望 など"
              rows={2}
            />
          </div>
        </div>

        <div style={styles.modalFooter}>
          {mode === "edit" && (
            <button style={styles.deleteBtn} onClick={() => onDelete(form.id)}>
              <Trash2 size={14} style={{ marginRight: 5 }} />
              削除
            </button>
          )}
          <div style={{ flex: 1 }} />
          <button style={styles.cancelBtn} onClick={onClose}>キャンセル</button>
          <button style={styles.saveBtn} onClick={() => onSave(form)}>保存</button>
        </div>
      </div>
    </div>
  );
}

const globalCss = `
  * { box-sizing: border-box; }
  button { font-family: inherit; cursor: pointer; }
  input, select { font-family: inherit; }
  ::selection { background: #e0762f33; }
`;

const styles = {
  backBtn: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    background: "transparent",
    border: "none",
    color: "#c9b8a3",
    fontSize: 14,
    fontWeight: 600,
    padding: "6px 4px",
  },
  calendarWrap: {
    padding: "16px 16px 24px",
    maxWidth: 640,
  },
  calendarWeekRow: {
    display: "grid",
    gridTemplateColumns: "repeat(7, 1fr)",
    marginBottom: 6,
  },
  calendarWeekLabel: {
    textAlign: "center",
    fontSize: 12,
    fontWeight: 700,
    padding: "4px 0",
  },
  calendarGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(7, 1fr)",
    gap: 4,
  },
  calendarCellEmpty: { aspectRatio: "1 / 0.9" },
  calendarCell: {
    aspectRatio: "1 / 0.9",
    background: "#241d18",
    border: "1px solid #3a2f28",
    borderRadius: 10,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 4,
  },
  calendarCellToday: {
    border: "1.5px solid #e0762f",
  },
  calendarDayNum: {
    fontSize: 15,
    fontWeight: 700,
    color: "#f0e6da",
    fontFamily: "Georgia, serif",
  },
  calendarBadge: {
    fontSize: 9.5,
    color: "#e0762f",
    fontWeight: 700,
    whiteSpace: "nowrap",
  },

  page: {
    fontFamily: "'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic', sans-serif",
    background: "#1c1714",
    minHeight: "100vh",
    color: "#f0e6da",
    padding: "0 0 100px",
    position: "relative",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "18px 20px 14px",
    borderBottom: "1px solid #3a2f28",
    flexWrap: "wrap",
    gap: 12,
  },
  brandRow: { display: "flex", alignItems: "center", gap: 8 },
  brandText: { fontSize: 18, fontWeight: 700, letterSpacing: 0.5, color: "#f5ead9" },
  dateNav: { display: "flex", alignItems: "center", gap: 6 },
  navBtn: {
    background: "#2a221c",
    border: "1px solid #463b32",
    borderRadius: 8,
    color: "#e8dcc9",
    padding: "6px 8px",
    display: "flex",
  },
  dateLabel: { fontSize: 16, fontWeight: 700, minWidth: 116, textAlign: "center", color: "#f5ead9" },
  todayBtn: {
    background: "transparent",
    border: "1px solid #e0762f",
    color: "#e0762f",
    borderRadius: 8,
    padding: "6px 12px",
    fontSize: 13,
    fontWeight: 600,
    marginLeft: 6,
  },
  summaryBar: {
    display: "flex",
    alignItems: "center",
    gap: 16,
    padding: "14px 20px",
  },
  summaryItem: { display: "flex", alignItems: "baseline", gap: 7 },
  summaryNum: { fontSize: 26, fontWeight: 800, color: "#e0762f", fontFamily: "Georgia, serif" },
  summaryLabel: { fontSize: 13, color: "#c9b8a3" },
  summaryDivider: { width: 1, height: 24, background: "#3a2f28" },
  errorBanner: {
    margin: "0 20px 10px",
    background: "#5a2020",
    color: "#ffd9d9",
    padding: "8px 14px",
    borderRadius: 8,
    fontSize: 13,
  },
  listWrap: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
    padding: "4px 20px 20px",
    maxWidth: 640,
  },
  emptyState: {
    textAlign: "center",
    color: "#8c7c69",
    fontSize: 14,
    padding: "48px 0",
    border: "1px dashed #3a2f28",
    borderRadius: 12,
  },
  card: {
    display: "flex",
    alignItems: "center",
    gap: 16,
    background: "#241d18",
    border: "1px solid #3a2f28",
    borderLeft: "4px solid #e0762f",
    borderRadius: 12,
    padding: "14px 16px",
    textAlign: "left",
    width: "100%",
  },
  cardTime: {
    fontSize: 22,
    fontWeight: 800,
    color: "#f5ead9",
    fontFamily: "Georgia, serif",
    minWidth: 64,
    flexShrink: 0,
  },
  cardMain: { flex: 1, display: "flex", flexDirection: "column", gap: 4, minWidth: 0 },
  cardName: {
    fontSize: 16,
    fontWeight: 700,
    color: "#f5ead9",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  cardRow: { display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" },
  cardPeople: { display: "flex", alignItems: "center", fontSize: 14, color: "#e8dcc9" },
  cardPeopleNum: { fontSize: 17, fontWeight: 800, color: "#e0762f", marginRight: 1 },
  cardPhone: { display: "flex", alignItems: "center", fontSize: 13.5, color: "#c9b8a3" },
  cardNote: {
    fontSize: 12.5,
    color: "#c9a06b",
    marginTop: 2,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },

  fab: {
    position: "fixed",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: "50%",
    background: "#e0762f",
    border: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 8px 20px rgba(224,118,47,0.4)",
  },

  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(15, 11, 8, 0.7)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    zIndex: 50,
  },
  modal: {
    background: "#241d18",
    border: "1px solid #463b32",
    borderRadius: 14,
    width: "100%",
    maxWidth: 420,
    maxHeight: "90vh",
    overflowY: "auto",
    boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "16px 18px 12px",
    borderBottom: "1px solid #3a2f28",
  },
  modalTitle: { fontSize: 16, fontWeight: 700, color: "#f5ead9", margin: 0 },
  iconBtn: { background: "transparent", border: "none", color: "#c9b8a3", padding: 4, display: "flex" },
  modalBody: { padding: "16px 18px", display: "flex", flexDirection: "column", gap: 14 },
  formRow: { display: "flex", flexDirection: "column", gap: 5 },
  formGrid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  label: { fontSize: 12.5, color: "#c9b8a3", fontWeight: 600 },
  input: {
    background: "#1c1714",
    border: "1px solid #463b32",
    borderRadius: 8,
    color: "#f5ead9",
    padding: "9px 10px",
    fontSize: 14,
    outline: "none",
  },
  textarea: {
    background: "#1c1714",
    border: "1px solid #463b32",
    borderRadius: 8,
    color: "#f5ead9",
    padding: "9px 10px",
    fontSize: 14,
    outline: "none",
    resize: "vertical",
    fontFamily: "inherit",
  },
  modalFooter: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "14px 18px",
    borderTop: "1px solid #3a2f28",
  },
  deleteBtn: {
    display: "flex",
    alignItems: "center",
    background: "transparent",
    border: "1px solid #5a2020",
    color: "#e08a8a",
    borderRadius: 8,
    padding: "8px 12px",
    fontSize: 13,
  },
  cancelBtn: {
    background: "transparent",
    border: "1px solid #463b32",
    color: "#c9b8a3",
    borderRadius: 8,
    padding: "8px 16px",
    fontSize: 13.5,
  },
  saveBtn: {
    background: "#e0762f",
    border: "none",
    color: "#1c1714",
    borderRadius: 8,
    padding: "8px 18px",
    fontSize: 13.5,
    fontWeight: 700,
  },
};
