"""Dibuja las 6 diapositivas del carrusel de CORAL (JPEG, 1080 x 1350).

Uso: python3 .github/instagram/carrusel.py .github/instagram/<slug>
Lee <slug>/post.json y escribe 1.jpg ... 6.jpg en la misma carpeta. Se para si una
frase no es literal del articulo o si un texto no cabe.
"""
import json,sys,re,pathlib,subprocess
from playwright.sync_api import sync_playwright
RAIZ=pathlib.Path(__file__).resolve().parents[2]
out=pathlib.Path(sys.argv[1]).resolve(); p=json.load(open(out/'post.json'))
# Los textos tienen que ser literales del artículo: si no, se para.
md=re.sub(r'\*+','',open(RAIZ/'src/content/articulos'/f"{out.name}.md").read())
for t in p['textos']+([[p['frase']]] if p.get('frase') else []):
    for q in t:
        assert re.sub('<.*?>','',q) in md, 'No es literal: '+q
C=pathlib.Path.home()/'.cache/coral-fuentes'; F=C/'node_modules/@fontsource'
if not (F/'oswald').exists():
    C.mkdir(parents=True,exist_ok=True); subprocess.run(['npm','i','--prefix',str(C),'@fontsource/oswald','@fontsource/eb-garamond'],check=True,stdout=subprocess.DEVNULL)
def ff(n,f,w,s='normal'):
    return ''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-style:{s};src:url(file://{F}/{f}-{sub}-{w}-{s}.woff2);unicode-range:{r}}}" for sub,r in (('latin','U+0000-00FF,U+2000-206F,U+20AC'),('latin-ext','U+0100-024F')))
css=ff('Osw','oswald/files/oswald',700)+ff('Osw','oswald/files/oswald',500)+''.join(ff('Gar','eb-garamond/files/eb-garamond',w,s) for w,s in((400,'normal'),(400,'italic'),(600,'normal'),(700,'normal'),(700,'italic')))+"""
*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;overflow:hidden;position:relative;background:#f5f0e8;color:#16120f;font-family:Gar}
b{color:#d9654b;font-weight:inherit}.l{position:absolute;font:600 77px/1 Gar;left:78px;top:65px}.l i{position:absolute;width:11px;height:11px;border-radius:9px;background:#d9654b;left:57px;top:52px}
.c .l{font-size:133px;left:57px;top:35px;color:#f5f0e8}.c .l i{width:19px;height:19px;left:98px;top:91px}
.sim{position:absolute;left:70px;top:60px;height:96px}.simc{left:56px;top:48px;height:150px;filter:drop-shadow(0 0 10px #16120f88)}
.img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.v{position:absolute;inset:0;background:linear-gradient(#16120f99 0,#16120f00 16%,#16120f00 26%,#16120fd0 51%,#16120f 84%)}
.pie{position:absolute;right:60px;top:66px;text-align:right;font:italic 25px/1.2 Gar;color:#f5f0e8}
.t{position:absolute;left:46px;right:46px;bottom:46px;text-align:center;color:#f5f0e8}.t em{font:italic 34px Gar;text-shadow:0 0 14px #16120f,0 0 5px #16120f;display:block;margin-bottom:26px}
.t h1{font:700 120px/1.04 Osw;letter-spacing:-.01em;text-wrap:balance}.t p{font:500 31px/1.25 Osw;margin:34px auto 0;max-width:900px;text-wrap:balance}
.x{position:absolute;left:80px;right:80px;top:170px;bottom:130px;display:flex;flex-direction:column;justify-content:center}
.x p{font-size:56px;line-height:1.36;margin-bottom:32px}.x .f{font:italic 31px Gar;color:#6b6257;margin-bottom:26px}.cap::first-letter{font-weight:600;color:#d9654b;font-size:165px;line-height:.78;float:left;padding:12px 16px 0 0}
.x h2{font:700 124px/1.04 Gar;margin-bottom:56px}.x .s{font-size:40px;line-height:1.35;text-wrap:balance}
.p{position:absolute;left:80px;right:80px;bottom:60px;display:flex;justify-content:space-between;font-size:25px;color:#6b6257}
"""
L=f"<img class=sim src='file://{RAIZ}/public/marca/coral-simbolo-negro.svg'>"; LC=f"<img class='sim simc' src='file://{RAIZ}/public/marca/coral-simbolo-crema.svg'>"; I=f"<img class=img style='object-position:{p.get('foco','50% 50%')}' src='file://{RAIZ}/public{p['imagen']}'>" if p.get('imagen') else ''
P=lambda n:f"<div class=p><i>{p['titulo']} · {p['autor']}</i><span>{n}/6</span></div>"
# 'fondo' (opcional): imagen propia para la portada, dentro de la carpeta del carrusel.
# Solo cambia la portada: la segunda lámina sigue enseñando la foto entera.
IP=f"<img class=img src='file://{out/p['fondo']}'>" if p.get('fondo') else I
# Sin imagen: portada lisa y, en la 2, una frase destacada (campo 'frase').
segunda=f"<body>{I}" if I else f"<body style='background:#d9654b'><div class=x><h2 style='color:#f5f0e8'>{p['frase']}</h2></div>"
s=[f"<body {'class=c' if I else 'class=c style=background:#16120f'}>{IP}<div class=v"+(f" style='background:{p['velo']}'" if p.get('velo') else '')+f"></div>{LC}<div class=pie>{p.get('pie','')}</div><div class=t><em>{p['rotulo']}</em><h1>{p['portada']}</h1><p>{p['entradilla']}</p></div>",segunda]
for k,t in enumerate(p['textos']):
    s.append(f"<body>{L}<div class=x>"+(f"<div class=f>{p['firma']}</div>" if k==0 else '')+''.join(f"<p{' class=cap' if k==0 and j==0 else ''}>{q}</p>" for j,q in enumerate(t))+f"</div>{P(k+3)}")
s.append(f"<body>{L}<div class=x><h2>{p['cierre']}</h2><p class=s>{p['cierre2']}</p></div>{P(6)}")
with sync_playwright() as w:
    b=w.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':1080,'height':1350})
    for n,h in enumerate(s,1):
        f=out/'t.html'; f.write_text(f"<!doctype html><meta charset=utf-8><style>{css}</style>{h}")
        g.goto(f'file://{f.resolve()}'); g.evaluate('document.fonts.ready')
        if n==1: print('cuerpo del titular:', g.evaluate('''(max)=>{const h=document.querySelector('h1'),t=document.querySelector('.t');if(h.innerHTML.includes('<br>'))h.style.whiteSpace='nowrap';let z=max;
          for(;z>60;z-=2){h.style.fontSize=z+'px';const lines=Math.round(h.offsetHeight/(z*1.04));if(h.scrollWidth<=h.clientWidth&&lines<=4&&t.offsetHeight<=760)break}return z}''',p.get('cuerpo',230)))
        # Láminas de texto largas: se reduce la letra (de 56 px hasta 40 como mínimo) hasta que quepan.
        g.evaluate("""()=>{for(const x of document.querySelectorAll('.x')){const ps=x.querySelectorAll('p:not(.s)');for(let z=56;z>=40&&x.scrollHeight>x.clientHeight+2;z-=2)ps.forEach(q=>q.style.fontSize=z+'px')}}""")
        bad=g.evaluate("[...document.querySelectorAll('.x')].some(e=>e.scrollHeight>e.clientHeight+2)")
        assert not bad, f'La diapositiva {n} no cabe'
        g.screenshot(path=str(out/f'{n}.jpg'),type='jpeg',quality=93); f.unlink()
    b.close()
