"""Hlídání složky s exporty SOG.

  python -I .claude/sog-watch.py scan          -> JSON: nove/zmenene soubory, ktere uz jsou dopsane
  python -I .claude/sog-watch.py mark <nazev>  -> oznaci soubor jako zpracovany (aktualni velikost+mtime)
  python -I .claude/sog-watch.py init          -> baseline = vse, co ve slozce je ted
"""
import json, os, sys, time, zipfile

SRC = r"H:\RealityScanProjects\_Final SPlat"
STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "state", "sog-watch-state.json")
SETTLE = 180            # soubor musi byt 3 min beze zmeny, aby nebyl rozepsany
GH_LIMIT = 100_000_000  # GitHub odmitne soubor nad 100 MB


def load():
    try:
        with open(STATE, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return {}


def save(st):
    with open(STATE, "w", encoding="utf-8") as f:
        json.dump(st, f, ensure_ascii=False, indent=1)


def stat(name):
    s = os.stat(os.path.join(SRC, name))
    return [s.st_size, int(s.st_mtime)]


def sogs():
    return sorted(n for n in os.listdir(SRC) if n.lower().endswith(".sog"))


cmd = sys.argv[1] if len(sys.argv) > 1 else "scan"
st = load()
if cmd == "init":
    save({n: stat(n) for n in sogs()})
    print(f"baseline: {len(st) if False else len(sogs())} souboru")
elif cmd == "mark":
    for n in sys.argv[2:]:
        st[n] = stat(n)
    save(st)
    print("oznaceno:", sys.argv[2:])
else:
    out = []
    now = time.time()
    for n in sogs():
        cur = stat(n)
        if st.get(n) == cur:
            continue
        item = {"name": n, "size": cur[0], "kind": "changed" if n in st else "new",
                "mtime": time.strftime("%Y-%m-%d %H:%M", time.localtime(cur[1]))}
        if now - cur[1] < SETTLE:
            item["status"] = "writing"          # jeste se zapisuje, priste
        elif cur[0] > GH_LIMIT:
            item["status"] = "too_big"          # nad 100 MB, na GitHub nejde
        else:
            try:
                z = zipfile.ZipFile(os.path.join(SRC, n))
                ok = z.testzip() is None and "meta.json" in z.namelist()
                item["count"] = json.loads(z.read("meta.json")).get("count") if ok else None
                item["status"] = "ready" if ok else "invalid"
            except Exception as e:
                item["status"] = f"invalid: {e}"
        out.append(item)
    print(json.dumps(out, ensure_ascii=False, indent=1))
