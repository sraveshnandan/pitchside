// ---- API adapter: change only this block to use another provider ----
const API_URL = k => `https://api.cricapi.com/v1/currentMatches?apikey=${encodeURIComponent(k)}&offset=0`;
const DEMO = [
  {
    id: "1", name: "India vs Australia, 2nd T20I", matchType: "t20", status: "India need 34 runs in 22 balls", venue: "Wankhede Stadium, Mumbai", matchStarted: true, matchEnded: false,
    teamInfo: [{ name: "India", shortname: "IND" }, { name: "Australia", shortname: "AUS" }], score: [{ r: 171, w: 6, o: 18.2, inning: "Australia Inning 1" }, { r: 138, w: 4, o: 15.2, inning: "India Inning 1" }]
  },
  {
    id: "2", name: "Mumbai Indians vs Chennai Super Kings, Match 14", matchType: "t20", status: "Chennai Super Kings won by 5 wickets", venue: "MA Chidambaram Stadium, Chennai", matchStarted: true, matchEnded: true,
    teamInfo: [{ name: "Mumbai Indians", shortname: "MI" }, { name: "Chennai Super Kings", shortname: "CSK" }], score: [{ r: 176, w: 7, o: 20, inning: "Mumbai Indians Inning 1" }, { r: 177, w: 5, o: 19.1, inning: "Chennai Super Kings Inning 1" }]
  },
  {
    id: "3", name: "England vs South Africa, 1st ODI", matchType: "odi", status: "Starts tomorrow, 2:30 PM", venue: "Lord's, London", matchStarted: false, matchEnded: false,
    teamInfo: [{ name: "England", shortname: "ENG" }, { name: "South Africa", shortname: "SA" }], score: []
  }
];
let key = "", tab = "live", matches = [], timer = null;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ini = x => (x.shortname || String(x.name || "?").split(" ").map(w => w[0]).join("")).slice(0, 3).toUpperCase();
const col = n => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h},50%,38%)` };
const kind = m => m.matchEnded ? "results" : m.matchStarted ? "live" : "upcoming";

async function load() {
  $("#err").hidden = true;
  if (!key) { matches = DEMO; $("#status").textContent = "Demo data · add an API key for live scores"; render(); return }
  try {
    const r = await fetch(API_URL(key)); const j = await r.json();
    if (j.status && j.status !== "success") throw new Error(j.reason || "API error");
    matches = j.data || []; $("#status").textContent = "Updated " + new Date().toLocaleTimeString() + " · auto-refresh every 5 min";
  } catch (e) {
    matches = DEMO; $("#status").textContent = "Showing demo data";
    $("#err").hidden = false; $("#err").textContent = "Could not reach the API (" + e.message + "). Hosted preview pages block outside requests, so run this file on your own computer or server for live data.";
  }
  render();
}
function scoreFor(m, t) {
  const s = (m.score || []).find(x => (x.inning || "").startsWith(t.name));
  return s ? `${s.r}/${s.w} <small>(${s.o})</small>` : "";
}
function render() {
  const items = matches.filter(m => kind(m) === tab);
  $("#list").innerHTML = items.length ? items.map(m => {
    const t = m.teamInfo && m.teamInfo.length ? m.teamInfo : (m.teams || []).map(n => ({ name: n }));
    return `<button class="card" data-id="${esc(m.id)}"><div class="meta"><span>${kind(m) === "live" ? '<span class="badge"><span class="dot"></span>LIVE</span> ' : ''}${esc((m.matchType || "").toUpperCase())}</span><span>${esc((m.venue || "").split(",")[0])}</span></div>` +
      t.slice(0, 2).map(x => `<div class="row"><span class="team"><span class="av" style="background:${col(x.name)}">${esc(ini(x))}</span>${esc(x.name)}</span><span class="score">${scoreFor(m, x)}</span></div>`).join("") +
      `<div class="res">${esc(m.status)}</div></button>`
  }).join("") : `<div class="empty">No ${tab} matches right now.</div>`;
  $("#list").hidden = false; $("#detail").hidden = true;
}
function show(id) {
  const m = matches.find(x => String(x.id) === id); if (!m) return;
  $("#detail").innerHTML = `<button class="btn" id="back">← Back</button><div class="panel" style="margin-top:10px"><h2 style="font:700 24px 'Barlow Condensed',sans-serif;margin:0">${esc(m.name)}</h2>
  <div class="res">${esc(m.status)}</div><table>` +
    (m.score || []).map(s => `<tr><td>${esc(s.inning)}</td><td>${s.r}/${s.w} (${s.o} ov)</td></tr>`).join("") +
    `<tr><td>Venue</td><td>${esc(m.venue)}</td></tr><tr><td>Format</td><td>${esc((m.matchType || "").toUpperCase())}</td></tr></table></div>`;
  $("#list").hidden = true; $("#detail").hidden = false; $("#back").onclick = render; loadCard(id);
}
async function loadCard(id) {
  if (!key) return;
  const box = document.createElement("div"); box.className = "panel"; box.textContent = "Loading scorecard…"; $("#detail").appendChild(box);
  try {
    const r = await fetch(`https://api.cricapi.com/v1/match_scorecard?apikey=${encodeURIComponent(key)}&id=${encodeURIComponent(id)}`);
    const j = await r.json();
    if (j.status !== "success") throw new Error(j.reason || "not available");
    const cards = (j.data && j.data.scorecard) || [];
    if (!cards.length) { box.textContent = "Scorecard not available yet."; return }
    box.innerHTML = cards.map(c => `<strong>${esc(c.inning)}</strong><table class="sc"><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr>` + (c.batting || []).map(b => `<tr><td>${esc(b.batsman && b.batsman.name)}<div class="dm">${esc(b["dismissal-text"] || "")}</div></td><td>${b.r}</td><td>${b.b}</td><td>${b["4s"]}</td><td>${b["6s"]}</td><td>${b.sr}</td></tr>`).join("") + `</table><table class="sc"><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Eco</th></tr>` + (c.bowling || []).map(b => `<tr><td>${esc(b.bowler && b.bowler.name)}</td><td>${b.o}</td><td>${b.m}</td><td>${b.r}</td><td>${b.w}</td><td>${b.eco}</td></tr>`).join("") + `</table>`).join("<hr>");
  } catch (e) { box.textContent = "Scorecard error: " + e.message }
}
document.querySelectorAll(".tab").forEach(b => b.onclick = () => { tab = b.dataset.t; document.querySelectorAll(".tab").forEach(x => x.setAttribute("aria-selected", x === b)); render() });
$("#list").onclick = e => { const c = e.target.closest(".card"); if (c) show(c.dataset.id) };
$("#refresh").onclick = load;
$("#cfg").onclick = () => { $("#settings").hidden = !$("#settings").hidden };
$("#save").onclick = () => { key = $("#key").value.trim(); $("#settings").hidden = true; load() };
load(); timer = setInterval(() => { if ($("#detail").hidden) load() }, 300000);
