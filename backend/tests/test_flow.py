import uuid

def turn(client, sid, text, hint=None):
    r = client.post("/api/turn", json={"session_id": sid, "text": text, "language_hint": hint})
    assert r.status_code == 200, r.text
    return r.json()

def test_conversation_memory_and_guidance(client):
    sid = str(uuid.uuid4())
    a = turn(client, sid, "Hello, nange ninne ratri inda fever ide, body pain kuda ide. Swalpa tired agtide.")
    names = {s["name"] for s in a["state"]["symptoms"]}
    assert {"fever", "body pain", "tiredness"} <= names
    assert a["language"] == "kn-IN"
    b = turn(client, sid, "Yes around 101 yesterday")
    assert b["state"]["measurements"]["temperature_f"] == 101.0
    c = turn(client, sid, "No breathing problem, only fever. Also swalpa headache ide")
    assert "headache" in {s["name"] for s in c["state"]["symptoms"]}
    assert len([s for s in c["state"]["symptoms"] if s["name"] == "fever"]) == 1  # no duplicates
    d = turn(client, sid, "No medicine yet")
    assert d["action"]["type"] in ("show_guidance", "offer_care_options")
    assert d["urgency"] != "emergency"

def test_emergency_flow(client):
    sid = str(uuid.uuid4())
    a = turn(client, sid, "I'm having severe chest pain and difficulty breathing")
    assert a["urgency"] == "emergency" and a["action"]["type"] == "emergency_prompt"
    u = turn(client, sid, "hmm")
    assert u["action"]["type"] == "emergency_prompt"       # unclear -> asks again, never calls
    y = turn(client, sid, "yes call now")
    assert y["action"]["type"] == "emergency_handoff" and y["action"]["data"]["tel"] == "tel:112"
    assert "dispatch" in y["assistant_text"].lower() or "decides" in y["assistant_text"].lower()

def test_emergency_decline_does_not_call(client):
    sid = str(uuid.uuid4())
    turn(client, sid, "my father fainted and is not responding")
    n = turn(client, sid, "no")
    assert n["action"]["type"] != "emergency_handoff"

def test_home_visit_intent_asks_location(client):
    sid = str(uuid.uuid4())
    a = turn(client, sid, "I don't want to travel, can a doctor come to my home?")
    assert a["action"]["type"] == "request_location" and a["action"]["data"]["then"] == "home"

def test_providers_booking_lifecycle(client):
    lat, lng = 12.9716, 77.5946
    r = client.get("/api/providers/search", params={"lat": lat, "lng": lng, "mode": "home"}).json()
    assert r["providers"], "demo seed should give home-visit doctors in Bengaluru"
    assert all(p["home_visit"] and p["is_demo"] for p in r["providers"])
    pid = r["providers"][0]["id"]
    # home visit without location consent is refused
    assert client.post("/api/bookings", json={"provider_id": pid, "type": "home"}).status_code == 400
    b = client.post("/api/bookings", json={"provider_id": pid, "type": "home", "patient_name": "Test", "lat": lat, "lng": lng,
                    "address": "12 Test Road", "location_consent": True, "summary": "fever 2 days", "summary_consent": True}).json()
    assert b["status"] == "requested"
    doc = client.get("/api/providers/search", params={"lat": lat, "lng": lng}).json()["providers"]
    reg = [p for p in doc if p["id"] == pid][0]["registration_number"]
    phone = client.get("/api/admin/providers").status_code  # no token
    assert phone == 401
    # doctor login uses registration number + phone
    from app.db.database import SessionLocal, Provider
    with SessionLocal() as db:
        ph = db.get(Provider, pid).phone
    tok = client.post("/api/auth/doctor", json={"registration_number": reg, "phone": ph}).json()["token"]
    H = {"Authorization": f"Bearer {tok}"}
    reqs = client.get("/api/doctor/requests", headers=H).json()["requests"]
    mine = [x for x in reqs if x["id"] == b["id"]][0]
    assert mine["patient_lat"] is None and mine["location_hidden_until_accept"]      # hidden before accept
    assert client.post(f"/api/bookings/{b['id']}", headers=H).status_code in (404, 405)
    assert client.post(f"/api/doctor/bookings/{b['id']}/decision", json={"accept": True}, headers=H).status_code == 200
    mine = [x for x in client.get("/api/doctor/requests", headers=H).json()["requests"] if x["id"] == b["id"]][0]
    assert mine["patient_lat"] == lat                                              # revealed after accept
    ps = client.get(f"/api/bookings/{b['id']}", headers={"X-Patient-Token": b["token"]}).json()
    assert ps["status"] == "accepted"
    assert client.get(f"/api/bookings/{b['id']}", headers={"X-Patient-Token": "bad"}).status_code == 403
    # double booking blocked
    b2 = client.post("/api/bookings", json={"provider_id": pid, "type": "home", "lat": lat, "lng": lng, "location_consent": True}).json()
    assert client.post(f"/api/doctor/bookings/{b2['id']}/decision", json={"accept": True}, headers=H).status_code == 409
    assert client.post(f"/api/doctor/bookings/{b['id']}/status", json={"status": "on_the_way"}, headers=H).status_code == 200
    assert client.post(f"/api/doctor/bookings/{b['id']}/status", json={"status": "completed"}, headers=H).status_code == 200
    assert client.post(f"/api/doctor/bookings/{b2['id']}/decision", json={"accept": True}, headers=H).status_code == 200

def test_registration_needs_admin_approval(client):
    reg = {"kind": "doctor", "name": "Dr Real Person", "registration_number": "KMC-12345", "phone": "9999900000",
           "lat": 12.97, "lng": 77.59, "home_visit": True, "service_radius_km": 5}
    pid = client.post("/api/providers/register", json=reg).json()["id"]
    s = client.get("/api/providers/search", params={"lat": 12.97, "lng": 77.59, "mode": "home"}).json()["providers"]
    assert pid not in [p["id"] for p in s]                                          # pending: invisible
    assert client.post("/api/auth/admin", json={"pin": "wrong"}).status_code == 401
    tok = client.post("/api/auth/admin", json={"pin": "2026"}).json()["token"]
    assert client.post(f"/api/admin/providers/{pid}/decision", json={"approve": True}, headers={"Authorization": f"Bearer {tok}"}).status_code == 200
    s = client.get("/api/providers/search", params={"lat": 12.97, "lng": 77.59, "mode": "home"}).json()["providers"]
    got = [p for p in s if p["id"] == pid][0]
    assert got["verified"] is True and got["is_demo"] is False


def test_insights_are_anonymous_and_demo_flagged(client):
    sid = "ins-" + __import__("uuid").uuid4().hex
    client.post("/api/turn", json={"session_id": sid, "text": "I have a cough and fever"})
    tok = client.post("/api/auth/admin", json={"pin": "2026"}).json()["token"]
    H = {"Authorization": f"Bearer {tok}"}
    assert client.get("/api/admin/insights").status_code == 401
    d = client.get("/api/admin/insights", headers=H).json()
    names = {x["name"] for x in d["top_symptoms"]}
    assert {"cough", "fever"} <= names
    assert sid not in str(d)
    assert client.post("/api/admin/insights/demo-data", headers=H).json()["added"] > 0
    d2 = client.get("/api/admin/insights", headers=H).json()
    assert d2["demo_rows"] > 0 and d2["top_symptoms"] == d["top_symptoms"]   # demo never mixes into real counts
    assert client.delete("/api/admin/insights/demo-data", headers=H).json()["removed"] > 0
