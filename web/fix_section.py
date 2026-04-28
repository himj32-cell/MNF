with open('src/Profile.jsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_section = [
    "          <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#666', lineHeight: '1.4', wordBreak: 'keep-all' }}>\r\n",
    "            \uae30\ub85d\uc744 \uc548\uc804\ud558\uac8c \ubcf4\uad00\ud558\uace0 \uc2f6\ub2e4\uba74<br/>\uc18c\uc15c \uacc4\uc815\uc5d0 \uc5f0\ub3d9\ud574 \uc8fc\uc138\uc694 \ud83d\udc3e\r\n",
    "          </p>\r\n",
    "          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>\r\n",
    "            <button\r\n",
    "              onClick={() => handleSocialLink('google')}\r\n",
    "              className=\"chip-btn\"\r\n",
    "              style={{ padding: '10px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}\r\n",
    "            >\r\n",
    "              <img src=\"https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg\" width=\"16\" alt=\"google\" />\r\n",
    "              Google \uc5f0\ub3d9\r\n",
    "            </button>\r\n",
    "            <button\r\n",
    "               onClick={() => handleSocialLink('apple')}\r\n",
    "               className=\"chip-btn\"\r\n",
    "               style={{ padding: '10px 14px', fontSize: '13px', background: '#000', color: '#FFF', border: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}\r\n",
    "            >\r\n",
    "               <svg width=\"14\" height=\"14\" viewBox=\"0 0 256 315\" fill=\"white\"><path d=\"M213.803 167.03c.442 47.58 41.74 63.413 42.147 63.615-.35 1.116-6.599 22.563-21.757 44.716-13.104 19.153-26.705 38.235-48.13 38.63-21.05.388-27.82-12.483-51.888-12.483-24.067 0-31.55 12.106-51.48 12.87-21.816.793-37.52-21.164-50.725-40.165-27.022-38.93-47.645-109.917-20.015-157.765C25.432 94.62 50.84 76.535 78.43 76.143c21.04-.388 40.913 14.13 53.793 14.13 12.873 0 37.123-17.513 62.64-14.933 10.686.442 40.67 4.312 59.905 32.483-1.576.967-35.816 20.89-35.452 64.12l-.003.093zM161.735 53.303c11.054-13.434 18.524-32.14 16.48-50.81-16.035.642-35.414 10.684-46.903 24.116-10.312 11.96-19.345 31.026-16.906 49.337 17.92 1.388 36.27-9.213 47.33-22.643z\"/></svg>\r\n",
    "               Apple \uc5f0\ub3d9\r\n",
    "            </button>\r\n",
    "          </div>\r\n",
]

# Replace lines 350-371 (indices 349-370) with new_section
lines[349:371] = new_section

with open('src/Profile.jsx', 'w', encoding='utf-8') as f:
    f.writelines(lines)

print(f"Done. Total lines: {len(lines)}")
