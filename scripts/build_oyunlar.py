# Quiz Night oyun listesi ve "nasıl oynanır" sayfalarını üretir.
# Oyun eklemek / çıkarmak / metin değiştirmek için OYUNLAR listesini düzenle, sonra:
#   python scripts/build_oyunlar.py
# Şimdilik gizli (Burak, 15 Aralık 2026): sitede bağlantı yok, sitemap'te yok, sayfalar noindex.
# Oyunlar belirlenince yeniden açılacak.
# Çıktı: quiz/oyunlar/index.html ve quiz/oyunlar/<slug>/index.html
import html, json, os, re, shutil

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'quiz', 'oyunlar')
V = '20261214'

OYUNLAR = [
 dict(slug='quiz', ad='Quiz', renk='#b48be0', ikon='quiz', tur='Bilgi',
  kisa='Soru büyük ekranda, cevap telefonda. Her sorudan sonra sıralama canlı değişir.',
  etiket=['Telefon', 'Büyük ekran'],
  lead='Klasik pub quiz’i: dört şıklı sorular, süre ve canlı sıralama. Moderatör soruyu okur, takımınız telefondan şıkkı seçer. Cevap açılınca hangi şıkkı kaç takımın seçtiği de ekranda görünür.',
  bilgi=['Takımlarla', 'Takım başına 1 telefon', 'Büyük ekran', '10-15 soru, ~20 dk'],
  adim=[('Katılın', 'Ekrandaki QR’ı okutun, oda kodunu ve takım adını yazın.'),
        ('Soruyu dinleyin', 'Moderatör soruyu okur; soru ve şıklar büyük ekranda da görünür.'),
        ('Şıkkı seçin', 'Süre başlayınca takımınızın telefonundan bir şık seçin. Süre bitene kadar değiştirebilirsiniz.'),
        ('Sonucu görün', 'Doğru cevap açılır, puanlar işlenir, sıralama güncellenir.')],
  puan=[('Doğru cevap', '10'), ('Yanlış ya da boş', '0')],
  baslik_puan='Her soru yeni bir şans',
  ornek=('Satrançta hangi taş yalnızca çapraz hareket eder?', 'Fil')),
 dict(slug='dogru-mu-yanlis-mi', ad='Doğru mu, Yanlış mı?', renk='#4fb3a9', ikon='dy', tur='Bilgi',
  kisa='Ekrandaki iddia doğru mu? İki düğme, birkaç saniye, bolca şaşkınlık.',
  etiket=['Telefon', 'Büyük ekran'],
  lead='Ekrana bir iddia gelir: kimi şaşırtıcı, kimi tamamen uydurma. Takımınız birkaç saniye içinde Doğru ya da Yanlış’a basar. Cevap açılınca kısa bir açıklama da gelir.',
  bilgi=['Takımlarla', 'Takım başına 1 telefon', 'Büyük ekran', '10-15 iddia, ~10 dk'],
  adim=[('Katılın', 'Ekrandaki QR’ı okutun, oda kodunu ve takım adını yazın.'),
        ('İddiayı okuyun', 'İddia büyük ekranda ve telefonunuzda görünür.'),
        ('Karar verin', 'Süre bitmeden Doğru ya da Yanlış’a basın. Fikrinizi değiştirebilirsiniz.'),
        ('Açıklamayı görün', 'Doğru cevap ve kısa açıklaması ekranda açılır.')],
  puan=[('Doğru tahmin', '10'), ('Yanlış ya da boş', '0')],
  baslik_puan='Hızlı karar, net puan',
  ornek=('Ahtapotların üç kalbi vardır.', 'Doğru')),
 dict(slug='anket-avi', ad='Anket Avı', renk='#e0b25a', ikon='anket', tur='Tahmin',
  kisa='Yüz kişiye sorduk, en çok verilen cevapları bulun. Tablo açıldıkça puan gelir.',
  etiket=['Telefon', 'Büyük ekran'],
  lead='Yüz kişiye bir soru sorduk ve cevapları sıraladık. Takımınızla en çok verilen cevapları tahmin edin; büyük ekrandaki tablo açıldıkça puan gelir.',
  bilgi=['Takımlarla', 'Takım başına 1 telefon', 'Büyük ekran', '5-8 soru, ~20 dk'],
  adim=[('Soruyu görün', 'Soru büyük ekrana gelir, cevap tablosu kapalıdır.'),
        ('Tahmin edin', 'Sırası gelen takım bir cevap söyler ya da telefondan yazar.'),
        ('Tablo açılsın', 'Cevap tabloda varsa kutusu açılır; kaç kişi o cevabı verdiyse o kadar puan.'),
        ('Üç hatada sıra değişir', 'Üç yanlıştan sonra söz diğer takıma geçer; tabloyu onlar tamamlamaya çalışır.')],
  puan=[('Tablodaki cevap', 'kişi sayısı'), ('Tabloda olmayan cevap', '0')],
  baslik_puan='Herkesin aklına ilk ne geliyor?',
  ornek=('Sabah işe gelmeden önce yapılan ilk şey?', 'Kahve içmek (34 kişi)')),
 dict(slug='gorselden-atasozu', ad='Görselden Atasözü', renk='#e27d4f', ikon='gorsel', tur='Kelime',
  kisa='Ekrandaki resim hangi atasözünü ya da deyimi anlatıyor? İlk doğru yazan ekstra puan alır.',
  etiket=['Telefon', 'Büyük ekran'],
  lead='Büyük ekrana bir resim gelir. Resim bir atasözünü ya da deyimi anlatıyor; takımınızla çözüp cevabı telefondan yazın. Ne kadar hızlı, o kadar çok puan.',
  bilgi=['Takımlarla', 'Takım başına 1 telefon', 'Büyük ekran', '8-12 görsel, ~20 dk'],
  adim=[('Katılın', 'Ekrandaki QR’ı okutun, oda kodunu ve takım adını yazın.'),
        ('Görsele bakın', 'Moderatör görseli büyük ekranda açar ve süreyi başlatır.'),
        ('Cevabı yazın', 'Takımınızın telefonundan atasözünü ya da deyimi yazın. Küçük yazım hataları sorun değil.'),
        ('Sonucu görün', 'Süre bitince doğru cevap ve bilen takımlar ekranda açılır.')],
  puan=[('Doğru cevap', '10'), ('İlk doğru yazan takım', '+5'), ('Yanlış cevap', '0')],
  baslik_puan='Hız da önemli',
  ornek=('Damlalar bir göle dökülüyor', 'Damlaya damlaya göl olur')),
 dict(slug='gorselden-sarki', ad='Görselden Şarkı', renk='#e27d4f', ikon='sarki', tur='Müzik',
  kisa='Resimlerle anlatılan şarkıyı bulun. Şarkıcısını da bilen ekstra puan alır.',
  etiket=['Telefon', 'Büyük ekran'],
  lead='Ekrandaki resimler bir şarkının adını ya da bir sözünü anlatıyor. Takımınızla şarkıyı bulun ve telefondan yazın; şarkıcısını da bilirseniz ekstra puan.',
  bilgi=['Takımlarla', 'Takım başına 1 telefon', 'Büyük ekran', '8-12 şarkı, ~20 dk'],
  adim=[('Görsele bakın', 'Moderatör resimleri büyük ekranda açar, süre başlar.'),
        ('Şarkıyı bulun', 'Resimlerin anlattığı şarkıyı takımınızla çözün.'),
        ('Cevabı yazın', 'Şarkının adını, biliyorsanız şarkıcısını telefondan yazın.'),
        ('Şarkı çalsın', 'Cevap açılınca şarkıdan kısa bir bölüm çalar, puanlar işlenir.')],
  puan=[('Şarkının adı', '10'), ('Şarkıcısı da doğru', '+5'), ('Yanlış cevap', '0')],
  baslik_puan='Kulakla değil gözle',
  ornek=('Bir kalp ve bir yağmur bulutu', 'Şarkının adı ekranda açılır')),
 dict(slug='tersten-sarki', ad='Tersten Şarkı', renk='#5aaef0', ikon='ters', tur='Müzik',
  kisa='Şarkı tersten çalıyor. Tanıdın mı? Buzzer’a ilk basan söyler.',
  etiket=['Buzzer', 'Ses'],
  lead='Bilinen bir şarkının bir bölümü tersten çalınır. Tanıyan takım telefonundaki büyük düğmeye basar; ilk basan cevap hakkını alır. Kimin önce bastığı milisaniyesiyle ekranda görünür.',
  bilgi=['Takımlarla', 'Telefon buzzer olur', 'Hoparlör', '10-15 şarkı, ~15 dk'],
  adim=[('Dinleyin', 'Moderatör şarkıyı tersten çalar.'),
        ('Basın', 'Tanıdığınız anda telefondaki BİLDİM düğmesine basın.'),
        ('Söyleyin', 'İlk basan takım şarkının adını söyler.'),
        ('Düz çalsın', 'Doğruysa şarkı bir de düz çalar; yanlışsa hak sıradaki takıma geçer.')],
  puan=[('Doğru cevap', '10'), ('Yanlış cevap', 'hak geçer')],
  baslik_puan='Parmaklar düğmede',
  ornek=('Şarkı tersten çalıyor', 'İlk basan: 0,214 sn')),
 dict(slug='kulaklik-dudak-okuma', ad='Kulaklık ve Dudak Okuma', renk='#d58be0', ikon='dudak', tur='Sahne',
  kisa='Kulağında yüksek sesli müzik, karşında cümleyi söyleyen takım arkadaşın.',
  etiket=['Sahne', 'Süreli'],
  lead='Bir oyuncunun kulağında yüksek sesle müzik çalan bir kulaklık var. Takım arkadaşı ekrandaki cümleyi söyler; kulaklıklı oyuncu dudaklardan okuyup tahmin eder. Gecenin en çok güldüren oyunu.',
  bilgi=['Takımdan 2 kişi', 'Kulaklık bizden', 'Süreli', 'Tur başına 1 dk'],
  adim=[('Takımı seçin', 'Takımınızdan biri kulaklığı takar, diğeri cümleyi söyler.'),
        ('Cümleyi görün', 'Cümle yalnızca söyleyen oyuncuya ve izleyenlere görünür.'),
        ('Dudak okuyun', 'Kulaklıklı oyuncu cümleyi tahmin eder. Süre işler.'),
        ('Sıradaki', 'Süre bitene kadar ne kadar çok cümle, o kadar çok puan.')],
  puan=[('Doğru tahmin edilen cümle', '10'), ('Süre', '60 sn')],
  baslik_puan='Gülmeden dayanın',
  ornek=('Kulaklıkta müzik, karşıda fısıltı', '“Yarın sabah erken kalkacağım”')),
 dict(slug='yasak-kelimeler', ad='Yasak Kelimeler', renk='#e04a6f', ikon='tabu', tur='Kelime',
  kisa='Kelimeyi anlat ama yasaklı kelimeleri kullanmadan. Karşı takım seni izliyor.',
  etiket=['Kart', 'Süreli'],
  lead='Telefonundaki kelimeyi takımına anlat; ama kartta yazan yasaklı kelimeleri kullanmadan. Süre dolmadan ne kadar çok kelime anlatırsan, takımın o kadar çok puan alır.',
  bilgi=['Takımlarla', 'Anlatana kart telefonda', 'Süreli', 'Tur başına 1 dk'],
  adim=[('Anlatıcı seçin', 'Takımınızdan biri anlatıcı olur; kart onun telefonunda görünür.'),
        ('Anlatın', 'Kelimeyi, yasaklı kelimeleri söylemeden anlatın.'),
        ('Kontrol', 'Karşı takımdan biri yasaklı kelime söylenirse işaretler.'),
        ('Sıradaki kart', 'Doğru, pas ya da yasak: kart değişir, süre bitene kadar devam.')],
  puan=[('Bilinen kelime', '10'), ('Yasaklı kelime söylendi', '-5'), ('Pas', '0')],
  baslik_puan='Diline dikkat',
  ornek=('Martı', 'Yasak: kuş, deniz, simit, vapur, uçmak')),
 dict(slug='aramizda-kim', ad='Aramızda Kim?', renk='#e04a3f', ikon='kim', tur='Blöf', yakinda=True,
  kisa='Herkes aynı kelimeyi biliyor, biri hariç. Konuşun, sorgulayın, yabancıyı bulun.',
  etiket=['Gizli rol', 'Oylama'],
  lead='Herkesin telefonuna gizli bir kelime gelir; biri hariç. Kelimeyi söylemeden onu bildiğinizi gösterin, aranızdaki yabancıyı oylamayla bulun. Yabancı da kelimeyi tahmin ederse kazanır.',
  bilgi=['Takımlarla ya da herkes tek', 'Kişi başına 1 telefon', 'Oylama', '~15 dk'],
  adim=[('Kelimeye bakın', 'Telefonunuzu basılı tutunca gizli kelime görünür; bırakınca kapanır.'),
        ('Sırayla ipucu', 'Herkes kelimeyi söylemeden tek bir ipucu verir.'),
        ('Tartışın', 'Kim kelimeyi bilmiyor gibi duruyor? Sorgulayın.'),
        ('Oylayın', 'Telefondan oy verin. Yabancı bulunursa köylüler, bulunmazsa yabancı kazanır.')],
  puan=[('Yabancı bulundu', 'köylülere 10'), ('Yabancı kaçtı', 'yabancıya 20')],
  baslik_puan='Blöf ve sezgi',
  ornek=('Gizli kelimen', 'Kütüphane')),
]

IK = {
 'quiz':'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.9"/><path d="M12 17h.01"/>',
 'dy':'<path d="M4 12.5l4 4 6-8"/><path d="M15 15l5 5M20 15l-5 5"/>',
 'anket':'<path d="M5 20V10M10 20V4M15 20v-7M20 20v-11"/>',
 'gorsel':'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
 'sarki':'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
 'ters':'<path d="M11 19L2 12l9-7v14zM22 19l-9-7 9-7v14z"/>',
 'dudak':'<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="2" y="14" width="5" height="7" rx="2"/><rect x="17" y="14" width="5" height="7" rx="2"/>',
 'tabu':'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
 'kim':'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 'tel':'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
 'tv':'<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8"/>',
 'takim':'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
 'saat':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 'ileri':'<path d="M5 12h14M13 6l6 6-6 6"/>',
}
ETIKET_IK = {'Telefon': 'tel', 'Büyük ekran': 'tv', 'Buzzer': 'tel', 'Ses': 'sarki', 'Sahne': 'takim', 'Süreli': 'saat', 'Kart': 'tel', 'Gizli rol': 'tel', 'Oylama': 'takim'}

def ik(n, c='i'):
    return f'<svg class="{c}" viewBox="0 0 24 24" aria-hidden="true">{IK.get(n, "")}</svg>'
e = html.escape

HEAD = '''<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" type="image/png" href="/favicon.png"><link rel="icon" href="/favicon.ico" sizes="48x48">
<meta name="robots" content="noindex"><title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="https://taverngames.com.tr{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="https://taverngames.com.tr{url}"><meta property="og:image" content="https://taverngames.com.tr/assets/og.jpg"><meta property="og:type" content="website"><meta property="og:locale" content="tr_TR">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Texturina:opsz,wght@12..72,500;12..72,700&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/site.css?v={v}"><link rel="stylesheet" href="/quiz/oyunlar/oyunlar.css?v={v}"><script src="/nav.js" defer></script>
</head><body{bstyle}>
'''
FOOT = '''<section class="cta"><div><div><h2>Şirketinize özel bir gece</h2><p>Oyunları seçin, programı birlikte kuralım. Ekran, ses ve moderatör bizden.</p></div><div class="cta2"><a class="btn p" href="/etkinlik/">Teklif al</a><a class="btn" href="/bilet/">Yaklaşan etkinlikler</a></div></div></section>
</body></html>
'''

def liste():
    turler = []
    for o in OYUNLAR:
        if o['tur'] not in turler: turler.append(o['tur'])
    kart = []
    for o in OYUNLAR:
        tags = ''.join(f'<span>{ik(ETIKET_IK.get(t, "tel"))}{e(t)}</span>' for t in o['etiket']) + f'<span>{e(o["tur"])}</span>'
        more = '<span class="more">Yakında</span>' if o.get('yakinda') else f'<span class="more">Nasıl oynanır {ik("ileri")}</span>'
        kart.append(f'<a class="g{" soon" if o.get("yakinda") else ""}" href="/quiz/oyunlar/{o["slug"]}/" style="--c:{o["renk"]}" data-tur="{e(o["tur"])}"><div class="ic">{ik(o["ikon"])}</div><h2>{e(o["ad"])}</h2><p>{e(o["kisa"])}</p><div class="tags">{tags}</div>{more}</a>')
    filt = '<button aria-pressed="true" data-f="">Hepsi</button>' + ''.join(f'<button aria-pressed="false" data-f="{e(t)}">{e(t)}</button>' for t in turler)
    ld = {'@context': 'https://schema.org', '@type': 'ItemList', 'name': 'Quiz Night oyunları', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': o['ad'], 'url': f'https://taverngames.com.tr/quiz/oyunlar/{o["slug"]}/'} for i, o in enumerate(OYUNLAR)]}
    s = HEAD.format(title='Quiz Night oyunları | Tavern Games', desc='Quiz Night’ta oynattığımız oyunlar: quiz, doğru mu yanlış mı, anket avı, görselden atasözü, tersten şarkı, yasak kelimeler ve daha fazlası. Pub geceleri ve şirket etkinlikleri için.', url='/quiz/oyunlar/', v=V, bstyle='')
    s += f'''<header class="top">
 <p class="k">Quiz Night</p>
 <h1>Quiz Night oyunları</h1>
 <p>Quiz Night sadece bilgi yarışması değil: pub gecelerinde ve şirket etkinliklerinde oynattığımız bütün oyunlar burada. Hepsi takımlarla, telefondan ve büyük ekranla oynanıyor; kuralları biz anlatıyoruz, gecenin akışını biz yönetiyoruz.</p>
 <div class="filt" role="group" aria-label="Oyun türü">{filt}</div>
</header>
<main class="grid2">
 {chr(10).join(kart)}
</main>
<p class="katil">Etkinlikte misin? <a href="/quiz/">Oyuna katıl</a></p>
'''
    s += FOOT.replace('</body>', '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>\n<script>document.querySelectorAll(\'.filt button\').forEach(b=>b.onclick=()=>{document.querySelectorAll(\'.filt button\').forEach(x=>x.setAttribute(\'aria-pressed\',x===b));const f=b.dataset.f;document.querySelectorAll(\'.g\').forEach(g=>g.hidden=!!f&&g.dataset.tur!==f)})</script>\n</body>')
    return s

def sayfa(o):
    def bik(b):
        b2 = b.lower()
        if 'telefon' in b2: return 'tel'
        if 'ekran' in b2: return 'tv'
        if 'kulaklık' in b2 or 'hoparlör' in b2: return 'sarki'
        if ' dk' in b2 or 'süreli' in b2 or ' sn' in b2: return 'saat'
        return 'takim'
    bilgi = ''.join(f'<span>{ik(bik(b))}{e(b)}</span>' for b in o['bilgi'])
    adim = ''.join(f'<li><i>{i+1}</i><div><b>{e(a)}</b><span>{e(b)}</span></div></li>' for i, (a, b) in enumerate(o['adim']))
    puan = ''.join(f'<div>{e(a)}<b>{e(b)}</b></div>' for a, b in o['puan'])
    diger = [x for x in OYUNLAR if x['slug'] != o['slug']][:8]
    oth = ''.join(f'<a href="/quiz/oyunlar/{x["slug"]}/" style="--c:{x["renk"]}">{ik(x["ikon"])}{e(x["ad"])}</a>' for x in diger)
    yak = '<p class="soonp">Bu oyun hazırlanıyor; yakında Quiz Night programlarında.</p>' if o.get('yakinda') else ''
    s = HEAD.format(title=f'{o["ad"]} nasıl oynanır? | Quiz Night', desc=e(o['lead'][:155]), url=f'/quiz/oyunlar/{o["slug"]}/', v=V, bstyle=f' style="--c:{o["renk"]}"')
    s += f'''<div class="wrap2">
 <p class="crumb"><a href="/quiz/">Quiz Night</a> › <a href="/quiz/oyunlar/">Oyunlar</a> › {e(o["ad"])}</p>
 <section class="ohero">
  <div>
   <div class="ic">{ik(o["ikon"])}</div>
   <p class="k">{e(o["tur"])} oyunu</p>
   <h1>{e(o["ad"])}</h1>
   <p class="lead">{e(o["lead"])}</p>{yak}
   <div class="facts">{bilgi}</div>
  </div>
  <figure class="ex"><div class="exi">{ik(o["ikon"])}</div><div class="exq"><p class="k">Örnek</p><b>{e(o["ornek"][0])}</b><span>{e(o["ornek"][1])}</span></div></figure>
 </section>
 <section class="two">
  <div class="card"><p class="k">Nasıl oynanır</p><h2>Dört adım</h2><ol class="steps">{adim}</ol></div>
  <div class="card"><p class="k">Puanlama</p><h2>{e(o["baslik_puan"])}</h2><div class="pts">{puan}</div>
   <p class="note">Puanlar gece boyunca diğer oyunlarla aynı tabloda toplanır.</p>
   <div class="cta2"><a class="btn p sm" href="/quiz/">Oyuna katıl</a><a class="btn sm" href="/etkinlik/">Şirketime özel</a></div></div>
 </section>
 <section class="oth"><h2>Diğer oyunlar</h2><div>{oth}</div></section>
</div>
'''
    return s + FOOT

def yaz(yol, metin):
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    with open(yol, 'w', encoding='utf-8', newline='\n') as f: f.write(metin)

if __name__ == '__main__':
    slugs = {o['slug'] for o in OYUNLAR}
    for d in os.listdir(CIKTI) if os.path.isdir(CIKTI) else []:
        p = os.path.join(CIKTI, d)
        if os.path.isdir(p) and d not in slugs: shutil.rmtree(p)
    yaz(os.path.join(CIKTI, 'index.html'), liste())
    for o in OYUNLAR: yaz(os.path.join(CIKTI, o['slug'], 'index.html'), sayfa(o))
    print(len(OYUNLAR), 'oyun sayfası yazıldı')
