import re

with open('src/Profile.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix broken Korean - replace bad byte sequences
replacements = [
    ('고양\uFFFD\uFFFD', '고양이'),
    ('\uFFFD\uFFFD파\uFFFD\uFFFD', '실내'),
    ('마이\uFFFD\uFFFD이지', '마이페이지'),
    ('추억 보\uFFFD\uFFFD\uFFFD\uFFFD', '추억 보관함'),
    ("'?\uB2E4\uFFFD\uFFFD'", "'예'"),
    ("'?\uACC4\uFFFD\uFFFD?'", "'아니요'"),
]

# Find and replace specific bad patterns we can identify from the build errors
# Profile.jsx:321 col 34 - broken ternary with pet names
# Profile.jsx:783 - unterminated string
# Profile.jsx:851, 867 - unterminated strings in select options

lines = content.split('\n')
new_lines = []
for i, line in enumerate(lines):
    n = i + 1
    # Fix line 321 area - stat labels
    if n == 329 and 'label=' in line:
        line = line.replace("label=\"좋아\uFFFD\uFFFD\"", 'label="좋아요"')
    if n == 330 and 'label=' in line:
        line = line.replace("label=\"조회\uFFFD\uFFFD\"", 'label="조회수"')
    # Fix broken strings with ?? patterns
    line = line.replace("'?파\uFFFD\uFFFD'", "'실내'")
    line = line.replace("'?\uFFFD'", "'예'")
    line = line.replace("'?\uFFFD\uFFFD'", "'아니요'")
    new_lines.append(line)

content = '\n'.join(new_lines)

with open('src/Profile.jsx', 'w', encoding='utf-8') as f:
    f.write(content)

print('Done')
