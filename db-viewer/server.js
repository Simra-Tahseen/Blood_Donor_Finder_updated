const http = require("http");
const mysql = require("mysql2/promise");

const port = Number(process.env.DB_VIEWER_PORT || 8081);
const database = process.env.MYSQL_DATABASE || "blood_donor_db";
const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || "localhost",
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || "bdf_user",
  password: process.env.MYSQL_PASSWORD || "bdf_password",
  database,
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 5
});

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function tableHtml(rows) {
  if (!rows.length) {
    return '<div class="empty">This table has no rows.</div>';
  }

  const columns = Object.keys(rows[0]);
  const header = columns.map(column => `<th>${escapeHtml(column)}</th>`).join("");
  const body = rows.map(row => {
    const cells = columns.map(column => {
      const value = row[column];
      return `<td>${value === null ? "NULL" : escapeHtml(value)}</td>`;
    }).join("");
    return `<tr>${cells}</tr>`;
  }).join("");

  return `<table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`;
}

function pageHtml(tableNames, tableCounts, selectedTable, rows) {
  const tabs = tableNames.map(name => {
    const active = name === selectedTable ? " active" : "";
    return `<a class="tab${active}" href="/?table=${encodeURIComponent(name)}">${escapeHtml(name)} <span class="badge">${tableCounts[name] || 0}</span></a>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>MySQL Database Viewer - blood_donor_db</title>
  <style>
    body { font-family: Segoe UI, Arial, sans-serif; margin: 0; background: #0f172a; color: #e2e8f0; }
    header { background: #1e293b; padding: 14px 24px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #334155; }
    header h1 { margin: 0; font-size: 18px; color: #f8fafc; }
    .sub { font-size: 13px; color: #94a3b8; }
    .layout { display: flex; min-height: calc(100vh - 57px); }
    aside { width: 250px; background: #111827; padding: 14px; border-right: 1px solid #334155; display: flex; flex-direction: column; gap: 6px; }
    .tab { display: flex; justify-content: space-between; align-items: center; padding: 9px 12px; border-radius: 6px; color: #cbd5e1; text-decoration: none; font-size: 14px; }
    .tab:hover { background: #1e293b; }
    .tab.active { background: #dc2626; color: #fff; font-weight: 600; }
    .badge { background: rgba(255,255,255,0.14); padding: 2px 8px; border-radius: 999px; font-size: 12px; }
    main { flex: 1; padding: 20px; overflow: auto; }
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
    .btn { background: #2563eb; color: #fff; border: none; padding: 8px 14px; border-radius: 6px; text-decoration: none; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; background: #1e293b; border-radius: 8px; overflow: hidden; font-size: 13px; }
    th, td { padding: 9px 12px; border-bottom: 1px solid #334155; text-align: left; white-space: nowrap; }
    th { background: #0f172a; color: #94a3b8; font-weight: 600; }
    tr:hover td { background: #273549; }
    .empty { text-align: center; color: #94a3b8; padding: 24px; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>MySQL Database Viewer — blood_donor_db</h1>
      <div class="sub">App running on <a href="http://localhost:8080" target="_blank" style="color:#60a5fa">http://localhost:8080</a></div>
    </div>
    <a class="btn" href="/?table=${encodeURIComponent(selectedTable)}">Refresh</a>
  </header>
  <div class="layout">
    <aside>${tabs}</aside>
    <main>
      <div class="bar">
        <h2 style="margin:0;font-size:16px">Table: ${escapeHtml(selectedTable)} (${rows.length} rows)</h2>
      </div>
      ${tableHtml(rows)}
    </main>
  </div>
</body>
</html>`;
}

async function loadViewer(selectedTable) {
  const [tableRows] = await pool.query(
    "SELECT TABLE_NAME AS name FROM information_schema.tables WHERE table_schema = ? ORDER BY TABLE_NAME",
    [database]
  );
  const tableNames = tableRows.map(row => row.name);
  const tableCounts = {};

  await Promise.all(tableNames.map(async name => {
    const [countRows] = await pool.query("SELECT COUNT(*) AS count FROM ??", [name]);
    tableCounts[name] = countRows[0].count;
  }));

  const table = tableNames.includes(selectedTable) ? selectedTable : "donors";
  const [rows] = await pool.query("SELECT * FROM ?? LIMIT 1000", [table]);
  return pageHtml(tableNames, tableCounts, table, rows);
}

const server = http.createServer(async (request, response) => {
  try {
    const requestUrl = new URL(request.url, "http://localhost");
    const selectedTable = requestUrl.searchParams.get("table") || "donors";
    const html = await loadViewer(selectedTable);
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    response.end(html);
  } catch (error) {
    console.error(error);
    response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    response.end(`Database viewer error: ${error.message}`);
  }
});

server.listen(port, "127.0.0.1", async () => {
  try {
    await pool.query("SELECT 1");
    console.log(`Database viewer available at http://localhost:${port}`);
  } catch (error) {
    console.error(`Viewer started, but MySQL connection failed: ${error.message}`);
  }
});
