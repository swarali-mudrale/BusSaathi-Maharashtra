const MR = {Mumbai:"मुंबई",Pune:"पुणे",Satara:"सातारा",Kolhapur:"कोल्हापूर",Solapur:"सोलापूर",Nashik:"नाशिक",Sambhajinagar:"संभाजीनगर",Latur:"लातूर",Nanded:"नांदेड",Amravati:"अमरावती",Nagpur:"नागपूर",Jalgaon:"जळगाव",Ratnagiri:"रत्नागिरी",Dhule:"धुळे",Ahilyanagar:"अहिल्यानगर",Beed:"बीड",Yavatmal:"यवतमाळ",Chandrapur:"चंद्रपूर",Kudal:"कुडाळ"};
let cur, picks = new Set();
function ride(b) {
  if (!b) return;
  const key = b.id + ":" + b.start;
  if (!cur || cur.key !== key) { picks.clear(); $("msg").textContent = ""; }
  cur = {...b, key};
  const n = b.stops.length + 1, halt = b.stops.find((_, i) => Math.abs(b.p - (i+1)/n) < .03);
  $("trip").textContent = `${b.from} to ${b.to}, ${b.no}`;
  $("board").textContent = `${MR[b.from]} - ${MR[b.to]}`;
  const sc = $("scene").classList;
  sc.toggle("halt", !!halt && !b.broke); sc.toggle("broke", !!b.broke); sc.toggle("wet", !!b.rain); sc.toggle("jam", b.traffic > 2);
  $("status").textContent = b.broke ? "Broken down, waiting for help" : halt ? `Halted at ${halt}` : `On the way, ${b.late} min late`;
  $("line").innerHTML = [b.from, ...b.stops, b.to].map((s, i) => `<span class="${i/n <= b.p ? "past" : ""}">${s}</span>`).join("");
  drawSeats();
}
function drawSeats() {
  let h = `<em style="grid-area:1/1">Driver</em><em style="grid-area:6/1">Door</em>`;
  for (let i = 1; i <= 45; i++) {
    const c = Math.floor((i-1)/5) + 2, r = [1,2,3,5,6][(i-1)%5], g = cur.seats[i];
    const who = g ? `booked, ${g === "F" ? "woman" : "man"}` : "free";
    h += `<button class="seat ${g || (picks.has(i) ? "sel" : "")}" style="grid-area:${r}/${c}" aria-label="Seat ${i}, ${who}" title="Seat ${i}, ${who}" onclick="choose(${i})">${i}</button>`;
  }
  if ($("seats").dataset.h !== h) { $("seats").innerHTML = h; $("seats").dataset.h = h; }
}
function choose(i) {
  if (cur.seats[i]) { $("msg").textContent = `Seat ${i} is booked by a ${cur.seats[i] === "F" ? "woman" : "man"}`; return; }
  picks.has(i) ? picks.delete(i) : picks.add(i);
  $("msg").textContent = picks.size ? `Picked: ${[...picks].join(", ")}` : "";
  drawSeats();
}
document.getElementById("book").onclick = async () => {
  if (!cur) return;
  try {
    const r = await fetch("/api/book/" + cur.id, {method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({seats:[...picks], gender:$("gender").value, start:cur.start})});
    const j = await r.json();
    $("msg").textContent = r.ok ? `Booked seats ${[...picks].join(", ")} (demo)` : j.error;
    if (r.ok) picks.clear();
    load();
  } catch (e) { $("msg").textContent = "Booking failed. Check the connection and try again."; }
};
