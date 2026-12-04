# Gera o favicon do Orchestra: o sol de traços com "stra" (recorte do logo branco),
# agora em azul-marinho do app (--navy #2B2F42) sobre fundo branco com contorno cinza fino #BFC6CC.
#   python3 gerar-icones.py && sh montar.sh
# Grava assets/favicon.png e troca o <link rel="icon"> de src/1-shell.html (o index.html sai do montar.sh).
import re, io, base64, os
from PIL import Image, ImageDraw
os.chdir(os.path.dirname(os.path.abspath(__file__)))

FUNDO=(255,255,255,255); BORDA=(191,198,204,255)   # branco + cinza #BFC6CC
NAVY=(0x2B,0x2F,0x42)

def icone(lado,ocupa,tipo):
    # tipo 'arred' = quadrado arredondado com borda (computador, Android "any", favicon)
    #      'ios'   = quadrado cheio; a borda segue o arredondamento que o iPhone aplica (22,4%)
    #      'mask'  = quadrado cheio sem borda: o Android recorta em círculo ou gota
    S=4;L=lado*S;im=Image.new('RGBA',(L,L),(0,0,0,0));d=ImageDraw.Draw(im)
    b=max(1,round(lado/256))*S; m=b/2
    if tipo=='arred': d.rounded_rectangle([m,m,L-1-m,L-1-m],radius=int(L*.19),fill=FUNDO,outline=BORDA,width=b)
    else:
        d.rectangle([0,0,L,L],fill=FUNDO)
        if tipo=='ios': d.rounded_rectangle([m,m,L-1-m,L-1-m],radius=int(L*.2237),outline=BORDA,width=b)
    desenha(im,L,ocupa)
    return im.resize((lado,lado),Image.LANCZOS)

# símbolo: do logo branco, do "s" de "stra" (x=157, logo após o "e") até o fim do sol
logo=Image.open('assets/logo-orchestra-branco.png').convert('RGBA')
alfa=logo.getchannel('A').crop((157,0,logo.size[0],logo.size[1]))
alfa=alfa.crop(alfa.getbbox())
SIMB=Image.new('RGBA',alfa.size,NAVY+(255,)); SIMB.putalpha(alfa)

def desenha(im,L,ocupa):
    w,h=SIMB.size; k=L*ocupa/max(w,h)
    s=SIMB.resize((round(w*k),round(h*k)),Image.LANCZOS)
    im.alpha_composite(s,((L-s.size[0])//2,(L-s.size[1])//2))

fav=icone(64,0.80,'arred')
fav.save('assets/favicon.png',optimize=True)
buf=io.BytesIO(); fav.save(buf,'PNG',optimize=True)
uri='data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()
f='src/1-shell.html'; t=open(f,encoding='utf-8').read()
t,n=re.subn(r'(<link rel="icon" type="image/png" href=")data:image/png;base64,[A-Za-z0-9+/=]+(")',lambda m:m.group(1)+uri+m.group(2),t,count=1)
assert n==1, 'favicon não encontrado'
open(f,'w',encoding='utf-8').write(t)
print('favicon gravado em assets/favicon.png e',f)
