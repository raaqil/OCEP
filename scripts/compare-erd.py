"""Compare the confirmed DBML's columns, indexes and references to an audit snapshot."""
import json
from pathlib import Path
import re
import sys

erd = Path(sys.argv[1]).read_text(encoding='utf-8')
snapshot = json.loads(Path('documentation/database-after.json').read_text(encoding='utf-8'))
actual = snapshot['tables']
enums = {name: re.findall(r'^\s+(\w+)\s*$', body, re.M) for name, body in re.findall(r'^Enum (\w+) \{(.*?)^\}', erd, re.M | re.S)}
comparison = []
index_comparison = []
for table, body in re.findall(r'^Table (\w+) \{(.*?)^\}', erd, re.M | re.S):
    columns = {c['Field']: c for c in actual[table]['columns']}
    for line in body.split('  indexes {')[0].splitlines():
        m = re.match(r'  (\w+)\s+(\w+(?:\(\d+\))?)(.*)', line)
        if not m:
            continue
        col, typ, annotations = m.groups()
        current = columns.get(col)
        comparison.append({'table': table, 'column': col, 'erdType': typ, 'erdEnum': enums.get(typ), 'erdAnnotations': annotations.strip(), 'actual': current, 'nameMatches': current is not None, 'primaryKeyMatches': bool(current and (('pk' in annotations) == (current['Key'] == 'PRI'))), 'autoIncrementMatches': bool(current and (('increment' in annotations) == ('auto_increment' in current['Extra'])))})
    for cols, attributes in re.findall(r'^\s+\(([^)]+)\) \[([^]]+)\]', body, re.M):
        names = [c.strip() for c in cols.split(',')]
        matches = {}
        for index in actual[table]['indexes']:
            matches.setdefault(index['Key_name'], []).append(index)
        found = [k for k, v in matches.items() if [r['Column_name'] for r in sorted(v, key=lambda r: r['Seq_in_index'])] == names and ('unique' not in attributes or v[0]['Non_unique'] == 0)]
        index_comparison.append({'table': table, 'columns': names, 'erdAttributes': attributes, 'matchingActualIndexes': found})
references = re.findall(r'^Ref: (.+)$', erd, re.M)
Path('documentation/erd-column-comparison.json').write_text(json.dumps(comparison, indent=2), encoding='utf-8')
Path('documentation/erd-index-and-reference-comparison.json').write_text(json.dumps({'indexes': index_comparison, 'erdReferences': references, 'actualForeignKeys': snapshot['foreignKeys'], 'actualCreateStatements': {k: v['create'] for k, v in actual.items()}}, indent=2), encoding='utf-8')
print(json.dumps({'columnsCompared': len(comparison), 'missingColumns': [(r['table'], r['column']) for r in comparison if not r['nameMatches']], 'compositeIndexesMissing': [r for r in index_comparison if not r['matchingActualIndexes']], 'referencesListed': len(references)}))
