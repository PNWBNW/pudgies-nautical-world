from ed import R
H='js/hud.js'
R(H,"Lives on ${MAP_NAME[sp.map]}</div>`","Lives ${onMapName(sp.map)}</div>`")
R(H,"away ? ', on ' + MAP_NAME[sp.map] : ''","away ? ', ' + onMapName(sp.map) : ''")
R(H,"'on ' + MAP_NAME[J.map] + ' '","onMapName(J.map) + ' '")
R(H,"Lives on ${MAP_NAME[sp.map]}</span>`","Lives ${onMapName(sp.map)}</span>`")
R(H,"'in ' + z.where} on ${MAP_NAME[sp.map]}, ","'in ' + z.where} ${onMapName(sp.map)}, ")
R(H,"that you have not caught yet.`}","that you have not ${sp.tagOnly ? 'met' : 'caught'} yet.`}")
R(H,"<b>How to catch it</b>","<b>How to ${sp.tagOnly ? 'tag' : 'catch'} it</b>")
R(H,"renderTabs(); renderList(); el.jscroll.scrollTop = 0; el.jtabs.scrollLeft = x; moreTabs(); }","""renderTabs(); renderList(); el.jscroll.scrollTop = 0; el.jtabs.scrollLeft = x;
      const on = el.jtabs.querySelector('.on'), a = on?.getBoundingClientRect(), b = el.jtabs.getBoundingClientRect();   // (the tab you chose comes all the way into view)
      if (on) el.jtabs.scrollLeft += a.right > b.right - 30 ? a.right - b.right + 30 : a.left < b.left ? a.left - b.left - 8 : 0;
      moreTabs(); }""")
R(H,"      setTimeout(() => t.remove(), 1500);\n","""      // long enough to be read: a second and a half, and more for each letter past the first few (style.css: it fades out at --t)
      const life = Math.min(9, 1.5 + Math.max(0, t.textContent.length - 14) * 0.075);
      t.style.setProperty('--t', (life - 0.4).toFixed(2) + 's');
      setTimeout(() => t.remove(), life * 1000);
""")
S='style.css'
R(S,"  animation: toast 1.5s ease-out forwards; display: flex;","  animation: toast 0.3s ease-out, toast-out 0.4s ease-in var(--t, 1.1s) forwards; display: flex;")
R(S,"@keyframes toast { 0% { transform: translateY(14px) scale(0.7); opacity: 0; } 12% { transform: translateY(0) scale(1.08); opacity: 1; } 20% { transform: scale(1); } 75% { opacity: 1; } 100% { transform: translateY(-26px); opacity: 0; } }",
"@keyframes toast { 0% { transform: translateY(14px) scale(0.7); opacity: 0; } 60% { transform: translateY(0) scale(1.08); opacity: 1; } 100% { transform: scale(1); } }\n@keyframes toast-out { to { transform: translateY(-26px); opacity: 0; } }")
