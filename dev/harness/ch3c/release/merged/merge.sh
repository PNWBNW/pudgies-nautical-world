#!/bin/bash
# The release merge, in one command:   bash merge.sh <main build folder> <output folder>
#   output = main build + (sea lane - base) + (slim lane - base), a three-way merge of every file against release/base.
# Stops with exit 1, and leaves the output as it was, on: a conflict with no recorded answer below; a lane that changed or
# deleted a file the main build deleted or changed differently; an output that was edited by hand since the last merge
# (OVERWRITE=1 replaces it anyway); JavaScript that doesn't parse; an input that changed while it was being read.
# Fixes to the merge itself are patches in fixes/*.patch (made with: diff -u a/js/x.js b/js/x.js), put on last, in order.
# Inputs are only ever read. Lanes can be given by hand: BASE= SEA= SLIM= bash merge.sh ...
set -euo pipefail
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); R=$(dirname "$HERE")
[ $# -eq 2 ] || { echo "use: bash merge.sh <main build folder> <output folder>" >&2; exit 2; }
export M_MAIN=$(realpath "$1") M_OUT=$(realpath -m "$2") M_HERE=$HERE
export M_BASE=$(realpath "${BASE:-$R/base}") M_SEA=$(realpath "${SEA:-$R/sea/build}") M_SLIM=$(realpath "${SLIM:-$R/slim/build}")
exec python3 -I - <<'PY'
import hashlib, os, re, shutil, subprocess, sys, tempfile, time
E = os.environ; MAIN, OUT, BASE, SEA, SLIM, HERE = (E['M_' + k] for k in ('MAIN', 'OUT', 'BASE', 'SEA', 'SLIM', 'HERE'))
INPUTS = {'main': MAIN, 'base': BASE, 'sea': SEA, 'slim': SLIM}; STAMP = OUT + '.merge.txt'
def stop(msg): print('\nMERGE STOPPED: ' + msg + '\nNothing was written to ' + OUT, file=sys.stderr); sys.exit(1)
def tree(d):
    out = {}
    for p, ds, fs in os.walk(d, followlinks=True):
        for f in fs: q = os.path.join(p, f); out[os.path.relpath(q, d)] = open(q, 'rb').read()
    return out
sha = lambda b: hashlib.sha256(b).hexdigest()
sums = lambda t: {f: sha(b) for f, b in sorted(t.items())}
one = lambda t: sha(''.join(f'{f} {s}\n' for f, s in sums(t).items()).encode())[:16]

for n, d in INPUTS.items():
    if not os.path.isfile(os.path.join(d, 'js/main.js')): stop(f'{n}: {d} is not a game folder')
    if OUT == d or OUT.startswith(d + '/') or d.startswith(OUT + '/'): stop(f'the output {OUT} is, holds or lies inside the {n} input {d}')
T = {n: tree(d) for n, d in INPUTS.items()}

# ---- the recorded answers: (file, lane) -> f(main's lines, base's lines, the lane's lines) -> lines, or None: not this case
def cast(m, b, l):
    """cowboys.js, the Barnaby and Jinx rows: the main build's rows (derby: true), Jinx as wide as the slim lane made it"""
    J = lambda ls: [x for x in ls if re.match(r"\s*jinx: \{", x)]
    if not (len(J(m)) == len(J(b)) == len(J(l)) == 1): return None
    if any(not re.match(r"\s*(barnaby|jinx): \{", x) and x not in b and x not in l for x in m): return None
    wb, wl = 'wide: 0.88,', 'wide: 0.92,'
    if wb not in J(b)[0] or wl not in J(l)[0] or J(m)[0].count(wb) != 1: return None
    # what the lane changed here must be that one number, its comment, and the lines about Jinx's spurs right under it
    if [x for x in l if x not in b and not x.startswith('    extras(') and x not in J(l)]: return None
    note = '// lean' + J(l)[0].split('// lean', 1)[1] if '// lean' in J(l)[0] else None
    out = []
    for x in m:
        if x is J(m)[0]: x = x.replace(wb, wl); x = x.split('// lean')[0] + note if note and '// lean' in x else x
        elif x.startswith('    extras('):
            e = [y for y in l if y.startswith('    extras(')]
            if x not in b or len(e) != 1: return None
            x = e[0]
        out.append(x)
    return out
def parts(m, b, l):
    """chapter3.js PART_FILES: everybody's rows, the sea lane's `life` last"""
    row = re.compile(r"\s*\w+: \['\./\w+\.js', '\w+'\],")
    if b or len(l) != 1 or not re.match(r"\s*life: ", l[0]) or not all(row.match(x) for x in m): return None
    return m + l
ANSWERS = {('js/cowboys.js', 'slim'): [cast], ('js/chapter3.js', 'sea'): [parts]}

def merge(f, mine, base, lane, who, said):
    with tempfile.TemporaryDirectory() as t:
        for n, b in (('m', mine), ('b', base), ('l', lane)): open(f'{t}/{n}', 'wb').write(b)
        r = subprocess.run(['git', 'merge-file', '-p', '--diff3', '-L', 'MAIN', '-L', 'BASE', '-L', who.upper(), 'm', 'b', 'l'], cwd=t, capture_output=True)
    if r.returncode < 0 or r.returncode > 127: stop(f'{f}: git merge-file: {r.stderr.decode().strip()}')
    if r.returncode == 0: return r.stdout
    out, side, hunk = [], None, None
    for x in r.stdout.decode().splitlines(keepends=True):
        s = x.rstrip('\n')
        if s == '<<<<<<< MAIN': side, hunk = 0, ([], [], [])
        elif side is not None and s == '||||||| BASE': side = 1
        elif side is not None and s == '=======': side = 2
        elif side is not None and s == '>>>>>>> ' + who.upper():
            for a in ANSWERS.get((f, who), []):
                got = a(*hunk)
                if got is not None: said.append(f'{f}: recorded answer "{a.__name__}": {a.__doc__}'); out += got; break
            else: stop(f'{f}: a conflict between the main build and the {who} lane with no recorded answer:\n--- main\n{"".join(hunk[0])}--- base\n{"".join(hunk[1])}--- {who}\n{"".join(hunk[2])}')
            side = None
        elif side is None: out.append(x)
        else: hunk[side].append(x)
    return ''.join(out).encode()

cur, said = dict(T['main']), []
for who in ('sea', 'slim'):
    L, B = T[who], T['base']
    for f in sorted(set(L) | set(B)):
        l, b, m = L.get(f), B.get(f), cur.get(f)
        if l == b or m == l: continue                      # the lane didn't touch it, or both did the same
        if m == b:                                         # only the lane touched it
            if l is None: cur.pop(f); said.append(f'{f}: deleted ({who})')
            else: cur[f] = l; said.append(f'{f}: {"new" if b is None else "whole"}, from {who}')
            continue
        if l is None or b is None or m is None: stop(f'{f}: added, changed or deleted differently by the main build and the {who} lane')
        if b'\0' in l or b'\0' in m: stop(f'{f}: not text, and both the main build and the {who} lane changed it')
        cur[f] = merge(f, m, b, l, who, said); said.append(f'{f}: merged with {who}')

tmp = tempfile.mkdtemp(prefix='.merge-', dir=os.path.dirname(OUT) if os.path.isdir(os.path.dirname(OUT)) else None)
try:
    B = os.path.join(tmp, 'build')
    for f, b in cur.items(): q = os.path.join(B, f); os.makedirs(os.path.dirname(q), exist_ok=True); open(q, 'wb').write(b)
    fx = os.path.join(HERE, 'fixes')
    for p in sorted(os.listdir(fx)) if os.path.isdir(fx) else []:
        if not p.endswith('.patch'): continue
        r = subprocess.run(['patch', '-p1', '--fuzz=0', '--no-backup-if-mismatch', '-i', os.path.join(fx, p)], cwd=B, capture_output=True, text=True)
        if r.returncode: stop(f'fixes/{p} no longer goes on:\n{r.stdout}{r.stderr}')
        said.append(f'fixes/{p}: put on')
    new = tree(B)
    # what must hold, whatever moved
    for f, b in new.items():
        if f.endswith(('.js', '.css', '.html')) and not f.startswith('vendor') and re.search(rb'^(<{7} |>{7} |\|{7} )', b, re.M): stop(f'{f}: conflict markers left')
        if f.startswith('js/') and f.endswith('.js'):
            q = os.path.join(tmp, 'c.mjs'); open(q, 'wb').write(b)
            r = subprocess.run(['node', '--check', q], capture_output=True, text=True)
            if r.returncode: stop(f'{f}: does not parse:\n{r.stderr}')
    ch3 = new['js/chapter3.js'].decode(); pf = re.search(r'PART_FILES\s*=\s*\{(.*?)\n\};', ch3, re.S)
    rows = re.findall(r"^\s*(\w+): \['\./(\w+\.js)', '(\w+)'\]", pf.group(1), re.M) if pf else []
    if not rows or rows[-1][0] != 'life': stop(f'chapter3.js: `life` must be the last row of PART_FILES (rows: {[r[0] for r in rows]})')
    mr = re.findall(r"^\s*(\w+): \['\./(\w+\.js)'", T['main']['js/chapter3.js'].decode(), re.M)
    if [r[0] for r in rows[:-1]] != [r[0] for r in mr]: stop('chapter3.js: PART_FILES lost or moved a row of the main build')
    for n, file, fn in rows:
        if 'js/' + file not in new: stop(f'chapter3.js: part {n}: no js/{file}')
    if ch3.find('fish.setFolk') < ch3.find('C.parts[') : stop('chapter3.js: setFolk comes before the parts are made')
    cw = new['js/cowboys.js'].decode()
    if not re.search(r"^\s*jinx: \{.*wide: 0\.92,.*derby: true", cw, re.M): stop('cowboys.js: the Jinx row is not wide 0.92 with derby: true')
    for n, d in INPUTS.items():
        if one(tree(d)) != one(T[n]): stop(f'the {n} input changed while it was being merged: run it again when nobody is editing it')
    if os.path.isdir(OUT) and os.listdir(OUT) and not E.get('OVERWRITE'):
        was = dict(reversed(x.rstrip('\n').split('  ', 1)) for x in open(STAMP) if re.match(r'^[0-9a-f]{64}  ', x)) if os.path.exists(STAMP) else {}
        now = sums(tree(OUT)); diff = sorted(f for f in set(was) | set(now) if was.get(f) != now.get(f))
        if diff: stop(f'the output was changed since the last merge ({", ".join(diff[:12])}). Make those changes fixes/*.patch or give another folder; OVERWRITE=1 throws them away')
    if os.path.isdir(OUT): shutil.rmtree(OUT)
    os.rename(B, OUT)
    with open(STAMP, 'w') as s:
        s.write(f'merged {time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime())}\n')
        for n, d in INPUTS.items(): s.write(f'{n:5}{one(T[n])}  {d}\n')
        s.write('\n' + '\n'.join(said) + '\n\n' + ''.join(f'{h}  {f}\n' for f, h in sums(new).items()))
finally: shutil.rmtree(tmp, ignore_errors=True)
print(open(STAMP).read().split('\n\n' )[0]); print('\n'.join(said)); print(f'\nMERGED: {OUT} ({len(new)} files, {one(new)}); notes and checksums in {STAMP}')
PY
