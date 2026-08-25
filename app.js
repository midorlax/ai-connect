const CSV_PATH = "employees.csv";
const EXPECTED_HEADERS = [
  "employee_id",
  "name",
  "department",
  "position",
  "experience",
  "skills",
  "years_of_experience",
  "self_introduction",
];

const queryInput = document.getElementById("query");
const searchButton = document.getElementById("search-button");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");

let employees = [];
let csvReady = false;

function setStatus(message, isError) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", Boolean(isError));
}

function parseCsv(text) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error("CSVにデータがありません。");
  }

  const headers = lines[0].split(",").map((header) => header.trim());
  const missing = EXPECTED_HEADERS.filter((header) => !headers.includes(header));
  if (missing.length > 0) {
    throw new Error("CSVの項目が不足しています。");
  }

  return lines.slice(1).map((line) => {
    const values = line.split(",").map((value) => value.trim());
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });
    return row;
  });
}

async function loadEmployees() {
  try {
    const response = await fetch(CSV_PATH);
    if (!response.ok) {
      throw new Error("not ok");
    }
    const text = await response.text();
    employees = parseCsv(text);
    csvReady = true;
    setStatus("");
  } catch (error) {
    csvReady = false;
    employees = [];
    setStatus(
      "employees.csv を読み込めませんでした。ローカルサーバーで開いているか確認してください。",
      true
    );
  }
}

function renderResults(matches) {
  resultsEl.innerHTML = "";

  matches.forEach((person) => {
    const article = document.createElement("article");
    article.className = "result";
    article.innerHTML = `
      <h2>${escapeHtml(person.name)}</h2>
      <p class="meta">
        ${escapeHtml(person.department)}<br />
        ${escapeHtml(person.position)}
      </p>
      <dl>
        <div class="field">
          <dt>経験</dt>
          <dd>${escapeHtml(person.experience)}</dd>
        </div>
        <div class="field">
          <dt>スキル</dt>
          <dd>${escapeHtml(person.skills)}</dd>
        </div>
        <div class="field">
          <dt>経験年数</dt>
          <dd>${escapeHtml(person.years_of_experience)}年</dd>
        </div>
        <div class="field">
          <dt>マッチ度</dt>
          <dd class="match">${escapeHtml(String(person.matchScore))}%</dd>
        </div>
      </dl>
      <p class="reason">
        <strong>なぜこの人がおすすめなのか</strong><br />
        ${escapeHtml(person.reason)}
      </p>
    `;
    resultsEl.appendChild(article);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function handleSearch() {
  resultsEl.innerHTML = "";

  if (!csvReady) {
    setStatus(
      "employees.csv を読み込めませんでした。ローカルサーバーで開いているか確認してください。",
      true
    );
    return;
  }

  const query = queryInput.value.trim();
  if (!query) {
    setStatus("検索欄が空です。業務で困っていることを入力してください。", true);
    return;
  }

  const matches = searchExperts(query, employees);
  if (matches.length === 0) {
    setStatus(
      "条件に合う経験者が見つかりませんでした。別のキーワードで検索してみてください。",
      false
    );
    return;
  }

  setStatus(`${matches.length}人の経験者を見つけました。`);
  renderResults(matches);
}

searchButton.addEventListener("click", handleSearch);
queryInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    handleSearch();
  }
});

loadEmployees();
