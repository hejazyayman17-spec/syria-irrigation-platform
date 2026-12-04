"""New-year case: the new year has data but no complete ET0 day yet.  python3 tests/test_nasa_index.py"""
import json, os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import nasa_power_sync as n

n.OUT = tempfile.mkdtemp()
cells = [(35.0, 36.875), (35.0, 37.5)]


def sync(day, solar):
    data = {p: {c: {day: solar if p == 'ALLSKY_SFC_SW_DWN' else 10.0} for c in cells} for p in n.PARAMS}
    n.merge_and_compute(data, {c: 300 for c in cells}, {})
    n.write_latest()
    return (json.load(open(os.path.join(n.OUT, 'index.json'))), json.load(open(os.path.join(n.OUT, 'latest.json'))))


sync('20261231', 10.0)
index, latest = sync('20270101', None)          # solar radiation not published yet
assert index['years'] == [2026, 2027], index
assert index['last_date'] == '20270101' and index['complete_et0_date'] == '20261231', index
assert latest['date'] == '20261231' and latest['last_any_date'] == '20270101', latest['date']
index, latest = sync('20270101', 10.0)          # a few days later it arrives
assert index['complete_et0_date'] == latest['date'] == '20270101', index
print('PASS  NASA index across the new year')
