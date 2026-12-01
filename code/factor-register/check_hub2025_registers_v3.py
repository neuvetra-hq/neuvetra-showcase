"""Second, independent reader for the CALC-10 v3 registers: checks every Hub-cited value against the workbook's own XML.

Usage: python3 -I tools/method-reference/check_hub2025_registers_v3.py <epa-factors-hub-2025.xlsx> <method-reference folder>

It shares no code with build_hub2025_registers_v3.py and does not use openpyxl: the workbook is opened as the zip of XML it
is (standard library only; the sheet and shared strings are parsed with xml.etree, nothing in the file is executed). Checks:
  1. the workbook is the Hub 2025 file (SHA-256 and size); the two current registers are byte-identical to their approved digests;
  2. each v3 register starts with the current register's entries, unchanged and in order, with the same constants, schema and
     source, and its method text starts with the current method text;
  3. every v3 entry that cites the Hub workbook: the stored number in its value cell is the same binary double as the register
     value, and the register value is its shortest round-trip decimal; its first label cell holds the label (Table 4 and 5:
     class/category and fuel, Table 5 category with any footnote letter removed; Table 11: designation or formula), its
     composition equals the printed cell and sums to exactly 100%; the Table 7 efficiency equals the note's percentage / 100;
  4. the provenance file lists every entry, in order, with the same value and cell, the stored number text of that cell and
     the register's SHA-256 and length.
Last line: MATCH (exit 0), DIFFERENCES (exit 1) or STOP (exit 2).
"""
import hashlib
import io
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from decimal import Decimal
from pathlib import Path

HUB_SHA, HUB_BYTES = '43afb91d79b2ae765b3a447549d9e1021a144a407cec5eb804be9fcf69a668a7', 1014275
PAIRS = (('verified-factor-register-2025.json', 'f5351cd375a54072c03061dc3fab6740bed1cf78e05db9de575dca7f2d5c0c02', 'verified-factor-register-2025-v3.json'),
         ('verified-electricity-register-egrid2023-greene2025.json', '4873b8c08dbab395336a2273501724118661cf505ad19fa48a6f625661e3a14d',
          'verified-electricity-register-egrid2023-greene2025-v3.json'))
M = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'


class Stop(Exception):
    pass


def read_cells(xlsx: bytes):
    """Returns ({cell: stored number text}, {cell: text}) for the workbook's only sheet."""
    with zipfile.ZipFile(io.BytesIO(xlsx)) as z:
        shared = [''.join(t.text or '' for t in si.iter(M + 't')) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).iter(M + 'si')]
        sheet = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    numbers, texts = {}, {}
    for c in sheet.iter(M + 'c'):
        v, kind, ref = c.find(M + 'v'), c.get('t'), c.get('r')
        if kind == 'inlineStr':
            texts[ref] = ''.join(t.text or '' for t in c.iter(M + 't'))
        elif v is None:
            continue
        elif kind == 's':
            texts[ref] = shared[int(v.text)]
        elif kind in (None, 'n'):
            numbers[ref] = v.text
    return numbers, texts


def shortest(stored: str) -> str:
    t = format(Decimal(repr(float(stored))), 'f')
    return t.rstrip('0').rstrip('.') if '.' in t else t


def check(hub_path: str, folder: str):
    problems = []
    data = Path(hub_path).read_bytes()
    if len(data) != HUB_BYTES or hashlib.sha256(data).hexdigest() != HUB_SHA:
        raise Stop('not the Hub 2025 workbook')
    numbers, texts = read_cells(data)
    t = lambda ref: texts.get(ref, '').strip()
    folder, counted = Path(folder), 0
    for old_name, old_sha, new_name in PAIRS:
        old_bytes = (folder / old_name).read_bytes()
        if hashlib.sha256(old_bytes).hexdigest() != old_sha:
            raise Stop(f'{old_name} is not byte-identical to its approved digest')
        new_bytes = (folder / new_name).read_bytes()
        old, new = json.loads(old_bytes), json.loads(new_bytes)
        n = len(old['entries'])
        for key in ('schema', 'source'):
            if new[key] != old[key]:
                problems.append(f'{new_name}: {key} differs from {old_name}')
        # CALC-1 (F-5): the current constants first, unchanged; the only additions are the gas-volume unit definitions.
        added = {c['id']: c['value'] for c in new['constants'][len(old['constants']):]}
        if new['constants'][:len(old['constants'])] != old['constants'] or any(added.get(k, v) != v for k, v in (('scf_per_ccf', '100'), ('scf_per_mcf', '1000'))) or set(added) - {'scf_per_ccf', 'scf_per_mcf'}:
            problems.append(f'{new_name}: constants differ from {old_name} beyond the two gas-volume unit definitions')
        if new['entries'][:n] != old['entries']:
            problems.append(f'{new_name}: the first {n} entries are not {old_name} unchanged')
        if not new['method'].startswith(old['method']):
            problems.append(f'{new_name}: method text does not keep the current text')
        default = new['source']['sha256']
        for e in new['entries']:
            if e.get('sourceSha256', default) != HUB_SHA:
                continue
            counted += 1
            ref, value, eid = e['valueCell'], e['value'], e['id']
            if eid.endswith('.thermal_efficiency'):
                found = re.findall(r'([0-9]+) percent thermal efficiency', t(ref))
                if len(found) != 1 or Decimal(found[0]) / 100 != Decimal(value):
                    problems.append(f'{eid}: note {ref} does not give {value}')
                continue
            if ref not in numbers:
                problems.append(f'{eid}: {ref} holds no number')
                continue
            if float(numbers[ref]) != float(value) or shortest(numbers[ref]) != value:
                problems.append(f'{eid}: register {value}, cell {ref} stores {numbers[ref]}')
            first = t(e['labelCells'][0]) if e['labelCells'][0] != 'carried' else None
            if eid.startswith(('stationary.', 'mobile_co2.')) or eid.startswith('gwp_ar5.R-') or eid == 'steam_heat_hub2025.co2':
                if first != e['label']:
                    problems.append(f'{eid}: label {e["label"]!r} but {e["labelCells"][0]} reads {first!r}')
            elif eid.startswith('gwp_ar5.'):
                row = ref[1:]
                if e['label'] not in (t('C' + row), t('D' + row).replace('\xa0', '').strip()):
                    problems.append(f'{eid}: label not in C{row}/D{row}')
            elif eid.startswith(('onroad_alt_fuel.', 'nonroad.')):
                cat = first
                m = re.fullmatch(r'(.*[a-z])([A-Z])', cat or '')
                if eid.startswith('nonroad.') and m:
                    cat = m.group(1)
                if e['label'] != f'{cat}, {t("D" + ref[1:])}':
                    problems.append(f'{eid}: label {e["label"]!r} does not match {e["labelCells"][0]}/D{ref[1:]}')
            if 'composition' in e:
                comp_cell = 'E' + ref[1:]
                if e['composition'] != t(comp_cell):
                    problems.append(f'{eid}: composition differs from {comp_cell}')
                shares = [Decimal(re.match(r'\s*([0-9.]+)%', p).group(1)) for p in e['composition'].split(',')]
                if sum(shares) != 100:
                    problems.append(f'{eid}: composition sums to {sum(shares)}%')
        prov = json.loads((folder / new_name.replace('.json', '.provenance.json')).read_bytes())
        if prov['registerSha256'] != hashlib.sha256(new_bytes).hexdigest() or prov['registerBytes'] != len(new_bytes):
            problems.append(f'{new_name}: provenance names other register bytes')
        if [(v['id'], v['value'], v['valueCell']) for v in prov['values']] != [(e['id'], e['value'], e['valueCell']) for e in new['entries']]:
            problems.append(f'{new_name}: provenance does not list every entry in order')
        for v in prov['values']:
            if v['readFromHubInCalc10'] and v['hub']['storedText'] != numbers.get(v['valueCell']):
                problems.append(f'{v["id"]}: provenance stored text differs from the cell')
    return problems, counted


def main(argv):
    if len(argv) != 3:
        print(__doc__)
        return 2
    try:
        problems, counted = check(argv[1], argv[2])
    except (Stop, OSError, ValueError, KeyError) as e:
        print(f'STOP {type(e).__name__}: {e}')
        return 2
    for p in problems:
        print(p)
    print(f'DIFFERENCES {len(problems)}' if problems else f'MATCH {counted} Hub-cited values checked against their cells')
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
