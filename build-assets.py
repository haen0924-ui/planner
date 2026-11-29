from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from math import sin, pi

ASSETS = Path(__file__).parent / 'dist' / 'assets'
ASSETS.mkdir(exist_ok=True)
GREEN = '#224737'
IVORY = '#f8fbef'
GOLD = '#ead9a3'
SANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'

def mark(size, maskable=False):
    image = Image.new('RGBA', (size, size), GREEN if maskable else (0,0,0,0))
    d = ImageDraw.Draw(image)
    def point(values): return tuple(round(v*size) for v in values)
    if not maskable:
        d.rounded_rectangle(point((0,0,1,1)), radius=round(size*.235), fill=GREEN)
    d.ellipse(point((.565,.235,.66,.33)), fill=GOLD)
    for offset in [0,.12,.24]:
        pts=[]
        for i in range(53):
            t=i/52
            pts.append(point((.255+t*.49,.415+offset-.082*sin(t*pi)+.022*t)))
        d.line(pts,fill=IVORY,width=max(2,round(size*.038)),joint='curve')
        for x,y in [pts[0],pts[-1]]:
            r=size*.018
            d.ellipse((x-r,y-r,x+r,y+r),fill=IVORY)
    return image

for size in [192,512]:
    mark(size*2).resize((size,size),Image.Resampling.LANCZOS).save(ASSETS/f'icon-{size}.png',optimize=True)
mark(1024,True).resize((512,512),Image.Resampling.LANCZOS).convert('RGB').save(ASSETS/'icon-maskable.png',optimize=True)
share=Image.new('RGB',(1200,630),'#f4f7ee')
d=ImageDraw.Draw(share)
d.rounded_rectangle((53,53,1147,577),radius=42,fill=GREEN)
for i in range(4):
    d.arc((664+i*68,276+i*5,1162+i*55,794+i*5),200,289,fill='#6c997a',width=2)
d.ellipse((959,167,1032,240),fill=GOLD)
icon=mark(88)
share.paste(icon,(104,103),icon)
d.text((108,202),'하루결',font=ImageFont.truetype(BOLD,106,index=1),fill=IVORY)
d.text((111,354),'일정 · 가계부 · 습관 · 기록',font=ImageFont.truetype(SANS,38,index=1),fill='#d3e3cd')
d.text((113,446),'나의 생활관리',font=ImageFont.truetype(SANS,29,index=1),fill='#f1e2ad')
share.save(ASSETS/'share.png',optimize=True)
