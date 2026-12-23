/* Optional modern integrations: Leaflet, Chart.js, persistent booking history and service panels. */
(() => {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#39;"}[ch]));
  let map, chart, markerLayer, lastCities = {};

  function initMap(cities) {
    if (!$("live-map")) return;
    lastCities = cities || {};
    if (!window.L) {
      $("live-map").textContent = "Map library could not load. The schematic map above remains available.";
      return;
    }
    if (!map) {
      map = L.map("live-map", {scrollWheelZoom: false}).setView([19.2, 76.2], 6);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(map);
      markerLayer = L.layerGroup().addTo(map);
    }
    markerLayer.clearLayers();
    Object.entries(lastCities).forEach(([name, coords]) => {
      L.circleMarker([coords[1], coords[0]], {radius: 4}).bindTooltip(esc(name)).addTo(markerLayer);
    });
    setTimeout(() => map && map.invalidateSize(), 150);
  }

  function updateMap(buses) {
    if (!map || !window.L) return;
    if (window._bussaathiBusMarkers) window._bussaathiBusMarkers.forEach(m => m.remove());
    window._bussaathiBusMarkers = [];
    buses.forEach(bus => {
      const a = lastCities[bus.from], b = lastCities[bus.to];
      if (!a || !b) return;
      const lat = a[1] + (b[1] - a[1]) * bus.p;
      const lon = a[0] + (b[0] - a[0]) * bus.p;
      const marker = L.marker([lat, lon], {icon: L.divIcon({className: "live-bus-pin", html: "🚌", iconSize: [28, 28]})})
        .bindPopup(`<b>${esc(bus.no)}</b><br>${esc(bus.from)} → ${esc(bus.to)}<br>${Number(bus.late)} min estimated delay`)
        .addTo(map);
      window._bussaathiBusMarkers.push(marker);
    });
  }

  function updateChart(buses) {
    const canvas = $("delay-chart");
    if (!canvas || !window.Chart) return;
    const sorted = [...buses].sort((a,b) => b.late - a.late).slice(0, 10);
    if (!chart) {
      chart = new Chart(canvas, {
        type: "bar",
        data: {labels: sorted.map(b => `${b.from}–${b.to}`), datasets: [{label: "Estimated delay (minutes)", data: sorted.map(b => b.late), borderWidth: 1}]},
        options: {responsive: true, animation: {duration: 500}, plugins: {legend: {display: true}}, scales: {y: {beginAtZero: true}}}
      });
    } else {
      chart.data.labels = sorted.map(b => `${b.from}–${b.to}`);
      chart.data.datasets[0].data = sorted.map(b => b.late);
      chart.update();
    }
  }

  async function getJSON(url) {
    const response = await fetch(url, {headers: {"Accept": "application/json"}});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Request failed: ${response.status}`);
    return data;
  }

  async function refreshPanels() {
    try {
      const [bookingData, notificationData, analytics] = await Promise.all([
        getJSON("/api/bookings"), getJSON("/api/notifications"), getJSON("/api/analytics")
      ]);
      $("booking-history").innerHTML = bookingData.bookings.length ? bookingData.bookings.map(b =>
        `<article class="mini-card"><b>${esc(b.booking_ref)}</b> · ${esc(b.bus)}<br>${esc(b.route)} · Seat(s): ${esc(b.seats)}<br><small>${esc(b.created_at)} · ${esc(b.created_by)}</small></article>`
      ).join("") : "No bookings have been recorded yet.";
      $("notification-list").innerHTML = notificationData.notifications.length ? notificationData.notifications.map(n =>
        `<article class="mini-card"><small>${esc(n.at)}</small><br>${esc(n.text)}</article>`
      ).join("") : "No notifications recorded yet.";
      $("analytics-summary").innerHTML = `<p>${analytics.active_buses} active · ${analytics.delayed_buses} delayed · ${analytics.breakdowns} breakdowns · ${analytics.bookings} saved bookings</p>`;
    } catch (error) {
      console.warn("BusSaathi panels:", error);
    }
  }

  async function refreshDepot() {
    const target = $("depot-summary");
    if (!target) return;
    try {
      const data = await getJSON("/api/depot/summary");
      target.innerHTML = `<div class="summary-grid"><div class="mini-card"><b>${data.total_buses}</b><br>Total buses</div><div class="mini-card"><b>${Object.values(data.available_spares).reduce((a,b)=>a+b,0)}</b><br>Simulated spares</div><div class="mini-card"><b>${data.breakdowns.length}</b><br>Breakdowns</div><div class="mini-card"><b>${data.delayed.length}</b><br>Delayed</div></div>`;
    } catch (_) {
      target.textContent = "Sign in with the admin or depot role to view depot data.";
    }
  }

  async function askAssistant() {
    const question = $("assistant-question").value.trim();
    if (!question) { $("assistant-answer").textContent = "Enter a question first."; return; }
    $("ask-assistant").disabled = true;
    $("assistant-answer").textContent = "Checking current demo data…";
    try {
      const response = await fetch("/api/assistant", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({question})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Assistant request failed");
      $("assistant-answer").textContent = `${data.answer} (Mode: ${data.mode})`;
    } catch (error) {
      $("assistant-answer").textContent = error.message;
    } finally { $("ask-assistant").disabled = false; }
  }

  async function populateRouteCities() {
    try {
      const data = await getJSON("/api/state");
      for (const id of ["route-from", "route-to"]) {
        const select = $(id);
        if (!select || select.options.length) continue;
        select.innerHTML = Object.keys(data.cities).sort().map(city => `<option value="${esc(city)}">${esc(city)}</option>`).join("");
      }
      if ($("route-to")) $("route-to").value = "Pune";
    } catch (error) { console.warn(error); }
  }

  async function addRoute() {
    const status = $("route-admin-status");
    const payload = {from: $("route-from").value, to: $("route-to").value, minutes: Number($("route-minutes").value), stops: []};
    try {
      const response = await fetch("/api/admin/routes", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(payload)});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not add route");
      status.textContent = `Route saved. A demo bus has been added (route ID ${result.route_id}).`;
      if (typeof load === "function") load();
      await populateRouteCities();
    } catch (error) { status.textContent = error.message + " Sign in as admin if access is denied."; }
  }

  $("route-search")?.addEventListener("click", async () => {
    const target = $("route-search-result");
    const from = $("from")?.value, to = $("to")?.value;
    if (!from || !to) { target.textContent = "Choose a starting town and destination."; return; }
    target.textContent = "Finding an approximate route…";
    try {
      const result = await getJSON(`/api/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
      target.innerHTML = `<b>${result.path.map(esc).join(" → ")}</b><br>Approx. ${result.km} km · ${Math.floor(result.mins/60)} h ${result.mins%60} min driving estimate<br><small>${esc(result.note)}</small>`;
    } catch (error) { target.textContent = error.message; }
  });
  $("ask-assistant")?.addEventListener("click", askAssistant);
  $("assistant-question")?.addEventListener("keydown", event => { if (event.key === "Enter") askAssistant(); });
  $("add-route")?.addEventListener("click", addRoute);

  // The existing Flask UI remains the default. Leaflet and Chart.js enrich it when their CDNs load.
  const originalRender = window.render;
  document.addEventListener("DOMContentLoaded", () => {
    populateRouteCities(); refreshPanels(); refreshDepot();
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/service-worker.js", {scope: "/"}).catch(() => {});
  });
  // app.js runs after this file is loaded; poll the public state for the optional map/chart layers.
  async function extensionLoop() {
    try {
      const data = await getJSON("/api/state");
      if (!map) initMap(data.cities);
      updateMap(data.buses);
      updateChart(data.buses);
    } catch (error) { console.warn("Map/chart refresh:", error); }
    setTimeout(extensionLoop, 5000);
  }
  extensionLoop();
  setInterval(() => { refreshPanels(); refreshDepot(); }, 15000);
})();
