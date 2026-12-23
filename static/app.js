const $ = id => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
let selected = 0, data, drawn = false, agentKey;
const xy = c => [40 + (data.cities[c][0]-72.6)*118, 560 - (data.cities[c][1]-16.5)*108];
const color = l => l < 25 ? "ok" : l < 45 ? "mid" : "bad";
function add(tag, attrs, parent = $("map")) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return parent.appendChild(e);
}
function drawMap() {
  data.routes.forEach(([a,b]) => { const [x1,y1]=xy(a), [x2,y2]=xy(b); add("line",{x1,y1,x2,y2,class:"road"}); });
  for (const c in data.cities) { const [x,y]=xy(c); add("circle",{cx:x,cy:y,r:6,class:"city"}); add("text",{x:x+9,y:y+18}).textContent=c; }
  drawn = true;
}
function render() {
  if (!drawn) drawMap();
  for (const b of data.buses) {
    let g = $("b"+b.id);
    const [x1,y1]=xy(b.from), [x2,y2]=xy(b.to);
    if (g && +g.dataset.start !== b.start) { g.remove(); g = null; }
    if (!g) {
      g = add("g",{id:"b"+b.id,class:"bus"}); g.dataset.start = b.start;
      add("circle",{r:14,class:"ring"},g); add("rect",{x:-16,y:-11,width:32,height:18,rx:4},g);
      add("path",{d:"M-11 -7h6v6h-6zM-2 -7h6v6h-6zM7 -7h5v6h-5z",fill:"#fff"},g);
      [-9,9].forEach(cx => add("circle",{cx,cy:9,r:3.5,class:"wheel"},g));
      g.onclick = () => { selected = b.id; render(); };
    }
    g.style.transform = `translate(${x1+(x2-x1)*b.p}px,${y1+(y2-y1)*b.p}px)`;
    g.querySelector("rect").setAttribute("class", color(b.late));
    g.querySelector(".ring").style.display = b.id === selected || b.late >= 45 ? "" : "none";
  }
  const late = data.buses.filter(b => b.late >= 25).length;
  $("stats").textContent = `${data.buses.length} buses running, ${late} late, ${data.spares} spares`;
  $("list").innerHTML = data.buses.map(b => `<button class="card" onclick="pick(${b.id})"><b>${b.from} to ${b.to}</b><br>${b.no}, ${b.late} min late<div class="bar"><i style="width:${b.p*100}%"></i></div></button>`).join("");
  const s = data.buses.find(b => b.id === selected);
  if (s) $("detail").innerHTML = `<div><b>${s.no}: ${s.from} to ${s.to}</b><br>${Math.round(s.p*100)}% covered, ${s.late} min late, arrives in ${s.eta} min<br>
    <button onclick="send('event/${s.id}/rain')">Heavy rain</button><button onclick="send('event/${s.id}/jam')">Traffic jam</button><button onclick="send('event/${s.id}/breakdown')">Breakdown</button></div>`;
  const plans = data.buses.filter(b => b.plan).sort((a,b) => b.late-a.late).slice(0,3);
  const key = JSON.stringify(plans.map(b => [b.id,b.plan]));
  if (key !== agentKey) { agentKey = key; $("agent").innerHTML = plans.map(b => `<div class="card"><b>${b.no}, ${b.late} min late</b><br><ol><li>Saw: ${b.broke ? "breakdown" : b.rain ? "heavy rain" : b.traffic > 2 ? "traffic jam" : "a running delay"}</li><li>Predicted: ${b.late} min late</li><li>Plan: ${b.plan[1]}</li></ol><button onclick="send('approve/${b.id}')">Approve</button></div>`).join("") || "All quiet. The agent is watching."; }
  ride(data.buses.find(b => b.id === selected));
  $("auto").textContent = data.auto ? "Autopilot on: tap to stop" : "Turn autopilot on";
  more();
  $("log").innerHTML = data.log.map(t => `<li>${t}</li>`).join("");
}
function pick(i) { selected = i; render(); scrollTo({top:0, behavior:"smooth"}); }
$("auto").onclick = () => send("auto");
async function load() {
  try { data = await (await fetch("/api/state")).json(); render(); }
  catch (e) { $("stats").textContent = "Connection lost. Is app.py running?"; }
}
async function send(path) { try {
    const r = await fetch("/api/"+path, {method:"POST"});
    if (!r.ok) toast((await r.json()).error);
  } catch (e) { toast("Connection lost. Try again."); }
  load(); }
async function loop() { await load(); setTimeout(loop, 1000); }
loop();
