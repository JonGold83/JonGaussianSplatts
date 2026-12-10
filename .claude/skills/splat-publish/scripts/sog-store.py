"""Uložení modelů (SOG) v repozitářích splats01–03 (GitHub Pages má limit 1 GB na web, hlavní repo drží jen stránky).

Hlavní web čte umístění z sogs.js; odkazy a názvy souborů se nemění. Lokální kopie: H:/JonGaussianSplatts-splatsNN.

  python -I .claude/skills/splat-publish/scripts/sog-store.py list             -> obsazení repozitářů
  python -I .claude/skills/splat-publish/scripts/sog-store.py where <soubor>   -> lokální cesta modelu
  python -I .claude/skills/splat-publish/scripts/sog-store.py add <cesta.sog> [...]  -> zkopíruje do repozitáře
        (sourozenec stejné lokality, jinak nejvolnější), commit, push a zápis do sogs.js
  python -I .claude/skills/splat-publish/scripts/sog-store.py rm <soubor.sog> [...]  -> odebere ze sogs.js a z repozitáře
        včetně historie (purge.sh, force-push)
sogs.js (hlavní repo) pak commitni a pushni spolu s index.html.
"""
import glob, json, os, re, shutil, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", ".."))
JS = os.path.join(ROOT, "sogs.js")
REPOS = ["splats01", "splats02", "splats03"]
MAX_MB = 930   # rezerva pod limitem 1 GB na jeden web
PURGE = os.path.join(ROOT, ".claude", "skills", "git-purge", "scripts", "purge.sh")


def local(r):
    return f"{ROOT}-{r}"


def load():
    s = open(JS, encoding="utf-8").read()
    return json.loads(re.search(r"window\.JGS_SOG = (\{.*?\n\});", s, re.S).group(1))


def save(d):
    s = open(JS, encoding="utf-8").read()
    body = "{\n" + ",\n".join(f'  "{r}": [\n' + ",\n".join("    " + json.dumps(f, ensure_ascii=False) for f in sorted(d[r])) + "\n  ]" for r in REPOS) + "\n}"
    s = re.sub(r"(window\.JGS_SOG = )\{.*?\n\}(;)", lambda m: m.group(1) + body + m.group(2), s, count=1, flags=re.S)
    open(JS, "w", encoding="utf-8", newline="\n").write(s)


def mb(r):
    return sum(os.path.getsize(f) for f in glob.glob(glob.escape(local(r)) + "/*.sog")) / 1e6


def git(r, *a):
    subprocess.run(["git", "-C", local(r), *a], check=True)


def site(n):
    return "_".join(n.split("_")[:2]).lower()


def main(cmd, args):
    d = load()
    if cmd == "list":
        for r in REPOS:
            print(f"{r}: {mb(r):.0f} MB, {len(d[r])} modelů")
        return
    if cmd == "where":
        for n in args:
            r = next((r for r in REPOS if n in d[r]), None)
            print(f"{local(r)}/{n}" if r else f"{n}: není v sogs.js")
        return
    if cmd == "add":
        touched = {}
        for p in args:
            n, size = os.path.basename(p), os.path.getsize(p) / 1e6
            if size > 100:
                sys.exit(f"{n}: {size:.0f} MB, GitHub bere jen do 100 MB")
            old = next((r for r in REPOS if n in d[r]), None)
            order = [old] if old else sorted(REPOS, key=lambda r: (not any(site(f) == site(n) for f in d[r]), mb(r)))
            r = next((r for r in order if mb(r) + size <= MAX_MB), None)
            if not r:
                sys.exit(f"{n}: nevejde se do žádného repozitáře (limit {MAX_MB} MB), je potřeba další")
            shutil.copy2(p, os.path.join(local(r), n))
            if n not in d[r]:
                d[r].append(n)
            touched.setdefault(r, []).append(n)
        save(d)
        for r, ns in touched.items():
            git(r, "add", "--", *ns)
            git(r, "commit", "-q", "-m", "Modely: " + ", ".join(ns) + "\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>")
            git(r, "push", "-q", "origin", "main")
            print(r, ns)
        return
    if cmd == "rm":
        for r in REPOS:
            ns = [n for n in args if n in d[r]]
            if not ns:
                continue
            d[r] = [n for n in d[r] if n not in ns]
            save(d)
            git(r, "rm", "-q", "--", *ns)
            git(r, "commit", "-q", "-m", "Odebráno: " + ", ".join(ns) + "\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>")
            subprocess.run([shutil.which("bash") or r"C:\Program Files\Git\bin\bash.exe", PURGE.replace("\\", "/"), *ns], cwd=local(r), check=True)
        return
    sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "list", sys.argv[2:])
