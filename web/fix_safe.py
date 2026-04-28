import re

# Fix Profile.jsx with surrogate-safe reading
with open('src/Profile.jsx', 'rb') as f:
    raw = f.read()

# Decode with surrogate escape to handle bad bytes
content = raw.decode('utf-8', errors='surrogateescape')

# Replace guest banner section (lines 350-371 region)
old_p = (
    "기록을 안전하게 보관하고 싶다면"
)
# The section between <p> and </div> of the guest banner
# Find and fix the broken closing structure
content = content.replace(
    "              Google \u00ef\u00bf\uef00\ub3d9",
    "              Google \uc5f0\ub3d9"
)
content = content.replace(
    "               Apple \u00ef\u00bf\uef00\ub3d9",
    "               Apple \uc5f0\ub3d9"
)

# Also fix Onboarding.jsx line 272 separately
with open('src/Onboarding.jsx', 'rb') as f:
    ob_raw = f.read()

ob_content = ob_raw.decode('utf-8', errors='surrogateescape')
# Fix line 272 title field
ob_content = re.sub(
    r"title: '.*?\\n.*?',",
    "title: '시작하기 🎉\\n간편하게 로그인해주세요',",
    ob_content,
    count=1
)
ob_content = re.sub(
    r"subtitle: '.*?\\n.*?',",
    "subtitle: '데이터를 안전하게 보관하고\\n중단해도 이어서 이용할 수 있어요',",
    ob_content,
    count=1
)

# Write back both files
with open('src/Profile.jsx', 'wb') as f:
    f.write(content.encode('utf-8', errors='surrogateescape'))

with open('src/Onboarding.jsx', 'wb') as f:
    f.write(ob_content.encode('utf-8', errors='surrogateescape'))

print("Done")
