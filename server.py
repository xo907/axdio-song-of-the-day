"""Song of the Day: one song a day for the whole server, with reactions and listeners' suggestions for tomorrow."""
import random
import threading
from datetime import date

from flask import jsonify, request

REACTIONS = ["🔥", "❤️", "😂", "🤯", "💃", "😴"]
NO_REPEAT = 120          # days before the same song can be picked again
HISTORY = 30             # past picks kept to show


def register(api):
    lock = threading.Lock()
    state = api.load("state", {})   # {"day", "rel", "by", "reactions": {user: emoji}, "suggestions": {user: rel}, "history": [...], "recent": [...]}

    def info(rel):
        e = api.library().get(rel)
        if not isinstance(e, dict):
            return None
        return {"rel": rel, "title": e.get("title") or rel.rsplit("/", 1)[-1], "artist": e.get("artist") or "",
                "album": e.get("album") or "", "year": str(e.get("date") or "")[:4]}

    def pick(today):
        """Today's song: one of yesterday's suggestions if there were any, else any song not picked lately."""
        lib = api.library()
        recent = set(state.get("recent", []))
        suggested = [(u, r) for u, r in (state.get("suggestions") or {}).items() if r in lib]
        if suggested and api.setting("song_of_the_day_suggestions", True):
            by, rel = random.choice(suggested)        # more people suggesting a song makes it likelier
        else:
            pool = [r for r in lib if not str(r).startswith("@") and r not in recent] or [r for r in lib if not str(r).startswith("@")]
            if not pool:
                return False
            by, rel = None, random.choice(pool)
        if state.get("day"):
            hist = state.setdefault("history", [])
            hist.insert(0, {"day": state["day"], "rel": state.get("rel"), "by": state.get("by"),
                            "reactions": len(state.get("reactions") or {})})
            del hist[HISTORY:]
        state.update(day=today, rel=rel, by=by, reactions={}, suggestions={},
                     recent=([rel] + [r for r in state.get("recent", []) if r != rel])[:NO_REPEAT])
        api.save("state", state)
        song = info(rel) or {}
        api.log(f"Song of the Day: {song.get('title')} by {song.get('artist')}")
        if api.setting("song_of_the_day_announce", False):
            try:
                api.notify("Song of the Day", f"{song.get('title')} by {song.get('artist')}" + (f" (suggested by {by})" if by else ""))
            except Exception as ex:
                api.log(f"Song of the Day couldn't announce it: {ex}", "warning")
        return True

    def ensure():
        today = date.today().isoformat()
        with lock:
            if state.get("day") != today or state.get("rel") not in api.library():
                pick(today)

    @api.every(300, first=15)
    def roll_over():
        ensure()

    def view(user):
        song = info(state.get("rel")) if state.get("rel") else None
        counts = {e: 0 for e in REACTIONS}
        for e in (state.get("reactions") or {}).values():
            if e in counts:
                counts[e] += 1
        past = [dict(h, song=info(h["rel"])) for h in state.get("history", [])[:7] if h.get("rel")]
        return {"day": state.get("day"), "song": song, "by": state.get("by"), "reactions": counts,
                "mine": (state.get("reactions") or {}).get(user),
                "suggested": info((state.get("suggestions") or {}).get(user, "")),
                "past": [p for p in past if p["song"]]}

    @api.route("today", access="user")
    def today():
        ensure()
        return jsonify(view(api.user()))

    @api.route("react", methods=("POST",), access="user")
    def react():
        emoji = (request.get_json(silent=True) or {}).get("emoji")
        if emoji is not None and emoji not in REACTIONS:
            return jsonify({"error": "That reaction isn't one of the choices."}), 400
        ensure()
        with lock:
            reactions = state.setdefault("reactions", {})
            if emoji is None or reactions.get(api.user()) == emoji:
                reactions.pop(api.user(), None)             # the same one again takes it back
            else:
                reactions[api.user()] = emoji
            api.save("state", state)
        return jsonify(view(api.user()))

    @api.route("suggest", methods=("POST",), access="user")
    def suggest():
        if not api.setting("song_of_the_day_suggestions", True):
            return jsonify({"error": "Suggestions are turned off on this server."}), 403
        rel = str((request.get_json(silent=True) or {}).get("rel", ""))
        if rel.startswith("@") or rel not in api.library():
            return jsonify({"error": "Only songs in the library can be suggested."}), 400
        ensure()
        with lock:
            state.setdefault("suggestions", {})[api.user()] = rel
            api.save("state", state)
        return jsonify(view(api.user()))
