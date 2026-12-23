const el = id => document.getElementById(id);
let mr = false, seen, favs = [];
try { favs = JSON.parse(localStorage.favs || "[]"); if (localStorage.light) document.documentElement.classList.add("light"); } catch (e) {}
function toast(t) { const x = el("toast"); x.textContent = t; x.classList.add("on"); clearTimeout(x.timer); x.timer = setTimeout(() => x.classList.remove("on"), 4000); }
function labels() { document.querySelectorAll("[data-t]").forEach(e => e.textContent = e.dataset.t.split("|")[+mr]); }
function route() {
  const pages = ["find","fleet","charts","passenger","depot","notifications","assistant","manage"];
  const page = pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : "room";
  document.querySelector("main").hidden = page !== "room";
  document.querySelectorAll(".page").forEach(s => s.hidden = s.id !== page);
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("active", a.hash === "#"+page));
}
const name = c => mr ? (MR[c] || c) : c;
function search() {
  const a = el("from").value, z = el("to").value;
  const hits = data.buses.map(b => ({b, path:[b.from, ...b.stops, b.to]})).filter(({path}) => path.includes(a) && path.indexOf(z) > path.indexOf(a));
  el("results").innerHTML = hits.map(({b, path}) => {
    const gone = b.p > path.indexOf(a) / (path.length-1), free = 45 - Object.keys(b.seats).length;
    return `<div class="card"><b>${b.no}: ${name(b.from)} - ${name(b.to)}</b><br>${gone ? (mr ? "ही बस निघून गेली आहे" : "Already left your stop") : `${b.late} ${mr ? "मिनिटे उशीर" : "min late"}, ${free} ${mr ? "जागा रिकाम्या" : "seats free"}`}<br><button onclick="openBus(${b.id})">${mr ? "बस पहा" : "View bus and seats"}</button></div>`;
  }).join("") || `<p>${mr ? "थेट बस नाही. दुसरे ठिकाण निवडा." : "No direct bus in this demo. Choose another pair of places."}</p>`;
  el("favs").innerHTML = favs.map((f, i) => `<button onclick="useFav(${i})">${name(f[0])} - ${name(f[1])}</button>`).join("");
}
function useFav(i) { [el("from").value, el("to").value] = favs[i]; search(); }
function openBus(i) { location.hash = "room"; pick(i); }
function more() {
  if (!el("from").options.length) {
    const places = [...new Set(data.buses.flatMap(b => [b.from, ...b.stops, b.to]))].sort();
    for (const id of ["from","to"]) el(id).innerHTML = places.map(p => `<option value="${p}">${p}</option>`).join("");
    el("from").value = "Mumbai"; el("to").value = "Pune";
  }
  search();
  const late = data.buses.filter(b => b.late >= 25), broke = data.buses.filter(b => b.broke);
  el("counts").textContent = `${data.buses.length} buses, ${broke.length} broken down, ${late.length} late, ${data.spares} spares`;
  el("table").innerHTML = "<tr><th>Bus</th><th>Route</th><th>Status</th><th>ETA (min)</th><th>Booked</th></tr>" + data.buses.map(b => `<tr><td>${b.no}</td><td>${b.from} - ${b.to}</td><td>${b.broke ? "Breakdown" : b.late >= 25 ? "Late" : "Running"}</td><td>${b.eta}</td><td>${Object.keys(b.seats).length}/45</td></tr>`).join("");
  const bars = (value, max) => data.buses.map(b => `<div class="row"><span>${b.from} - ${b.to}</span><i style="width:${Math.min(100, value(b)/max*100)*.55}%"></i>${value(b)}</div>`).join("");
  el("delays").innerHTML = bars(b => b.late, 90); el("load").innerHTML = bars(b => Object.keys(b.seats).length, 45);
  el("login").hidden = !!data.role; el("out").hidden = !data.role; el("out").textContent = `Sign out (${data.role})`;
  const now = new Set(late.map(b => b.id + ":" + b.start));
  if (seen) late.filter(b => !seen.has(b.id + ":" + b.start)).slice(0,1).forEach(b => toast(`${b.no} is ${b.late} min late`));
  seen = now;
}
el("from").onchange = el("to").onchange = search;
el("fav").onclick = () => {
  const f = [el("from").value, el("to").value];
  if (!favs.some(x => x.join() === f.join())) favs = [...favs, f].slice(-5);
  try { localStorage.favs = JSON.stringify(favs); } catch (e) {}
  search();
};
el("lang").onclick = () => { mr = !mr; el("lang").textContent = mr ? "English" : "मराठी"; labels(); search(); };
el("theme").onclick = () => { const on = document.documentElement.classList.toggle("light"); try { localStorage.light = on ? "1" : ""; } catch (e) {} };
el("in").onclick = async () => {
  const r = await fetch("/api/login", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({role:el("role").value, password:el("pw").value})});
  el("pw").value = ""; toast(r.ok ? "Signed in" : "Wrong password"); load();
};
el("out").onclick = () => send("logout");
addEventListener("hashchange", route); labels(); route();
