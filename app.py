import heapq, json, math, os, random, secrets, sqlite3, time, uuid
from functools import wraps
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash, check_password_hash
import numpy as np
from flask import Flask, jsonify, render_template, request, send_from_directory, session
from sklearn.ensemble import RandomForestRegressor

load_dotenv()
app = Flask(__name__)
app.config.update(SECRET_KEY=os.environ.get("SAATHI_SECRET_KEY") or secrets.token_hex(32), SESSION_COOKIE_SAMESITE="Lax", SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SECURE=os.environ.get("SAATHI_COOKIE_SECURE", "0") == "1")
DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bussaathi.db")
def sql(q, args=()):
    con = sqlite3.connect(DB)
    try:
        with con: return con.execute(q, args).fetchall()
    finally: con.close()
sql("CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, at TEXT, text TEXT)")
# Durable booking ledger. Seat occupancy is scoped to a particular simulated trip.
sql("CREATE TABLE IF NOT EXISTS booking_orders(id INTEGER PRIMARY KEY AUTOINCREMENT, booking_ref TEXT UNIQUE, created_at TEXT DEFAULT CURRENT_TIMESTAMP, trip_key TEXT, bus TEXT, route TEXT, seats TEXT, gender TEXT, created_by TEXT)")
sql("CREATE TABLE IF NOT EXISTS booking_seats(trip_key TEXT, seat INTEGER, gender TEXT, booking_ref TEXT, PRIMARY KEY(trip_key, seat))")
sql("CREATE TABLE IF NOT EXISTS custom_routes(id INTEGER PRIMARY KEY AUTOINCREMENT, origin TEXT, destination TEXT, minutes INTEGER, stops TEXT DEFAULT '[]', enabled INTEGER DEFAULT 1)")

USERS = {}
for role in ("admin", "driver", "depot", "passenger"):
    pw = os.environ.get(f"SAATHI_{role.upper()}_PASSWORD")
    if not pw:
        pw = secrets.token_urlsafe(6)
        print(f"Sign in as {role} with password: {pw}")
    USERS[role] = generate_password_hash(pw)

def staff(*roles):
    def wrap(fn):
        @wraps(fn)
        def inner(*a, **k):
            if session.get("role") not in roles: return jsonify(error="Sign in as " + " or ".join(roles)), 403
            return fn(*a, **k)
        return inner
    return wrap
# name: (longitude, latitude), approximate
CITY = {"Mumbai":(72.88,19.07),"Pune":(73.86,18.52),"Satara":(74.0,17.69),"Kolhapur":(74.24,16.7),
 "Solapur":(75.91,17.66),"Nashik":(73.79,19.99),"Sambhajinagar":(75.34,19.88),"Latur":(76.56,18.4),
 "Nanded":(77.32,19.15),"Amravati":(77.75,20.93),"Nagpur":(79.09,21.15),"Jalgaon":(75.57,21.0),"Ratnagiri":(73.3,16.99),
 "Dhule":(74.77,20.9),"Ahilyanagar":(74.74,19.1),"Beed":(75.76,18.99),"Yavatmal":(78.13,20.39),"Chandrapur":(79.3,19.96),"Kudal":(73.69,16.01)}
ROUTES = [("Mumbai","Pune",210),("Pune","Satara",150),("Satara","Kolhapur",160),("Pune","Solapur",300),
 ("Mumbai","Nashik",240),("Nashik","Sambhajinagar",260),("Sambhajinagar","Jalgaon",210),("Jalgaon","Amravati",300),
 ("Amravati","Nagpur",200),("Solapur","Latur",150),("Latur","Nanded",180),("Ratnagiri","Kolhapur",200),
 ("Nashik","Dhule",220),("Pune","Ahilyanagar",180),("Ahilyanagar","Beed",190),("Amravati","Yavatmal",140),("Nagpur","Chandrapur",210),("Ratnagiri","Kudal",200)]
STOPS = [["Panvel","Lonavala"],["Shirwal"],["Karad"],["Indapur"],["Kasara","Igatpuri"],["Yeola"],["Sillod"],["Khamgaon","Akola"],
 ["Talegaon"],["Tuljapur"],["Ahmadpur"],["Amba Ghat"],["Malegaon"],["Shirur"],["Ashti"],["Ner"],["Warora"],["Rajapur"]]
auto = False
# name:lon,lat (approximate); covers every district plus major bus towns
for row in """Thane:72.98,19.21 Palghar:72.77,19.7 Alibag:72.87,18.64 Panvel:73.11,18.99 Sangli:74.57,16.85 Nandurbar:74.24,21.37
Jalna:75.88,19.84 Dharashiv:76.04,18.18 Parbhani:76.77,19.27 Hingoli:77.15,19.72 Washim:77.13,20.11 Buldhana:76.18,20.53 Akola:77.0,20.71
Wardha:78.6,20.74 Bhandara:79.65,21.17 Gondia:80.2,21.46 Gadchiroli:80.0,20.18 Baramati:74.58,18.15 Pandharpur:75.33,17.68 Shirdi:74.48,19.77
Malegaon:74.53,20.55 Karad:74.18,17.29 Chiplun:73.51,17.53 Bhusawal:75.79,21.05 Udgir:77.11,18.39 Ambajogai:76.39,18.73""".split():
    n, p = row.split(":"); CITY[n] = tuple(map(float, p.split(",")))
MR = dict(zip(CITY, """मुंबई पुणे सातारा कोल्हापूर सोलापूर नाशिक संभाजीनगर लातूर नांदेड अमरावती नागपूर जळगाव रत्नागिरी धुळे अहिल्यानगर बीड यवतमाळ चंद्रपूर कुडाळ
ठाणे पालघर अलिबाग पनवेल सांगली नंदुरबार जालना धाराशिव परभणी हिंगोली वाशिम बुलढाणा अकोला वर्धा भंडारा गोंदिया गडचिरोली बारामती पंढरपूर शिर्डी मालेगाव कराड चिपळूण भुसावळ उदगीर अंबाजोगाई""".split()))

def km(a, b):
    (x1,y1), (x2,y2) = CITY[a], CITY[b]
    return round(math.hypot((x1-x2)*105, (y1-y2)*111)*1.25)

for pair in """Mumbai-Thane Thane-Palghar Mumbai-Panvel Panvel-Alibag Panvel-Pune Kolhapur-Sangli Dhule-Nandurbar Sambhajinagar-Jalna Jalna-Parbhani
Parbhani-Nanded Parbhani-Hingoli Hingoli-Washim Washim-Akola Akola-Buldhana Akola-Amravati Solapur-Dharashiv Dharashiv-Beed Nagpur-Wardha
Nagpur-Bhandara Bhandara-Gondia Chandrapur-Gadchiroli Pune-Baramati Solapur-Pandharpur Sangli-Pandharpur Nashik-Shirdi Shirdi-Ahilyanagar
Nashik-Malegaon Satara-Karad Karad-Sangli Ratnagiri-Chiplun Chiplun-Satara Jalgaon-Bhusawal Latur-Udgir Latur-Ambajogai Ambajogai-Beed""".split():
    a, b = pair.split("-")
    ROUTES.append((a, b, max(30, round(km(a,b)/45*60)))); STOPS.append([])

# Restore administrator-created routes after the complete town directory is ready.
for _rid, _a, _b, _mins, _stops in sql("SELECT id, origin, destination, minutes, stops FROM custom_routes WHERE enabled=1"):
    if _a in CITY and _b in CITY:
        ROUTES.append((_a, _b, int(_mins)))
        try:
            STOPS.append(json.loads(_stops or "[]"))
        except (TypeError, json.JSONDecodeError):
            STOPS.append([])

# Keep the legacy bookings table for compatibility with earlier project versions.
sql("CREATE TABLE IF NOT EXISTS bookings(at TEXT DEFAULT CURRENT_TIMESTAMP, bus TEXT, route TEXT, seats TEXT, gender TEXT)")

rng = np.random.default_rng(1)
X = np.column_stack([rng.integers(120,320,3000), rng.integers(0,2,3000), rng.integers(1,4,3000)])
y = X[:,0]*.04 + X[:,1]*18 + (X[:,2]-1)*14 + rng.normal(0,5,3000)
model = RandomForestRegressor(n_estimators=40, min_samples_leaf=8, random_state=1).fit(X, y)

buses, spares = [], {c: 2 for c in CITY}
def new_bus(i):
    a, b, m = ROUTES[i]
    started = time.time() - random.random()*60
    trip_key = f"{i}:{int(started)}"
    seats = {str(n): random.choice("MF") for n in random.sample(range(1,46), random.randint(14,32))}
    for seat, gender in sql("SELECT seat, gender FROM booking_seats WHERE trip_key=?", (trip_key,)):
        seats[str(seat)] = gender
    return {"id":i, "no":f"MH-DEMO-{101+i}", "from":a, "to":b, "mins":m, "rain":0,
            "traffic":random.choice([1,1,2]), "start":started, "trip_key":trip_key, "extra":0, "done":[], "stops":STOPS[i],
            "seats":seats}
buses = [new_bus(i) for i in range(len(ROUTES))]

def note(t): sql("INSERT INTO events(at,text) VALUES(?,?)", (time.strftime("%d %b %H:%M:%S"), t))

def state():
    out = []
    d = model.predict([[b["mins"], b["rain"], b["traffic"]] for b in buses])
    for b, delay in zip(buses, d):
        p = (time.time() - b["start"]) / (b["mins"]*.5)   # 1 trip minute = 0.5 s
        if p >= 1:
            buses[b["id"]] = new_bus(b["id"]); continue
        late = max(0, round(float(delay) + b["extra"]))
        plan = None
        if late >= 45 and "spare" not in b["done"] and spares[b["to"]]:
            plan = ("spare", f"Ready a spare bus at {b['to']} so the return trip leaves on time")
        elif late >= 25 and "alert" not in b["done"]:
            plan = ("alert", f"Send passengers a new arrival time (+{late} min) in Marathi")
        elif late >= 25 and "hold" not in b["done"]:
            plan = ("hold", f"Ask {b['to']} depot to hold the connecting bus for 10 min")
        out.append({**b, "p":p, "late":late, "eta":round(b["mins"]*(1-p)+late), "plan":plan})
    return out

def act(b):
    kind, text = b["plan"]
    buses[b["id"]]["done"].append(kind)
    if kind == "spare": spares[b["to"]] -= 1
    note(f"{'Autopilot' if auto else 'Approved'} (simulated), {b['no']}: {text}")
    if kind == "alert": note(f"SMS preview: तुमची बस {b['late']} मिनिटे उशिरा आहे.")

def run():
    out = state()
    if auto:
        for b in out:
            if b["plan"]: act(b)
    return out

@app.post("/api/auto")
@staff("admin")
def toggle():
    global auto
    auto = not auto
    return jsonify(auto=auto)

@app.post("/api/book/<int:i>")
def book(i):
    d = request.get_json(silent=True) or {}
    seats, g = d.get("seats"), d.get("gender")
    if i >= len(buses) or g not in ("M", "F") or not isinstance(seats, list) or not 0 < len(seats) <= 6:
        return jsonify(error="Choose 1 to 6 seats"), 400
    if len(set(seats)) != len(seats) or any(type(n) is not int or not 1 <= n <= 45 for n in seats):
        return jsonify(error="Choose valid, unique seats"), 400
    bus = buses[i]
    if d.get("start") != bus["start"]:
        return jsonify(error="This trip has ended. Choose seats again."), 409
    if any(str(n) in bus["seats"] for n in seats):
        return jsonify(error="A seat is no longer free"), 409
    booking_ref = "BS" + uuid.uuid4().hex[:8].upper()
    route_name = f"{bus['from']} to {bus['to']}"
    con = sqlite3.connect(DB, timeout=10)
    try:
        con.execute("BEGIN IMMEDIATE")
        for n in seats:
            con.execute("INSERT INTO booking_seats(trip_key, seat, gender, booking_ref) VALUES(?,?,?,?)",
                        (bus["trip_key"], n, g, booking_ref))
        con.execute("INSERT INTO booking_orders(booking_ref, trip_key, bus, route, seats, gender, created_by) VALUES(?,?,?,?,?,?,?)",
                    (booking_ref, bus["trip_key"], bus["no"], route_name, ",".join(map(str, seats)), g, session.get("role", "guest")))
        con.execute("INSERT INTO bookings(bus, route, seats, gender) VALUES(?,?,?,?)",
                    (bus["no"], route_name, ",".join(map(str, seats)), g))
        con.commit()
    except sqlite3.IntegrityError:
        con.rollback()
        return jsonify(error="A seat was just booked by someone else. Refresh and choose again."), 409
    except sqlite3.Error:
        con.rollback()
        app.logger.exception("Booking could not be saved")
        return jsonify(error="Booking could not be saved. Please try again."), 500
    finally:
        con.close()
    for n in seats:
        bus["seats"][str(n)] = g
    note(f"Booking {booking_ref}: seats {', '.join(map(str,seats))} on {bus['no']} ({route_name})")
    return jsonify(ok=True, booking_ref=booking_ref, seats=seats, bus=bus["no"], route=route_name)

@app.post("/api/login")
def login():
    d = request.get_json(silent=True) or {}
    role, pw = str(d.get("role")), str(d.get("password", ""))
    if role not in USERS or not check_password_hash(USERS[role], pw):
        time.sleep(1)
        return jsonify(error="Wrong password"), 401
    session["role"] = role
    return jsonify(ok=True)

@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)

@app.get("/")
def home(): return render_template("index.html")

@app.get("/service-worker.js")
def service_worker():
    response = send_from_directory(app.static_folder, "sw.js", mimetype="application/javascript")
    response.headers["Service-Worker-Allowed"] = "/"
    return response

@app.get("/api/state")
def api_state(): return jsonify(cities=CITY, routes=ROUTES, buses=run(), auto=auto, log=[f"{a} {t}" for a,t in sql("SELECT at,text FROM events ORDER BY id DESC LIMIT 12")], role=session.get("role"), spares=sum(spares.values()))

@app.post("/api/event/<int:i>/<kind>")
@staff("admin","driver")
def event(i, kind):
    if i >= len(buses) or kind not in ("rain","jam","breakdown"): return jsonify(error="Unknown event"), 400
    b = buses[i]
    if kind == "rain": b["rain"] = 1
    elif kind == "jam": b["traffic"] = 3
    else: b["extra"], b["broke"] = 60, True
    b["done"] = []
    note(f"{kind} reported on {b['no']} ({b['from']} to {b['to']})")
    return jsonify(ok=True)

@app.post("/api/approve/<int:i>")
@staff("admin")
def approve(i):
    b = next((x for x in state() if x["id"] == i), None)
    if not b or not b["plan"]: return jsonify(error="Nothing to approve"), 400
    act(b)
    return jsonify(ok=True)


@app.get("/api/health")
def health():
    return jsonify(status="ok", service="BusSaathi Maharashtra", mode="demo", database="sqlite")

@app.get("/api/bookings")
def booking_history():
    rows = sql("SELECT booking_ref, created_at, bus, route, seats, gender, created_by FROM booking_orders ORDER BY id DESC LIMIT 50")
    return jsonify(bookings=[{"booking_ref":r[0], "created_at":r[1], "bus":r[2], "route":r[3], "seats":r[4], "gender":r[5], "created_by":r[6]} for r in rows])

@app.get("/api/notifications")
def notifications():
    rows = sql("SELECT id, at, text FROM events ORDER BY id DESC LIMIT 50")
    return jsonify(notifications=[{"id":r[0], "at":r[1], "text":r[2]} for r in rows])

@app.get("/api/analytics")
def analytics():
    current = state()
    return jsonify(total_buses=len(current), active_buses=sum(not b.get("broke") for b in current),
                   delayed_buses=sum(b["late"] >= 25 for b in current), breakdowns=sum(bool(b.get("broke")) for b in current),
                   average_delay=round(sum(b["late"] for b in current)/max(1,len(current)), 1),
                   bookings=sql("SELECT COUNT(*) FROM booking_orders")[0][0],
                   routes=len(ROUTES), cities=len(CITY))

@app.get("/api/depot/summary")
@staff("admin", "depot")
def depot_summary():
    current = state()
    return jsonify(total_buses=len(current), available_spares=spares,
                   breakdowns=[{"bus":b["no"], "route":f"{b['from']} - {b['to']}"} for b in current if b.get("broke")],
                   delayed=[{"bus":b["no"], "late":b["late"], "destination":b["to"]} for b in current if b["late"] >= 25])

@app.get("/api/search")
def route_search():
    origin, destination = request.args.get("from"), request.args.get("to")
    if origin not in CITY or destination not in CITY or origin == destination:
        return jsonify(error="Choose two different cities"), 400
    graph = {city: [] for city in CITY}
    for a, b, _ in ROUTES:
        distance = km(a, b)
        graph[a].append((b, distance))
        graph[b].append((a, distance))
    queue = [(0, origin, [origin])]
    best = {}
    found = None
    while queue:
        distance, city, path = heapq.heappop(queue)
        if city in best and best[city] <= distance:
            continue
        best[city] = distance
        if city == destination:
            found = (distance, path)
            break
        for nxt, weight in graph.get(city, []):
            if nxt not in path:
                heapq.heappush(queue, (distance + weight, nxt, path + [nxt]))
    if not found:
        return jsonify(error="No route is available in the current demo network"), 404
    distance, path = found
    live = {(b["from"], b["to"]): b for b in state()}
    legs = []
    for a, b in zip(path, path[1:]):
        live_bus = live.get((a, b)) or live.get((b, a))
        legs.append({"from":a, "to":b, "km":km(a,b), "bus":({"id":live_bus["id"], "no":live_bus["no"], "late":live_bus["late"], "eta":live_bus["eta"]} if live_bus else None)})
    return jsonify(path=path, km=distance, mins=round(distance/45*60), legs=legs, note="Estimated distances from town coordinates; not road-routing data.")

@app.route("/api/admin/routes", methods=["GET", "POST"])
@staff("admin")
def admin_routes():
    if request.method == "GET":
        return jsonify(routes=[{"id":i, "from":a, "to":b, "minutes":m} for i,(a,b,m) in enumerate(ROUTES)])
    d = request.get_json(silent=True) or {}
    a, b = d.get("from"), d.get("to")
    try:
        mins = int(d.get("minutes", 0))
    except (TypeError, ValueError):
        mins = 0
    stops = d.get("stops", [])
    if a not in CITY or b not in CITY or a == b or not 10 <= mins <= 1200 or not isinstance(stops, list) or any(x not in CITY for x in stops):
        return jsonify(error="Choose valid cities, stops and a duration between 10 and 1200 minutes"), 400
    con = sqlite3.connect(DB)
    try:
        cur = con.execute("INSERT INTO custom_routes(origin,destination,minutes,stops) VALUES(?,?,?,?)", (a,b,mins,json.dumps(stops)))
        con.commit()
    finally:
        con.close()
    ROUTES.append((a,b,mins)); STOPS.append(stops)
    buses.append(new_bus(len(buses)))
    note(f"Admin added route {a} to {b}")
    return jsonify(ok=True, route_id=cur.lastrowid, bus_count=len(buses)), 201

@app.post("/api/assistant")
def assistant():
    d = request.get_json(silent=True) or {}
    question = str(d.get("question", "")).strip()[:500]
    if not question:
        return jsonify(error="Enter a question"), 400
    q = question.lower()
    current = state()
    late = sorted((b for b in current if b["late"] >= 25), key=lambda b:b["late"], reverse=True)
    if any(w in q for w in ("late", "delay", "उशीर")):
        answer = ("Most delayed demo services: " + "; ".join(f"{b['no']} ({b['from']}–{b['to']}): {b['late']} min" for b in late[:5])) if late else "No bus is currently above the demo delay-alert threshold."
    elif any(w in q for w in ("break", "बंद", "बिघाड")):
        broken = [b for b in current if b.get("broke")]
        answer = ("Reported demo breakdowns: " + "; ".join(b["no"] for b in broken)) if broken else "No breakdown is currently reported in the demo data."
    elif any(w in q for w in ("route", "मार्ग", "city", "शहर")):
        answer = f"The demo network currently includes {len(CITY)} towns and {len(ROUTES)} route links. Use Find my bus to search between two towns. Distances are coordinate-based estimates."
    else:
        answer = f"I can summarize the demo fleet: {len(current)} buses, {len(late)} delayed by at least 25 minutes, and {sum(spares.values())} simulated depot spares. Ask about delays, breakdowns or routes."
    return jsonify(answer=answer, mode="local rule-based assistant", external_ai_connected=False)

if __name__ == "__main__": app.run(debug=False)
