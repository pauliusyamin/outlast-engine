import { CRISES, LEVERS, ENGINE_VERSION, LEVER_BY_ID, type Team } from "../model.ts";
import { start, advance, restore, summary, plans, type Session } from "./session.ts";

const el = (id: string) => document.getElementById(id)!;
const esc = (x: string) => x.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const eur = (x: number) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en");
const pct = (x: number | null) => x === null ? "—" : Math.round(x * 100) + "%";
const key = "outlast-pilot-v1";
let session: Session | undefined;
let clock: number | undefined;
let seconds = 300;
let saved = "";
try { saved = localStorage.getItem(key) || ""; } catch { /* backups remain available */ }

function message(text = "") {
  el("alert").textContent = text;
  if (text) window.scrollTo(0, 0);
}
function save() {
  saved = JSON.stringify(session);
  try { localStorage.setItem(key, saved); }
  catch { message("Browser storage unavailable. Download a backup before closing this window."); }
}
function metrics(items: Record<string, string>) {
  return '<div class="metrics">' + Object.entries(items).map(([label, value]) =>
    `<div><span class="sub">${label}</span><b>${value}</b></div>`).join("") + "</div>";
}
function teamFields(i: number) {
  return `<article><label>Team ${i+1}<input required maxlength="80" name="name${i}" value="${["Clover","Rye","Barley","Oat","Millet","Wheat"][i]}"></label>
  <label>Starting design<select name="plan${i}">${plans.map((p,j) =>
    `<option value="${j}" ${j === i%3 ? "selected" : ""}>${p.title}</option>`).join("")}</select></label>
  <div class="row"><label>Fee (€ / month)<input required type="number" min="400" max="1200" name="fee${i}" value="750"></label>
  <label>Capacity<input required type="number" min="6" max="30" name="cap${i}" value="16"></label></div></article>`;
}
function intro() {
  el("tools").innerHTML = `<button class="alt" id="load">Open backup</button><input id="file" type="file" accept=".json" style="display:none">
    ${saved ? '<button id="resume">Resume session</button>' : ""}`;
  el("view").innerHTML = `<div class="hero intro"><small>Food systems lab &nbsp; / &nbsp; 90 minutes</small>
    <h1>Keep food moving.</h1><p>Two local food businesses. Four crises. Build a service that can protect workers and deliver orders without running out of cash.</p>
    ${el("farm").innerHTML}</div>
    <div class="row"><h2>Set up the room</h2><span class="tag">1–6 teams · One screen</span></div>
    <form id="setup"><div class="row"><label style="flex:3">Workshop title<input required name="client" maxlength="80" placeholder="Organisation or cohort"></label>
    <label>Teams<select id="count">${[1,2,3,4,5,6].map(n => `<option ${n===2?"selected":""}>${n}</option>`).join("")}</select></label></div>
    <details class="strip" open><summary>Read the brief together</summary>
    <p>Start with €60,000. Target 20 customers like a dairy cooperative and a bakery supplying hospitals. The dairy has two qualified supervisors and one generator. The bakery relies on one flour mill. Both need trained staff.</p>
    <p>Pick a design, a monthly fee (€400–1,200) and how many clients you can serve at once (6–30). Higher fees can reduce sign-ups. Each capacity unit costs €120 a month on top of €2,000 overhead.</p>
    <div class="grid">${plans.map(p => {
      const ls = p.levers.map(id => LEVER_BY_ID[id]!);
      return `<div><strong>${p.title}</strong><p>${ls.map(l => l.name).join(" · ")}</p>
      ${eur(ls.reduce((n,l) => n+l.setupCost,0))} setup · ${eur(ls.reduce((n,l) => n+l.monthlyCost,0))}/mo</div>`;
    }).join("")}</div></details>
    <div class="grid" id="teams">${teamFields(0)+teamFields(1)}</div>
    <div class="row" style="margin-top:20px"><span class="sub">Use team aliases. Completed rounds save locally on this device when supported.</span>
    <button>Run ordinary quarter →</button></div></form>`;
  const count = el("count") as HTMLSelectElement;
  count.onchange = () => {
    const grid = el("teams");
    while (grid.children.length > +count.value) grid.lastElementChild!.remove();
    while (grid.children.length < +count.value) grid.insertAdjacentHTML("beforeend", teamFields(grid.children.length));
  };
  function load(raw: string) {
    try {
      const restored = restore(raw);
      if (saved && saved !== raw && !confirm("Replace the saved workshop with this backup?")) return;
      session = restored;
      draw();
    } catch { message("Could not replay this backup. Open a complete Outlast workshop JSON from this version."); }
  }
  if (saved) el("resume").onclick = () => load(saved);
  const file = el("file") as HTMLInputElement;
  el("load").onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files?.[0];
    if (f && f.size <= 2_000_000) load(await f.text());
    else if (f) message("Choose a backup smaller than 2 MB.");
    file.value = "";
  };
  el("setup").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target as HTMLFormElement);
    try {
      const next = start(String(f.get("client")), Array.from({length:+count.value}, (_,i) => ({
        name: String(f.get("name"+i)), plan: Number(f.get("plan"+i)),
        price: Number(f.get("fee"+i)), capacity: Number(f.get("cap"+i))
      })), crypto.randomUUID(), new Date().toISOString());
      if (saved && !confirm("Replace the locally saved workshop? Download a backup first if needed.")) return;
      session = next;
      draw();
    } catch (err) { message(String(err)); }
  };
}
function results(t: Team, index: number) {
  const r = t.results[index];
  const move = session!.rounds[index-1]?.[+t.id-1];
  const choice = CRISES[index-1]?.decision.options.find(o => o.id === r.decisionId);
  return `<article><small>${index ? CRISES[index-1].name : "Ordinary quarter"}</small><h3>${esc(t.name)}</h3>
    ${choice ? `<strong>${choice.label}</strong><blockquote>${esc(move.reason)}</blockquote>` : ""}
    ${metrics({"Cash":eur(r.cashEnd),"Debt":eur(r.debt),"Orders filled":pct(r.fillRate),"Missed":String(r.unfilledOrders),
      "Clients left":String(r.clientsEnd),"Workers":pct(r.workerProtection)})}
    ${r.notes.map(n => `<p class="sub">${esc(n)}</p>`).join("")}
    <details><summary>Quarter ledger</summary>${metrics({"Revenue":eur(r.revenue),"Collections":eur(r.collections),
      "Costs":eur(r.costs),"Outstanding":eur(r.receivables),"Decision cash":eur(r.decisionCash),"Borrowed":eur(r.loanPrincipal)})}</details></article>`;
}
function round(s: Session) {
  const i = s.rounds.length;
  const c = CRISES[i];
  return `<div class="hero"><small>${esc(s.client)} · Round 0${i+1} / 04</small><h1>${c.name}</h1>
    <p>${c.brief}</p></div><h2>${i ? "Last round" : "Your starting position"}</h2>
    <div class="grid">${s.teams.map(t => results(t,i)).join("")}</div>
    <section><small>Decision brief · ${Math.round(c.surge*100)}% of ordinary demand for support</small>
    <h2>${c.decision.prompt}</h2><div class="grid">${c.decision.options.map((o,j) =>
      `<div><span class="tag">${"ABC"[j]}</span><p><strong>${o.label}</strong></p><p>${o.detail}</p></div>`).join("")}</div></section>
    <form id="moves"><p>Discuss on paper before revealing choices. You may add one investment per team. Pay setup now and running costs every month thereafter.</p>
    <div class="grid">${s.teams.map((t,j) => {
      const d = t.designs.at(-1)!;
      return `<article><h3>${esc(t.name)}</h3><p class="sub">${d.levers.map(id => LEVER_BY_ID[id]!.name).join(" · ")}</p>
        <label>Decision<select required name="choice${j}"><option value="">Select…</option>${c.decision.options.map((o,k) =>
        `<option value="${o.id}">${"ABC"[k]} · ${o.label}</option>`).join("")}</select></label>
        <label>Investment<select name="add${j}"><option value="">Keep current design</option>
        ${LEVERS.filter(l => !d.levers.includes(l.id)).map(l => `<option value="${l.id}">${l.name} · ${eur(l.setupCost)} + ${eur(l.monthlyCost)}/mo</option>`).join("")}</select></label>
        <p id="cost${j}" class="sub"></p>
        <label>What trade-off are you accepting?<textarea name="reason${j}" required minlength="5" maxlength="320" rows="3"></textarea></label></article>`;
    }).join("")}</div><div class="row strip"><strong>All decisions lock together.</strong>
    <button>${i===3?"Reveal final outcomes":"Resolve round "+(i+1)} →</button></div></form>`;
}
function report(s: Session) {
  return `<div class="hero"><small>Workshop debrief · ${s.date.slice(0,10)} · ${ENGINE_VERSION}</small>
    <h1>${esc(s.client)}</h1><p>Four crises, one shared sequence of shocks. Which protection was worth paying for?</p></div>
    <h2>Outcomes across four crises</h2><section class="scroll"><table><thead><tr>
    <th>Team</th><th>Monthly margin¹</th><th>Net cash</th><th>Filled</th><th>Benchmark</th><th>Missed</th><th>Workers</th><th>Access</th></tr></thead>
    <tbody>${s.teams.map(t => {
      const r = summary(t);
      return `<tr><td>${esc(t.name)}</td><td>${eur(r.monthlyMargin)}</td><td>${eur(r.netCash)}</td>
      <td>${pct(r.resilience)}</td><td>${pct(r.practice)}</td><td>${r.missed}</td><td>${pct(r.workers)}</td><td>${pct(r.access)}</td></tr>`;
    }).join("")}</tbody></table>
    <p class="sub">¹ Ordinary quarter before setup costs. Net cash subtracts final debt. Rates average the four crises. Missed orders depend on the number of clients served. The benchmark models generic current practice. Worker protection and access are model scores. These results are illustrative.</p></section>
    <h2>What will change?</h2>
    <section><p>Which dependency would fail in your organisation? Agree on one test, a responsible role and a review date.</p>
    <div class="hide"><label>Follow-up experiment<textarea id="action" maxlength="500">${esc(s.action)}</textarea></label>
    <div class="row"><label>Responsible role<input id="owner" maxlength="80" value="${esc(s.owner)}"></label>
    <label>Review date<input type="date" id="due" value="${esc(s.due)}"></label></div></div>
    <blockquote id="commit"></blockquote><button class="hide" id="print">Print or save PDF</button></section>
    <h2 class="hide">Decision record</h2>${s.teams.map((t,j) => {
      const d = t.designs[0];
      return `<article class="record"><small>Decision record</small><h3>${esc(t.name)}</h3><p>${eur(d.price)} per month · Capacity ${d.capacity} · ${d.levers.map(id=>LEVER_BY_ID[id]!.name).join(" · ")}</p>
      ${s.rounds.map((moves,i) => {
        const r = t.results[i+1], move = moves[j], c = CRISES[i];
        return `<div class="decision"><p><b>${c.name}</b> · ${c.decision.options.find(o => o.id === move.decision)!.label}
        ${move.add ? " + "+LEVER_BY_ID[move.add]!.name : ""}</p><blockquote>${esc(move.reason)}</blockquote>
        <p class="sub">${pct(r.fillRate)} filled · ${r.unfilledOrders} missed · ${eur(r.cashEnd-r.debt)} net cash · ${pct(r.workerProtection)} workers</p>
        ${r.notes.map(n => `<p class="sub">${esc(n)}</p>`).join("")}</div>`;
      }).join("")}</article>`;
    }).join("")}`;
}
function draw() {
  const s = session!;
  const done = s.rounds.length === CRISES.length;
  clearInterval(clock);
  message();
  el("tools").innerHTML = `${done ? "" : '<button id="timer" class="alt">Start 5:00</button>'}
    <button class="alt" id="backup">Download backup</button><button class="alt" id="end">Clear session</button>`;
  el("view").innerHTML = done ? report(s) : round(s);
  el("backup").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], {type:"application/json"}));
    a.download = "Outlast-round-"+s.rounds.length+".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  el("end").onclick = () => {
    if (!confirm("Clear this workshop from the device? Download a backup first to keep it.")) return;
    try { localStorage.removeItem(key); } catch { message("Cannot clear storage. Check browser settings."); return; }
    clearInterval(clock);
    session = undefined;
    saved = "";
    message();
    intro();
  };
  if (done) {
    function update() {
      el("commit").textContent = [s.action,s.owner,s.due].filter(Boolean).join(" · ") || "No action recorded yet.";
    }
    update();
    for (const id of ["action","owner","due"] as const) {
      el(id).oninput = () => { s[id] = (el(id) as HTMLInputElement).value; update(); save(); };
    }
    el("print").onclick = () => window.print();
  } else {
    const timer = el("timer");
    clock = undefined;
    seconds = 300;
    timer.onclick = () => {
      if (clock !== undefined) {
        clearInterval(clock);
        clock = undefined;
        timer.textContent = "Resume " + timer.textContent!.split(" ").at(-1);
        return;
      }
      const until = Date.now() + (seconds || 300)*1000;
      function tick() {
        seconds = Math.max(0, Math.ceil((until-Date.now())/1000));
        timer.textContent = "Pause " + Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
        if (!seconds) { clearInterval(clock); clock = undefined; timer.textContent = "Time up · Restart"; }
      }
      tick();
      clock = window.setInterval(tick, 250);
    };
    const form = el("moves") as HTMLFormElement;
    s.teams.forEach((_,i) => {
      const select = form.elements.namedItem("add"+i) as HTMLSelectElement;
      select.onchange = () => {
        const l = LEVER_BY_ID[select.value];
        el("cost"+i).textContent = l ? l.detail+" "+eur(l.setupCost)+" setup, "+eur(l.monthlyCost)+" per month." : "";
      };
    });
    form.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(form);
      try {
        session = advance(s, s.teams.map((_,i) => ({
          decision:String(f.get("choice"+i)), add:String(f.get("add"+i)), reason:String(f.get("reason"+i))
        })));
        draw();
      } catch(err) { message(String(err)); }
    };
  }
  save();
  window.scrollTo(0,0);
}
intro();
