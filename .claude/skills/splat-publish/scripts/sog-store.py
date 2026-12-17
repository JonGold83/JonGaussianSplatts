"""Uložení modelů (SOG) v Cloudflare R2 (bucket portfolio-data, jurisdikce EU), od 17. 12. 2026.

Modely servíruje Worker portfolio-data (tiles-worker/) pod https://portfolio-data.intervideopro.workers.dev/splats/<soubor>.
Hlavní web čte seznam z sogs.js; odkazy a názvy souborů se nemění (?content=<soubor>).
Dřívější repa splats01–03 (GitHub Pages) jsou zarchivovaná, jejich lokální kopie H:/JonGaussianSplatts-splatsNN zůstávají jako záloha.
Lokální kopie nových modelů: H:/JonGaussianSplatts-sogs (záloha toho, co je v R2).

  python -I .claude/skills/splat-publish/scripts/sog-store.py list             -> počet a velikost modelů (lokální kopie)
  python -I .claude/skills/splat-publish/scripts/sog-store.py where <soubor>   -> lokální cesta modelu
  python -I .claude/skills/splat-publish/scripts/sog-store.py add <cesta.sog> [...]  -> nahraje do R2, uloží lokální kopii, zapíše sogs.js
  python -I .claude/skills/splat-publish/scripts/sog-store.py rm <soubor.sog> [...]  -> smaže z R2 a ze sogs.js (lokální kopie se přesune do _smazane)
sogs.js (hlavní repo) pak commitni a pushni spolu s index.html.
Free limit R2 je 10 GB na účet (portfolio-data + nadhled-data); nic placeného bez schválení Jonase.
"""
import glob, json, os, re, shutil, subprocess, sys, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", ".."))
JS = os.path.join(ROOT, "sogs.js")
WORKER = os.path.join(ROOT, "tiles-worker")
STORE = ROOT + "-sogs"
OLD = [ROOT + f"-splats0{i}" for i in (1, 2, 3)]
BUCKET = "portfolio-data"
MAX_MB = 300  # wrangler r2 object put zvládne soubor do 315 MB


def load():
    s = open(JS, encoding="utf-8").read()
    return json.loads(re.search(r"window\.JGS_SOG = (\{.*?\n\});", s, re.S).group(1))


def save(d):
    s = open(JS, encoding="utf-8").read()
    body = "{\n" + ",\n".join(f'  "{k}": [\n' + ",\n".join("    " + json.dumps(f, ensure_ascii=False) for f in sorted(v)) + "\n  ]" for k, v in d.items()) + "\n}"
    s = re.sub(r"(window\.JGS_SOG = )\{.*?\n\}(;)", lambda m: m.group(1) + body + m.group(2), s, count=1, flags=re.S)
    open(JS, "w", encoding="utf-8", newline="\n").write(s)


def where(n):
    for d in [STORE] + OLD:
        p = os.path.join(d, n)
        if os.path.exists(p):
            return p
    return None


def wrangler(*a):
    env = dict(os.environ, NODE_OPTIONS="--use-system-ca", WRANGLER_HIDE_BANNER="true")
    npx = shutil.which("npx") or shutil.which("npx.cmd")
    for t in range(3):
        r = subprocess.run([npx, "wrangler", "r2", "object", *a, "--jurisdiction", "eu", "--remote"], cwd=WORKER, env=env)
        if r.returncode == 0:
            return
        time.sleep(5)
    sys.exit("wrangler selhal: " + " ".join(a))


def main(cmd, args):
    d = load()
    allf = [f for v in d.values() for f in v]
    if cmd == "list":
        miss = [n for n in allf if not where(n)]
        mb = sum(os.path.getsize(where(n)) for n in allf if where(n)) / 1e6
        print(f"R2 {BUCKET}/splats: {len(allf)} modelů, {mb:.0f} MB (podle lokálních kopií)" + (f", bez lokální kopie: {miss}" if miss else ""))
        return
    if cmd == "where":
        for n in args:
            print(where(n) or f"{n}: lokální kopie nenalezena" + ("" if n in allf else " (není v sogs.js)"))
        return
    if cmd == "add":
        os.makedirs(STORE, exist_ok=True)
        key = next(iter(d))
        for p in args:
            n, size = os.path.basename(p), os.path.getsize(p) / 1e6
            if size > MAX_MB:
                sys.exit(f"{n}: {size:.0f} MB, nad limit {MAX_MB} MB pro nahrání přes wrangler")
            wrangler("put", f"{BUCKET}/splats/{n}", "--file", p, "--content-type", "application/octet-stream")
            if os.path.abspath(p) != os.path.abspath(os.path.join(STORE, n)):
                shutil.copy2(p, os.path.join(STORE, n))
            if n not in allf:
                d[key].append(n)
                allf.append(n)
            print("R2 OK", n)
        save(d)
        return
    if cmd == "rm":
        bin_ = os.path.join(STORE, "_smazane")
        for n in args:
            wrangler("delete", f"{BUCKET}/splats/{n}")
            for k in d:
                d[k] = [f for f in d[k] if f != n]
            p = os.path.join(STORE, n)
            if os.path.exists(p):
                os.makedirs(bin_, exist_ok=True)
                shutil.move(p, os.path.join(bin_, n))
            print("R2 smazáno", n)
        save(d)
        return
    sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "list", sys.argv[2:])
