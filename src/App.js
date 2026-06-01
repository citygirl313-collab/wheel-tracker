import { useState, useMemo } from "react";

const formatCurrency = (n) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n);

const formatDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" });

const STATUS_STYLES = {
  Open:     { bg: "#f5ede0", text: "#8b5e3c", border: "#d4a96a" },
  Closed:   { bg: "#e8f0e4", text: "#4a6741", border: "#8aab7e" },
  Assigned: { bg: "#fdf0dc", text: "#a0692a", border: "#e0a84e" },
  Expired:  { bg: "#ede8e0", text: "#6b5c4e", border: "#b8a898" },
};

const LEG_STYLES = {
  CSP: { color: "#8b5e3c", bg: "#f5ede0", border: "#c4956a" },
  CC:  { color: "#4a6741", bg: "#e8f0e4", border: "#8aab7e" },
};

const defaultForm = {
  ticker: "ASTS", customTicker: "", legType: "CSP",
  strike: "", expiry: "", premium: "", contracts: "1",
  openDate: new Date().toISOString().slice(0, 10),
  closeDate: "", closePremium: "", status: "Open", notes: "",
};

export default function WheelTracker() {
  const [trades, setTrades] = useState([
    { id: 1, ticker: "ASTS", legType: "CSP", strike: 18, expiry: "2026-06-20", premium: 0.85, contracts: 2, openDate: "2026-05-15", closeDate: "", closePremium: "", status: "Open", notes: "Strong IV rank" },
    { id: 2, ticker: "RKLB", legType: "CSP", strike: 22, expiry: "2026-05-30", premium: 1.1, contracts: 1, openDate: "2026-05-10", closeDate: "2026-05-22", closePremium: 0.2, status: "Closed", notes: "Closed at 80% profit" },
    { id: 3, ticker: "IREN", legType: "CC",  strike: 14, expiry: "2026-06-06", premium: 0.45, contracts: 3, openDate: "2026-05-20", closeDate: "", closePremium: "", status: "Open", notes: "" },
  ]);
  const [form, setForm] = useState(defaultForm);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [sortBy, setSortBy] = useState("openDate");
  const [expandedId, setExpandedId] = useState(null);

  const calcPnl = (t) => {
    const open = t.premium * t.contracts * 100;
    if (t.status === "Open") return { realized: 0, unrealized: open, total: open };
    if (t.status === "Expired") return { realized: open, unrealized: 0, total: open };
    if (t.status === "Closed" && t.closePremium !== "")
      return { realized: (t.premium - parseFloat(t.closePremium)) * t.contracts * 100, unrealized: 0, total: (t.premium - parseFloat(t.closePremium)) * t.contracts * 100 };
    if (t.status === "Assigned") return { realized: open, unrealized: 0, total: open };
    return { realized: 0, unrealized: 0, total: 0 };
  };

  const stats = useMemo(() => {
    let realized = 0, open = 0, wins = 0, losses = 0;
    trades.forEach((t) => {
      const p = calcPnl(t);
      realized += p.realized;
      if (t.status === "Open") open += p.unrealized;
      if (t.status !== "Open") { if (p.realized > 0) wins++; else if (p.realized < 0) losses++; }
    });
    return { realized, open, wins, losses, winRate: wins + losses > 0 ? Math.round((wins / (wins + losses)) * 100) : 0 };
  }, [trades]);

  const filtered = useMemo(() => {
    let list = filter === "All" ? trades : trades.filter((t) => t.status === filter);
    return [...list].sort((a, b) => {
      if (sortBy === "openDate") return new Date(b.openDate) - new Date(a.openDate);
      if (sortBy === "ticker") return a.ticker.localeCompare(b.ticker);
      if (sortBy === "pnl") return calcPnl(b).total - calcPnl(a).total;
      return 0;
    });
  }, [trades, filter, sortBy]);

  const handleSubmit = () => {
    const ticker = form.ticker === "CUSTOM" ? form.customTicker.toUpperCase() : form.ticker;
    const entry = { id: editId ?? Date.now(), ticker, legType: form.legType, strike: parseFloat(form.strike), expiry: form.expiry, premium: parseFloat(form.premium), contracts: parseInt(form.contracts), openDate: form.openDate, closeDate: form.closeDate, closePremium: form.closePremium, status: form.status, notes: form.notes };
    if (editId) { setTrades((p) => p.map((t) => (t.id === editId ? entry : t))); setEditId(null); }
    else setTrades((p) => [entry, ...p]);
    setForm(defaultForm); setShowForm(false);
  };

  const startEdit = (t) => {
    setForm({ ticker: ["ASTS","RKLB","IREN","FLY","NBIS"].includes(t.ticker) ? t.ticker : "CUSTOM", customTicker: ["ASTS","RKLB","IREN","FLY","NBIS"].includes(t.ticker) ? "" : t.ticker, legType: t.legType, strike: t.strike, expiry: t.expiry, premium: t.premium, contracts: t.contracts, openDate: t.openDate, closeDate: t.closeDate || "", closePremium: t.closePremium || "", status: t.status, notes: t.notes || "" });
    setEditId(t.id); setShowForm(true);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f7f0e6", color: "#3d2b1f", fontFamily: "'Lora', Georgia, serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=Playfair+Display:wght@700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }

        body { background: #f7f0e6; }

        /* Subtle linen texture via repeating gradient */
        .linen { background-image: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(180,140,100,0.03) 2px, rgba(180,140,100,0.03) 4px), repeating-linear-gradient(90deg, transparent, transparent 4px, rgba(180,140,100,0.02) 4px, rgba(180,140,100,0.02) 8px); }

        .btn { cursor: pointer; border: none; font-family: 'Lora', serif; font-size: 12px; letter-spacing: 0.06em; transition: all 0.2s; }
        .btn:hover { opacity: 0.8; transform: translateY(-1px); }

        input, select, textarea { background: #fdf8f2; border: 1px solid #d4b896; color: #3d2b1f; font-family: 'Lora', serif; font-size: 13px; padding: 9px 13px; border-radius: 6px; outline: none; width: 100%; transition: border 0.2s; }
        input:focus, select:focus, textarea:focus { border-color: #8b5e3c; box-shadow: 0 0 0 3px rgba(139,94,60,0.1); }
        select option { background: #fdf8f2; }

        .trade-row { transition: background 0.15s; cursor: pointer; }
        .trade-row:hover { background: #f0e6d8 !important; }

        .pill { display: inline-block; padding: 2px 10px; border-radius: 20px; font-size: 11px; font-weight: 500; letter-spacing: 0.05em; border: 1px solid; font-family: 'Lora', serif; }

        .stat-card { background: linear-gradient(135deg, #fdf6ec 0%, #f5ede0 100%); border: 1px solid #d4b896; border-radius: 14px; padding: 20px 22px; position: relative; overflow: hidden; }
        .stat-card::before { content: ''; position: absolute; top: 0; right: 0; width: 80px; height: 80px; background: radial-gradient(circle at top right, rgba(180,130,80,0.08), transparent 70%); }

        .wood-header { background: linear-gradient(135deg, #5c3d2e 0%, #7a5040 40%, #6b4535 100%); }
        
        .divider { height: 1px; background: linear-gradient(90deg, transparent, #d4b896, #c4956a, #d4b896, transparent); margin: 0; }

        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #f0e6d8; }
        ::-webkit-scrollbar-thumb { background: #c4956a; border-radius: 3px; }
      `}</style>

      {/* Header — dark walnut wood */}
      <div className="wood-header" style={{ padding: "28px 36px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 4px 24px rgba(60,30,10,0.18)" }}>
        <div>
          <div style={{ fontFamily: "'Playfair Display', serif", fontSize: "28px", fontWeight: 800, color: "#fdf6ec", letterSpacing: "-0.01em", display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "24px" }}>🌾</span> Wheel Ledger
          </div>
          <div style={{ fontSize: "11px", color: "#d4b896", marginTop: "4px", letterSpacing: "0.12em", fontStyle: "italic" }}>Options income tracker · CSP & Covered Calls</div>
        </div>
        <button className="btn" onClick={() => { setShowForm(!showForm); setEditId(null); setForm(defaultForm); }}
          style={{ background: showForm ? "rgba(255,255,255,0.1)" : "#d4a96a", color: showForm ? "#fdf6ec" : "#3d2b1f", padding: "11px 22px", borderRadius: "8px", fontWeight: 600, border: showForm ? "1px solid rgba(255,255,255,0.2)" : "none", fontSize: "13px" }}>
          {showForm ? "✕ Cancel" : "+ New Trade"}
        </button>
      </div>

      <div className="divider" />

      <div style={{ padding: "28px 36px", maxWidth: "1200px", margin: "0 auto" }}>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "32px" }}>
          {[
            { label: "Realized P&L", value: formatCurrency(stats.realized), color: stats.realized >= 0 ? "#4a6741" : "#9b3a2a", icon: "💰" },
            { label: "Open Credit", value: formatCurrency(stats.open), color: "#8b5e3c", icon: "📋" },
            { label: "Win Rate", value: `${stats.winRate}%`, color: "#6b4535", icon: "🎯" },
            { label: "Total Trades", value: trades.length, color: "#5c3d2e", icon: "📜" },
          ].map((s) => (
            <div key={s.label} className="stat-card linen">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: "11px", color: "#a08060", letterSpacing: "0.1em", marginBottom: "8px", textTransform: "uppercase" }}>{s.label}</div>
                  <div style={{ fontSize: "26px", fontWeight: 700, color: s.color, fontFamily: "'Playfair Display', serif" }}>{s.value}</div>
                </div>
                <span style={{ fontSize: "22px", opacity: 0.5 }}>{s.icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Form */}
        {showForm && (
          <div className="linen" style={{ background: "#fdf6ec", border: "1px solid #d4b896", borderRadius: "14px", padding: "26px", marginBottom: "28px", boxShadow: "0 2px 16px rgba(120,80,40,0.08)" }}>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: "16px", fontWeight: 700, marginBottom: "20px", color: "#5c3d2e", borderBottom: "1px solid #e8d8c4", paddingBottom: "12px" }}>
              {editId ? "Edit Trade" : "Log New Trade"}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "14px" }}>
              {[
                { label: "Ticker", content: (
                  <select value={form.ticker} onChange={(e) => setForm({ ...form, ticker: e.target.value })}>
                    {["ASTS","RKLB","IREN","FLY","NBIS","CUSTOM"].map((t) => <option key={t}>{t}</option>)}
                  </select>
                )},
                ...(form.ticker === "CUSTOM" ? [{ label: "Custom Ticker", content: <input placeholder="e.g. NVDA" value={form.customTicker} onChange={(e) => setForm({ ...form, customTicker: e.target.value })} /> }] : []),
                { label: "Leg Type", content: (
                  <select value={form.legType} onChange={(e) => setForm({ ...form, legType: e.target.value })}>
                    <option value="CSP">CSP – Cash-Secured Put</option>
                    <option value="CC">CC – Covered Call</option>
                  </select>
                )},
                { label: "Strike ($)", content: <input type="number" placeholder="18.00" value={form.strike} onChange={(e) => setForm({ ...form, strike: e.target.value })} /> },
                { label: "Expiry Date", content: <input type="date" value={form.expiry} onChange={(e) => setForm({ ...form, expiry: e.target.value })} /> },
                { label: "Premium Collected ($)", content: <input type="number" step="0.01" placeholder="0.85" value={form.premium} onChange={(e) => setForm({ ...form, premium: e.target.value })} /> },
                { label: "Contracts", content: <input type="number" min="1" value={form.contracts} onChange={(e) => setForm({ ...form, contracts: e.target.value })} /> },
                { label: "Open Date", content: <input type="date" value={form.openDate} onChange={(e) => setForm({ ...form, openDate: e.target.value })} /> },
                { label: "Status", content: (
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {["Open","Closed","Expired","Assigned"].map((s) => <option key={s}>{s}</option>)}
                  </select>
                )},
                ...(form.status === "Closed" ? [
                  { label: "Close Date", content: <input type="date" value={form.closeDate} onChange={(e) => setForm({ ...form, closeDate: e.target.value })} /> },
                  { label: "Close Premium ($)", content: <input type="number" step="0.01" placeholder="0.15" value={form.closePremium} onChange={(e) => setForm({ ...form, closePremium: e.target.value })} /> },
                ] : []),
              ].map((field) => (
                <div key={field.label}>
                  <div style={{ fontSize: "11px", color: "#a08060", marginBottom: "5px", letterSpacing: "0.08em", textTransform: "uppercase" }}>{field.label}</div>
                  {field.content}
                </div>
              ))}
              <div style={{ gridColumn: "1 / -1" }}>
                <div style={{ fontSize: "11px", color: "#a08060", marginBottom: "5px", letterSpacing: "0.08em", textTransform: "uppercase" }}>Notes</div>
                <textarea rows={2} placeholder="e.g. High IV rank, earnings play, wheel entry…" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ resize: "vertical" }} />
              </div>
            </div>

            {form.premium && form.contracts && (
              <div style={{ marginTop: "14px", padding: "12px 16px", background: "#f5ede0", borderRadius: "8px", fontSize: "13px", color: "#7a5040", border: "1px solid #e0c8a8" }}>
                🌱 Max credit: <strong>{formatCurrency(parseFloat(form.premium) * parseInt(form.contracts) * 100)}</strong>
                {form.status === "Closed" && form.closePremium && (
                  <> · Realized P&L: <strong style={{ color: (parseFloat(form.premium) - parseFloat(form.closePremium)) >= 0 ? "#4a6741" : "#9b3a2a" }}>
                    {formatCurrency((parseFloat(form.premium) - parseFloat(form.closePremium)) * parseInt(form.contracts) * 100)}
                  </strong></>
                )}
              </div>
            )}

            <div style={{ marginTop: "18px", display: "flex", gap: "10px" }}>
              <button className="btn" onClick={handleSubmit} style={{ background: "#7a5040", color: "#fdf6ec", padding: "11px 26px", borderRadius: "8px", fontWeight: 600, fontSize: "13px" }}>
                {editId ? "Save Changes" : "Log Trade"}
              </button>
              <button className="btn" onClick={() => { setShowForm(false); setEditId(null); setForm(defaultForm); }} style={{ background: "#e8d8c4", color: "#7a5040", padding: "11px 20px", borderRadius: "8px" }}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Filters */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
          <div style={{ display: "flex", gap: "8px" }}>
            {["All","Open","Closed","Expired","Assigned"].map((f) => (
              <button key={f} className="btn" onClick={() => setFilter(f)}
                style={{ padding: "7px 16px", borderRadius: "20px", background: filter === f ? "#7a5040" : "#f0e6d8", color: filter === f ? "#fdf6ec" : "#8b6a50", border: `1px solid ${filter === f ? "#7a5040" : "#d4b896"}`, fontWeight: filter === f ? 600 : 400 }}>
                {f}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#a08060" }}>
            <span style={{ fontStyle: "italic" }}>Sort by:</span>
            {[["openDate","Date"],["ticker","Ticker"],["pnl","P&L"]].map(([val, label]) => (
              <button key={val} className="btn" onClick={() => setSortBy(val)}
                style={{ padding: "5px 12px", borderRadius: "6px", background: sortBy === val ? "#e8d8c4" : "transparent", color: sortBy === val ? "#5c3d2e" : "#a08060", border: `1px solid ${sortBy === val ? "#d4b896" : "transparent"}` }}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Trades table */}
        <div style={{ background: "#fdf6ec", border: "1px solid #d4b896", borderRadius: "14px", overflow: "hidden", boxShadow: "0 2px 20px rgba(120,80,40,0.07)" }}>
          {/* Column headers */}
          <div style={{ display: "grid", gridTemplateColumns: "90px 58px 78px 82px 100px 100px 115px 72px 72px", padding: "12px 18px", borderBottom: "1px solid #e8d8c4", fontSize: "10px", color: "#a08060", letterSpacing: "0.12em", gap: "8px", textTransform: "uppercase", background: "#f5ede0" }}>
            <span>Ticker</span><span>Leg</span><span>Strike</span><span>Expiry</span><span>Premium</span><span>Status</span><span>P&L</span><span></span><span></span>
          </div>

          {filtered.length === 0 && (
            <div style={{ padding: "48px", textAlign: "center", color: "#c4a882", fontSize: "14px", fontStyle: "italic" }}>
              No trades yet — begin your wheel journey above 🌾
            </div>
          )}

          {filtered.map((t, idx) => {
            const pnl = calcPnl(t);
            const sc = STATUS_STYLES[t.status];
            const lc = LEG_STYLES[t.legType];
            const isExpanded = expandedId === t.id;
            const pnlColor = t.status === "Open" ? "#8b5e3c" : pnl.realized >= 0 ? "#4a6741" : "#9b3a2a";
            const pnlDisplay = t.status === "Open" ? `~${formatCurrency(pnl.unrealized)}` : formatCurrency(pnl.realized);

            return (
              <div key={t.id}>
                <div className="trade-row" onClick={() => setExpandedId(isExpanded ? null : t.id)}
                  style={{ display: "grid", gridTemplateColumns: "90px 58px 78px 82px 100px 100px 115px 72px 72px", padding: "15px 18px", borderBottom: idx < filtered.length - 1 || isExpanded ? "1px solid #f0e6d8" : "none", gap: "8px", alignItems: "center", background: isExpanded ? "#f5ede0" : idx % 2 === 0 ? "#fdf6ec" : "#faf3ea" }}>
                  <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: "15px", color: "#3d2b1f" }}>{t.ticker}</span>
                  <span>
                    <span className="pill" style={{ background: lc.bg, color: lc.color, borderColor: lc.border, fontSize: "10px" }}>{t.legType}</span>
                  </span>
                  <span style={{ fontSize: "13px", color: "#5c3d2e" }}>${t.strike}</span>
                  <span style={{ fontSize: "11px", color: "#a08060" }}>{formatDate(t.expiry)}</span>
                  <span style={{ fontSize: "12px", color: "#6b4535" }}>${t.premium} × {t.contracts}</span>
                  <span>
                    <span className="pill" style={{ background: sc.bg, color: sc.text, borderColor: sc.border }}>{t.status}</span>
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: pnlColor, fontFamily: "'Playfair Display', serif" }}>{pnlDisplay}</span>
                  <button className="btn" onClick={(e) => { e.stopPropagation(); startEdit(t); }}
                    style={{ background: "#f0e6d8", color: "#7a5040", border: "1px solid #d4b896", padding: "5px 10px", borderRadius: "6px", fontSize: "11px" }}>Edit</button>
                  <button className="btn" onClick={(e) => { e.stopPropagation(); if (window.confirm("Remove this trade?")) setTrades((p) => p.filter((x) => x.id !== t.id)); }}
                    style={{ background: "#fdf0ea", color: "#9b3a2a", border: "1px solid #e0b8a8", padding: "5px 10px", borderRadius: "6px", fontSize: "11px" }}>Del</button>
                </div>

                {isExpanded && (
                  <div style={{ background: "#f5ede0", padding: "18px 24px 20px", borderBottom: "1px solid #e8d8c4" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "16px", fontSize: "12px" }}>
                      {[
                        { label: "Open Date", value: formatDate(t.openDate) },
                        { label: "Close Date", value: t.closeDate ? formatDate(t.closeDate) : "—" },
                        { label: "Max Credit", value: formatCurrency(t.premium * t.contracts * 100) },
                        { label: "Close Premium", value: t.closePremium ? `$${t.closePremium}` : "—" },
                        { label: "Profit %", value: t.closePremium ? `${Math.round(((t.premium - parseFloat(t.closePremium)) / t.premium) * 100)}%` : "—" },
                      ].map((d) => (
                        <div key={d.label}>
                          <div style={{ fontSize: "10px", color: "#a08060", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.1em" }}>{d.label}</div>
                          <div style={{ color: "#5c3d2e", fontWeight: 500 }}>{d.value}</div>
                        </div>
                      ))}
                      {t.notes && (
                        <div style={{ gridColumn: "1 / -1", borderTop: "1px solid #e8d8c4", paddingTop: "12px", marginTop: "4px" }}>
                          <div style={{ fontSize: "10px", color: "#a08060", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.1em" }}>Notes</div>
                          <div style={{ color: "#7a5040", fontStyle: "italic" }}>{t.notes}</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{ marginTop: "20px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: "#b09070", fontStyle: "italic" }}>
          <span>Click any row to expand details</span>
          <div style={{ display: "flex", gap: "20px" }}>
            <span>Wins: <span style={{ color: "#4a6741", fontStyle: "normal", fontWeight: 600 }}>{stats.wins}</span></span>
            <span>Losses: <span style={{ color: "#9b3a2a", fontStyle: "normal", fontWeight: 600 }}>{stats.losses}</span></span>
            <span>Open: <span style={{ color: "#8b5e3c", fontStyle: "normal", fontWeight: 600 }}>{trades.filter(t => t.status === "Open").length}</span></span>
          </div>
        </div>
      </div>
    </div>
  );
}
