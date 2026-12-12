"""Tiny SVG rasteriser (rect, circle, path with M/L/H/V/Q/A/Z) used by generate_keyhole.py. Pillow only."""
import re, math, sys
from PIL import Image, ImageDraw
def tok(d): return re.findall(r'[MLHVQAZmlhvqaz]|-?[\d.]+(?:e-?\d+)?', d)
def arc(p0,rx,ry,phi,fa,fs,p1,n=60):
    x1,y1=p0;x2,y2=p1;ph=math.radians(phi);c,s=math.cos(ph),math.sin(ph)
    dx,dy=(x1-x2)/2,(y1-y2)/2;x1p=c*dx+s*dy;y1p=-s*dx+c*dy
    lam=x1p**2/rx**2+y1p**2/ry**2
    if lam>1: rx*=math.sqrt(lam);ry*=math.sqrt(lam)
    num=rx*rx*ry*ry-rx*rx*y1p*y1p-ry*ry*x1p*x1p;den=rx*rx*y1p*y1p+ry*ry*x1p*x1p
    co=math.sqrt(max(0,num/den))*(-1 if fa==fs else 1)
    cxp=co*rx*y1p/ry;cyp=-co*ry*x1p/rx
    cx=c*cxp-s*cyp+(x1+x2)/2;cy=s*cxp+c*cyp+(y1+y2)/2
    a1=math.atan2((y1p-cyp)/ry,(x1p-cxp)/rx);a2=math.atan2((-y1p-cyp)/ry,(-x1p-cxp)/rx)
    da=a2-a1
    if fs and da<0: da+=2*math.pi
    if not fs and da>0: da-=2*math.pi
    return [(cx+rx*math.cos(a1+da*i/n)*c-ry*math.sin(a1+da*i/n)*s, cy+rx*math.cos(a1+da*i/n)*s+ry*math.sin(a1+da*i/n)*c) for i in range(1,n+1)]
def flat(d):
    t=tok(d);i=0;subs=[];cur=None;p=(0,0);cmd=None
    def num():
        nonlocal i; v=float(t[i]); i+=1; return v
    while i<len(t):
        if re.match('[A-Za-z]',t[i]): cmd=t[i];i+=1
        if cmd=='M': p=(num(),num());cur=[p];subs.append(cur);cmd='L'
        elif cmd=='L': p=(num(),num());cur.append(p)
        elif cmd=='H': p=(num(),p[1]);cur.append(p)
        elif cmd=='V': p=(p[0],num());cur.append(p)
        elif cmd=='Q':
            c1=(num(),num());e=(num(),num())
            for k in range(1,21):
                u=k/20;cur.append(((1-u)**2*p[0]+2*(1-u)*u*c1[0]+u*u*e[0],(1-u)**2*p[1]+2*(1-u)*u*c1[1]+u*u*e[1]))
            p=e
        elif cmd=='A':
            rx,ry,ph,fa,fs,x,y=[num() for _ in range(7)];cur+=arc(p,rx,ry,ph,int(fa),int(fs),(x,y));p=(x,y)
        elif cmd in 'Zz': cur.append(cur[0]);cmd=None
    return subs
def render(src,size,ss=4,bg=None):
    vb=list(map(float,re.search(r'viewBox="([^"]+)"',src).group(1).split()))
    k=size*ss/vb[2]; T=lambda q:((q[0]-vb[0])*k,(q[1]-vb[1])*k)
    im=Image.new('RGBA',(size*ss,size*ss),bg or (0,0,0,0));dr=ImageDraw.Draw(im)
    for el in re.findall(r'<(rect|path|circle)([^>]*)/>',src):
        tag,a=el;A=dict(re.findall(r'([\w-]+)="([^"]*)"',a))
        if tag=='rect':
            w=float(A['width'])*k;rx=float(A.get('rx',0))*k;dr.rounded_rectangle((0,0,w-1,w-1),radius=rx,fill=A['fill'])
        elif tag=='circle':
            x,y=T((float(A['cx']),float(A['cy'])));r=float(A['r'])*k;dr.ellipse((x-r,y-r,x+r,y+r),fill=A['fill'])
        else:
            for sp in flat(A['d']):
                P=[T(q) for q in sp]
                if A.get('fill','none')!='none': dr.polygon(P,fill=A['fill'])
                if 'stroke' in A:
                    r=float(A['stroke-width'])*k/2
                    for (x0,y0),(x1,y1) in zip(P,P[1:]):
                        n=max(2,int(math.hypot(x1-x0,y1-y0)/(r/4)))
                        for j in range(n+1):
                            x=x0+(x1-x0)*j/n;y=y0+(y1-y0)*j/n;dr.ellipse((x-r,y-r,x+r,y+r),fill=A['stroke'])
    return im.resize((size,size),Image.LANCZOS)
if __name__=='__main__':
    # usage: svgras.py out.png bg file:size ...
    out=sys.argv[1]; bg=sys.argv[2]; items=[a.rsplit(':',1) for a in sys.argv[3:]]
    W=sum(int(s)+24 for _,s in items)+24;H=max(int(s) for _,s in items)+48
    sh=Image.new('RGB',(W,H),bg);x=24
    for f,s in items:
        im=render(open(f).read(),int(s));sh.paste(im,(x,24),im);x+=int(s)+24
    sh.save(out)
