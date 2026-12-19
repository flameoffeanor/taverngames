#!/usr/bin/env python3
"""YouTube kanalının son 3 videosunu (RSS) ana sayfadaki <!--YT--> ... <!--/YT--> arasına yazar.
Video yoksa yalnızca kanal bağlantısı kalır. GitHub Action günde birkaç kez çalıştırır."""
import html, re, urllib.request, xml.etree.ElementTree as ET
KANAL_ID = 'UCgTLB6hbMg8_tWLuuREn1MQ'
KANAL = 'https://www.youtube.com/@TavernGamesClub'
PAGE = 'index.html'
NS = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}

raw = urllib.request.urlopen(f'https://www.youtube.com/feeds/videos.xml?channel_id={KANAL_ID}', timeout=30).read()
vids = []
for e in ET.fromstring(raw).findall('a:entry', NS)[:3]:
    vid = e.findtext('yt:videoId', '', NS).strip()
    ad = e.findtext('a:title', '', NS).strip()
    if re.fullmatch(r'[\w-]{6,20}', vid): vids.append((vid, ad))

h = lambda s: html.escape(s, quote=True)
bas = (f'<div class="yt-bas"><span>Oyun anlatımları YouTube\'da</span>'
       f'<a href="{KANAL}" target="_blank" rel="noopener">Kanala git</a></div>')
if vids:
    kartlar = ''.join(
        f'<a class="yt-v" href="https://www.youtube.com/watch?v={v}" target="_blank" rel="noopener">'
        f'<img src="https://i.ytimg.com/vi/{v}/mqdefault.jpg" alt="" loading="lazy" width="320" height="180">'
        f'<span>{h(t)}</span></a>' for v, t in vids)
    ic = f'<div class="yt">{bas}<div class="yt-liste">{kartlar}</div></div>'
else:
    ic = f'<div class="yt bos">{bas}</div>'

s = open(PAGE, encoding='utf-8').read()
yeni = re.sub(r'<!--YT-->.*?<!--/YT-->', lambda m: f'<!--YT-->{ic}<!--/YT-->', s, count=1, flags=re.S)
if yeni == s: print('Değişiklik yok')
else:
    open(PAGE, 'w', encoding='utf-8', newline='').write(yeni); print(f'{len(vids)} video yazıldı')
