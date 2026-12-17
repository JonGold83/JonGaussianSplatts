---
name: git-purge
description: Trvalé odstranění velkých souborů (SOG, náhledy, dlaždice) z historie gitu v repu JonGaussianSplatts a force-push na GitHub – při odebrání nebo nahrazení modelu. Bez ptaní (schváleno uživatelem). Použij vždy, když se SOG maže nebo nahrazuje novější verzí.
---

# Vyčištění souboru z historie gitu

SOG leží v Cloudflare R2 (ne v gitu): mazat přes `python -I .claude/skills/splat-publish/scripts/sog-store.py rm <soubor>` – purge historie se u nich už nedělá. Níže = náhledy a další soubory v hlavním repu.

Odebrané/nahrazené SOG a jejich náhledy mažou i z historie – bez ptaní.

## Postup
```
bash .claude/skills/git-purge/scripts/purge.sh "Stary_SOG.sog" "thumbs/Stary_SOG.jpg" [...]
```
Skript:
1. ověří čistý pracovní strom (neschválené rozpracované změny nejdřív `git stash`, po purge `git stash pop`),
2. najde první commit, který některou cestu přidal (`git log --diff-filter=A`),
3. přepíše historii od jeho rodiče (`filter-branch --index-filter 'git rm --cached --ignore-unmatch …' --prune-empty`),
4. smaže `refs/original`, pushne `--force-with-lease=main:<sha z git ls-remote>` (lease vždy ze skutečného stavu GitHubu, ne z lokálního main),
5. `reflog expire --expire=now --all` + `gc --prune=now` a vypíše, jestli objekty opravdu zmizely.

## Pořadí při nahrazení verze
1. nový soubor zkopírovat, starý `git rm`, upravit index.html + history.json, commit,
2. `purge.sh` se starými cestami,
3. teprve pak náhled nové verze (soubor musí být na Pages) a jeho commit.

## Pozor
- Purge přepíše hashe všech commitů od přidání souboru – v hlášení uživateli uveď nové hashe.
- Stash drží odkazy na staré commity → objekty zmizí až po `stash pop`/`drop` a dalším `gc`.
- `git rev-list --all --objects | grep <název>` = kontrola, že nic nezůstalo (stejný obsah pod jiným názvem, např. shodné settings, je v pořádku).
