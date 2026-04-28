with open('src/Profile.jsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

def fix_line(idx, content):
    ending = '\r\n' if lines[idx].endswith('\r\n') else '\n'
    lines[idx] = content + ending

# Fix p tag closing at line 351 (missing </p>)
fix_line(350, "          <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#666', lineHeight: '1.4', wordBreak: 'keep-all' }}>")
fix_line(351, "            기록을 안전하게 보관하고 싶다면<br/>소셜 계정에 연동해 주세요 🐾")
# insert </p> before line 352
lines.insert(352, "          </p>\r\n")

# Now line numbers shifted by 1
# Fix Google button text (was line 359, now 360)
fix_line(360, "              Google 연동")
# Fix Apple button text (was line 367, now 368)  
fix_line(368, "               Apple 연동")

with open('src/Profile.jsx', 'w', encoding='utf-8') as f:
    f.writelines(lines)

print("Done - fixed p tag closing and button texts")
