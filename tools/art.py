"""Original procedural artwork. Run: python tools/art.py"""
import numpy as np, pathlib
from PIL import Image, ImageDraw, ImageFilter
W,H=960,720
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def c(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)/255
def noise(rng,scale,oct=5):
    out=np.zeros((H,W),np.float32); amp=1; tot=0
    for o in range(oct):
        s=max(scale//(2**o),2)
        g=Image.fromarray(rng.random((H//s+3,W//s+3)).astype(np.float32),"F").resize(((W//s+3)*s,(H//s+3)*s),Image.BICUBIC)
        out+=amp*np.asarray(g)[:H,:W]; tot+=amp; amp*=.55
    return out/tot
def mix(a,col,m): m=np.clip(m,0,1)[...,None]; return a*(1-m)+col*m
def screen(a,col,m): return 1-(1-a)*(1-col*np.clip(m,0,1)[...,None])
def sky(top,mid,bot,hz=.68):
    t=np.clip(yy/(H*hz),0,1)
    a=np.where((t<.6)[...,None], c(top)+(c(mid)-c(top))*(t/.6)[...,None], c(mid)+(c(bot)-c(mid))*((t-.6)/.4)[...,None])
    return a.astype(np.float32)
def nebula(a,rng,cols,strength=.8,band=True):
    for i,col in enumerate(cols):
        n=noise(rng,200); n2=noise(rng,90)
        m=np.clip((n-.48)*3.2,0,1)*(.4+n2)
        if band: m*=np.exp(-(((yy-H*.15)-(xx-W/2)*(-.35))/(H*.33))**2)+.25
        a=screen(a,c(col),m*strength)
    return a
def stars(a,rng,n=900,hz=.7):
    s=np.zeros((H,W),np.float32)
    ys=(rng.random(n)**1.3*H*hz).astype(int); xs=rng.integers(0,W,n)
    s[ys,xs]=rng.random(n)**3
    big=np.zeros_like(s); big[ys[:n//25],xs[:n//25]]=1
    g=np.asarray(Image.fromarray((big*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255*7
    return screen(a,c("fff4e6"),s*1.2+g)
def glow(a,x,y,r,col,s=1,ry=None):
    d=((xx-x)/r)**2+((yy-y)/(ry or r))**2
    return screen(a,c(col),np.exp(-d*1.6)*s)
def planet(a,rng,x,y,r,col,rim="ffe2b0"):
    d=np.hypot(xx-x,yy-y)
    body=np.clip(r-d+1,0,1); n=noise(rng,60)
    lit=np.clip(((xx-x)*-.3+(yy-y)*-.8)/r*.6+.55,0,1)
    surf=c(col)*(.35+lit*.8+(n-.5)*.5)[...,None]
    a=a*(1-body[...,None])+np.clip(surf,0,1)*body[...,None]
    a=screen(a,c(rim),np.exp(-((d-r)/3.5)**2)*lit*1.1)
    return screen(a,c(col),np.exp(-np.clip(d-r,0,None)/(r*.18))*(1-body)*.55)
def ridge(a,rng,base,amp,col,rim=None,rough=110,fog=None):
    n=noise(rng,rough*2,6)[H//2]; n=(n-n.min())/(n.max()-n.min()+1e-6)
    top=base*H-n*amp*H
    m=np.clip(yy-top[None,:]+1,0,1)
    shade=c(col)*(1+(noise(rng,40)-.5)*.35)[...,None]
    a=a*(1-m[...,None])+np.clip(shade,0,1)*m[...,None]
    if rim: a=screen(a,c(rim),np.exp(-((yy-top[None,:])/2.2)**2)*.55)
    if fog: a=screen(a,c(fog),np.exp(-((yy-(base*H+10))/45)**2)*.35*noise(rng,120))
    return a
def water(a,rng,hz,tint,glint,gx):
    h=int(hz*H); ref=a[:h][::-1]
    out=a.copy(); n=H-h
    for i in range(n):
        d=i/n; src=min(int(i*1.1),h-1)
        shift=int(np.sin(i*.45+rng.random()*.6)*(2+d*26))
        out[h+i]=np.roll(ref[src],shift,axis=0)*(.62-.25*d)+c(tint)*(.18+.2*d)
    streak=np.clip(noise(rng,8,3)-.52,0,1)*6
    m=np.exp(-((xx-gx)/(60+np.clip(yy-h,0,None)*.5))**2)*(yy>h)*np.clip(np.sin(yy*.55+noise(rng,50)*9),0,1)
    return screen(out,c(glint),m*.8+streak*.04*(yy>h))
def shape(a,draw,col,rimcol=None,soft=1.0):
    S=3; im=Image.new("L",(W*S,H*S),0); d=ImageDraw.Draw(im); draw(d,S)
    im=im.resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(soft*.5))
    m=np.asarray(im).astype(np.float32)/255
    a2=a*(1-m[...,None])+c(col)*m[...,None]
    if rimcol:
        up=np.roll(m,4,axis=0); side=np.roll(m,3,axis=1); side2=np.roll(m,-3,axis=1)
        e=np.clip(m-up,0,1)+.5*np.clip(m-side,0,1)+.5*np.clip(m-side2,0,1)
        a2=screen(a2,c(rimcol),e*.9)
    return a2
def P(d,S,pts): d.polygon([(x*S,y*S) for x,y in pts],fill=255)
def E(d,S,x,y,rx,ry): d.ellipse([(x-rx)*S,(y-ry)*S,(x+rx)*S,(y+ry)*S],fill=255)
def sitter(a,x,y,k,col="0b0716",rim="e9c38a"):
    def f(d,S):
        E(d,S,x,y-118*k,21*k,25*k)
        P(d,S,[(x-8*k,y-100*k),(x+8*k,y-100*k),(x+12*k,y-86*k),(x+38*k,y-76*k),(x+47*k,y-55*k),(x+56*k,y-25*k),(x+67*k,y-4*k),
          (x+40*k,y),(x+32*k,y-28*k),(x+27*k,y-48*k),(x+23*k,y-20*k),(x+28*k,y),(x-28*k,y),(x-23*k,y-20*k),(x-27*k,y-48*k),(x-32*k,y-28*k),
          (x-40*k,y),(x-67*k,y-4*k),(x-56*k,y-25*k),(x-47*k,y-55*k),(x-38*k,y-76*k),(x-12*k,y-86*k)])
        P(d,S,[(x-28*k,y-12*k),(x+28*k,y-12*k),(x+95*k,y+2*k),(x+88*k,y+19*k),(x+20*k,y+24*k),(x-20*k,y+24*k),(x-88*k,y+19*k),(x-95*k,y+2*k)])
    return shape(a,f,col,rim)
def walker(a,x,y,k,col="0b0716",rim="f4d4a0"):
    def f(d,S):
        E(d,S,x,y-150*k,13*k,16*k)
        P(d,S,[(x-22*k,y-130*k),(x+22*k,y-130*k),(x+26*k,y-68*k),(x+17*k,y-66*k),(x+14*k,y-92*k),(x+15*k,y),(x+4*k,y),(x,y-62*k),(x-4*k,y),(x-15*k,y),(x-14*k,y-92*k),(x-17*k,y-66*k),(x-26*k,y-68*k)])
    return shape(a,f,col,rim)
def rock(a,rng,x,y,w,col="0c0817"):
    pts=[(x-w,H)]+[(x-w+2*w*i/12, y+abs(i-6)**1.6*9+rng.random()*14-7) for i in range(13)]+[(x+w,H)]
    return shape(a,lambda d,S:P(d,S,pts),col,"9a6fd0")
def finish(a,rng,name,size=(W,H)):
    v=np.clip(1-(((xx-W/2)/(W*.72))**2+((yy-H/2)/(H*.78))**2)*.55,0,1)
    a=a*v[...,None]+(rng.random((H,W))[...,None]-.5)*.014
    Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f"public/art/{name}.webp",quality=80,method=6)
def base(seed,top="070518",mid="2b1457",bot="8a4f9e",neb=("5b2a9e","b04fb8","2c3f9a"),n=900,hz=.68):
    r=np.random.default_rng(seed); a=sky(top,mid,bot,hz); a=nebula(a,r,neb); a=stars(a,r,n,hz); return r,a
def mountains(a,r,base_=.72,cols=("4a2c72","2b1a4c","150d28"),rim="c99ad8"):
    a=ridge(a,r,base_,.2,cols[0],rim,fog="a878c8")
    a=ridge(a,r,base_+.1,.15,cols[1],rim,fog="8a5cb0")
    return ridge(a,r,base_+.22,.11,cols[2],None,70)

r,a=base(3); a=glow(a,480,380,330,"8a55d0",.6); a=planet(a,r,480,395,215,"6a45b8","f2dcff"); a=mountains(a,r,.76); a=rock(a,r,480,575,240); a=sitter(a,480,562,1.15); finish(a,r,"hero")
r,a=base(8,"05030f","1c0f45","3b2178",("7a3fd0","d06ac0","3050b0"),1500,1.0)
th=np.arctan2((yy-360)*1.5,xx-480); rad=np.hypot(xx-480,(yy-360)*1.5)
arm=np.clip(np.cos(th*3-np.log(rad+8)*7+noise(r,70)*4),0,1)**2*np.exp(-(rad/300)**2)
a=screen(a,c("b98cff"),arm*.9); a=glow(a,480,360,95,"f5dcff",1); a=glow(a,480,360,40,"ffffff",1); finish(a,r,"zero")
r,a=base(5,"0a0518","321650","7a3a6a"); a=mountains(a,r,.8,("3a2050","241238","120a1e"),"d8a070")
a=glow(a,480,350,200,"ffb060",.55,300)
arch=lambda d,S,w,t,b:(E(d,S,480,t+w,w,w),P(d,S,[(480-w,t+w),(480+w,t+w),(480+w,b),(480-w,b)]))
a=shape(a,lambda d,S:arch(d,S,150,120,610),"2a1730","f0b878")
a=shape(a,lambda d,S:arch(d,S,108,162,610),"6e3a6a")
a=shape(a,lambda d,S:arch(d,S,80,192,610),"ffd9a0","fff0d8",5)
a=glow(a,480,390,60,"fff6e0",.95,240); a=glow(a,480,620,240,"ffb870",.6,45)
for i in range(4): a=shape(a,lambda d,S,i=i:P(d,S,[(330-i*40,610+i*28),(630+i*40,610+i*28),(650+i*40,636+i*28),(310-i*40,636+i*28)]),"1c1024","c8905c")
a=walker(a,480,612,1.0); finish(a,r,"portal")
def profile(d,S,x,f):
    pts=[(0,-150),(45,-140),(68,-105),(70,-70),(92,-28),(72,-20),(74,-5),(66,4),(72,14),(58,24),(60,48),(30,56),(12,52),(14,90),(90,130),(105,260),(-110,260),(-95,120),(-45,90),(-48,40),(-78,0),(-82,-80),(-50,-135)]
    P(d,S,[(x+f*px*1.15,330+py*1.15) for px,py in pts])
r,a=base(12,"080418","2a1260","4a2a90",("7a3fd0","a055e0","2c50c0"),1400,1.0)
a=glow(a,260,300,170,"9a66ff",.7); a=glow(a,700,300,170,"b070ff",.7)
a=shape(a,lambda d,S:profile(d,S,240,1),"1b0f3a","d8b0ff",2); a=shape(a,lambda d,S:profile(d,S,720,-1),"1b0f3a","d8b0ff",2)
for k in range(5):
    a=screen(a,c("e8ccff"),np.exp(-((yy-(300+np.sin(xx/55+k*1.3)*(18+k*9)*np.exp(-((xx-480)/150)**2)))/2.2)**2)*np.exp(-((xx-480)/140)**2)*.7)
a=glow(a,480,300,45,"ffffff",.9); finish(a,r,"parallel")
r,a=base(21,"060416","22104a","553080",n=1300,hz=1.0)
def cube(a,x,y,s,col):
    a=shape(a,lambda d,S:P(d,S,[(x,y-s),(x+s*.87,y-s*.5),(x,y),(x-s*.87,y-s*.5)]),col,"ffe0b0")
    a=shape(a,lambda d,S:P(d,S,[(x-s*.87,y-s*.5),(x,y),(x,y+s),(x-s*.87,y+s*.5)]),"2c1a52","c9a0ff")
    return shape(a,lambda d,S:P(d,S,[(x+s*.87,y-s*.5),(x,y),(x,y+s),(x+s*.87,y+s*.5)]),"48297a","c9a0ff")
a=glow(a,480,360,260,"8855dd",.6)
for k in range(3):
    d=np.sqrt(((xx-480)/(230+k*80))**2+((yy-360)/(80+k*75))**2); a=screen(a,c("e7c08a"),np.exp(-((d-1)/.008)**2)*.45)
a=cube(a,480,360,100,"d9b27a")
for x,y,s in [(170,230,38),(790,200,30),(760,540,46),(210,520,28)]: a=cube(a,x,y,s,"8a64c8")
finish(a,r,"viewpoint")
r,a=base(31,"0c0720","4a2160","ffa66a",("7a2f8e","c0508a"),500,.62); a=glow(a,480,430,240,"ffd090",.85,130); a=glow(a,480,438,55,"fff2d0",1)
a=mountains(a,r,.68,("6a3a6e","3a2050","180e2a"),"ffc890"); finish(a,r,"mountain")
r,a=base(33,"090622","3a1a62","f09a78",("6a30a0","b04c90","304090"),700,.6); a=planet(a,r,700,170,70,"d8b8a0"); a=glow(a,420,420,220,"ffb878",.8,90)
a=ridge(a,r,.62,.09,"2a163e","ffb080"); a=water(a,r,.6,"2a1a55","ffd8a8",420); finish(a,r,"beach")
r,a=base(44,"07121e","12323c","8ab0a0",("1c5a70","50408a"),300,.6)
a=glow(a,500,250,230,"e8f0c0",.65,300)
for layer,(col,n,hh,yb) in enumerate([("2f5a58",40,230,520),("1a3c3e",26,330,600),("0a1c20",16,500,740)]):
    def f(d,S,n=n,hh=hh,yb=yb):
        for i in range(n):
            x=r.random()*W
            if abs(x-480)<60+layer*40: continue
            h=hh*(.6+r.random()*.6); w=h*.17
            for j in range(6): P(d,S,[(x,yb-h+j*h*.13),(x+w*(j+2)/6,yb-h+j*h*.13+h*.24),(x-w*(j+2)/6,yb-h+j*h*.13+h*.24)])
            P(d,S,[(x-3,yb-h*.3),(x+3,yb-h*.3),(x+4,yb+40),(x-4,yb+40)])
        P(d,S,[(0,yb),(W,yb),(W,H),(0,H)])
    a=shape(a,f,col); a=screen(a,c("9ac8b0"),np.exp(-((yy-yb)/55)**2)*.28*noise(r,130))
a=shape(a,lambda d,S:P(d,S,[(465,520),(495,520),(640,720),(320,720)]),"6a6a50",None,8)
for i in range(70):
    a=glow(a,r.integers(150,810),r.integers(300,660),4,"ffe8a0",.9)
finish(a,r,"forest")
r,a=base(51,"0a0620","35185c","e88c70",("5a2a90","a04488"),600,.7); a=glow(a,480,500,330,"ff9c60",.6,110)
for col,yb,lo,hi in [("46285e",540,60,230),("22143a",580,50,330)]:
    x=0
    while x<W:
        w=int(r.integers(26,62)); h=int(r.integers(lo,hi)*(1 if 250<x<720 else .6))
        a=shape(a,lambda d,S:(P(d,S,[(x,yb),(x,yb-h),(x+w,yb-h),(x+w,yb)]),P(d,S,[(x+w/2-2,yb-h),(x+w/2,yb-h-26),(x+w/2+2,yb-h)])),col,"d8a080")
        for wy in range(yb-h+10,yb-8,13):
            for wx in range(x+5,x+w-6,10):
                if r.random()<.33: a[wy:wy+4,wx:wx+3]=c("ffd48a")
        x+=w+int(r.integers(2,9))
a=water(a,r,.8,"1c1244","ffc890",480); finish(a,r,"city")
r=np.random.default_rng(61); a=sky("1a0e2c","2a1638","3a2040",1.0)
a=shape(a,lambda d,S:P(d,S,[(250,90),(710,90),(710,440),(250,440)]),"4a2a70")
win=sky("151040","6a3478","ffb080",.6); win=stars(win,r,400,.4); win=planet(win,r,590,190,42,"e8c8a8"); win=mountains(win,r,.55,("5a3466","39214a","241532"),"ffc890")
m=((xx>264)&(xx<696)&(yy>104)&(yy<426))[...,None]; a=np.where(m,win,a)
for x0 in (476,): a=shape(a,lambda d,S:(P(d,S,[(x0,100),(x0+8,100),(x0+8,430),(x0,430)]),P(d,S,[(264,262),(696,262),(696,268),(264,268)])),"241430")
a=glow(a,150,300,200,"ffb060",.55); a=shape(a,lambda d,S:(P(d,S,[(125,250),(185,250),(205,310),(105,310)]),P(d,S,[(152,310),(158,310),(158,560),(152,560)])),"ffd49a")
a=shape(a,lambda d,S:P(d,S,[(0,560),(W,560),(W,H),(0,H)]),"1b0f22","8a5c70")
a=shape(a,lambda d,S:(E(d,S,700,480,90,90),P(d,S,[(600,500),(800,500),(790,600),(610,600)]),P(d,S,[(620,600),(640,600),(632,640),(624,640)]),P(d,S,[(760,600),(780,600),(776,640),(768,640)])),"2e1838","e0a878")
a=glow(a,480,640,260,"d08858",.3,70); finish(a,r,"home")
r,a=base(71,"040312","180c3c","4a2478",("8a3fd8","d858b0","2858c0"),2200,.75)
a=planet(a,r,230,210,115,"7a4ab0"); a=planet(a,r,760,130,38,"c89a80"); a=ridge(a,r,.66,.1,"1c1038","b888e8"); a=water(a,r,.7,"1a0c48","d8b0ff",560); finish(a,r,"cosmos")
r,a=base(81,"08051a","29124e","c07a80",("6a30a8","b85098","3040a0"),900,.66); a=planet(a,r,690,200,130,"c8a098")
a=mountains(a,r,.68,("50306a","2e1a48","140c26"),"ffc8a0"); a=rock(a,r,330,560,190); a=walker(a,330,568,1.25); finish(a,r,"future")
r,a=base(91,"03020c","120a30","2a1658",("5a2ab0","9a40a0","1c48a0"),2000,1.0)
a=glow(a,480,360,130,"c8a0ff",.7)
for k,rr in enumerate([70,130,200,285,385]):
    d=np.hypot(xx-480,yy-360); a=screen(a,c("f0cc94"),np.exp(-((d-rr)/1.6)**2)*(.85-k*.13))
    an=r.random()*6.28; a=glow(a,480+rr*np.cos(an),360+rr*np.sin(an),9,"fff0d0",1)
a=sitter(a,480,410,.62,"0d0820","ffd8a0"); finish(a,r,"domains")
r,a=base(95,"080414","1c0e34","2c1848",n=300,hz=1.0)
a=shape(a,lambda d,S:P(d,S,[(170,110),(790,110),(790,450),(170,450)]),"f0d8c8",None,3)
scr=sky("2a1a68","b8608a","ffc090",.55); scr=mountains(scr,r,.5,("6a3a70","48285a","2c1a40"),"ffd0a0")
m=((xx>182)&(xx<778)&(yy>122)&(yy<438))[...,None]; a=np.where(m,scr,a)
a=screen(a,c("c8a8ff"),np.exp(-((xx-480)/(30+(H-yy)*.55))**2)*(yy>450)*.3)
for row,(y,n) in enumerate([(560,9),(640,8),(730,7)]):
    a=shape(a,lambda d,S,y=y,n=n:[(E(d,S,(i+.5+(row%2)*.3)*W/n,y-48,24,30),E(d,S,(i+.5+(row%2)*.3)*W/n,y+22,52,48)) for i in range(n)],"0b0614","9a70c0")
finish(a,r,"movies")
r,a=base(101,"0a0518","24103e","3a1c50",n=200,hz=1.0)
a=glow(a,480,330,230,"ffc070",.75,190)
a=shape(a,lambda d,S:P(d,S,[(120,520),(470,470),(480,480),(490,470),(840,520),(840,556),(480,524),(120,556)]),"4a2430","e0a060")
for s in (-1,1):
    a=shape(a,lambda d,S,s=s:P(d,S,[(480,478),(480+s*90,400),(480+s*220,392),(480+s*345,418),(480+s*335,500),(480+s*200,478),(480+s*90,482),(480,508)]),"f4dcb4","fff4dc",2)
    for k in range(5):
        a=shape(a,lambda d,S,s=s,k=k:d.line([((480+s*(40+t))*S,(498-t*.3 if t<60 else 440+k*9-np.sin((t-60)/260*3.14)*22)*S) for t in range(60,300,8)],fill=150,width=2*S),"a87850")
a=glow(a,480,440,80,"fff0c8",.8,60)
for i in range(130): a=glow(a,480+r.normal(0,120),420-abs(r.normal(0,130)),2.5+r.random()*2,"ffe0a0",.8)
a=shape(a,lambda d,S:P(d,S,[(0,556),(W,556),(W,H),(0,H)]),"160b1c","a86848"); finish(a,r,"journal")
r,a=base(111,"0c0620","3c1660","b05888",("8a30c0","e060a8","4030a0"),900,.62)
for k in range(3):
    d=np.hypot((xx-480)/(1+k*.45),(yy-250)*1.5); th=np.arctan2(yy-250,xx-480)
    a=screen(a,c("ffd0f0"),np.exp(-((d-70-k*55-np.sin(th*3+k)*18)/12)**2)*(.6-k*.14)*noise(r,40)*1.6)
a=glow(a,480,250,80,"ffe0f8",.8); a=ridge(a,r,.66,.08,"24123c","e8a0c0"); a=water(a,r,.68,"241050","ffc0e8",480); finish(a,r,"emotion")
r,a=base(121,"050414","101a48","3a4a98",("2848b0","6838b8"),1100,1.0)
d=np.hypot(xx-480,(yy-360)*2.0)
for k in range(1,8): a=screen(a,c("a8c8ff"),np.exp(-((d-k*55)/1.8)**2)*(.7-k*.08))
a=glow(a,480,360,60,"e8f0ff",1); a=shape(a,lambda d,S:E(d,S,480,250,17,24),"fff4e0","ffffff",2); a=glow(a,480,250,40,"ffe8c0",.9); finish(a,r,"attention")
r,a=base(131,"090620","2c1854","d09070",("5830a0","a85090"),600,.7); a=glow(a,600,410,170,"ffd090",.8)
a=mountains(a,r,.72,("4c3068","2c1c48","150e28"),"ffc890")
a=shape(a,lambda d,S:P(d,S,[(430,720),(530,720),(520,620),(600,560),(565,500),(605,450),(598,448),(548,500),(575,560),(480,620)]),"e8c090",None,4); a=walker(a,478,665,.75); finish(a,r,"belief")
im=Image.open("public/art/portal.webp")
# app icons: gold lotus on cosmic gradient
def icon(sz,name,pad):
    S=1024; bg=Image.open("public/art/zero.webp").crop((240,120,720,600)).resize((S,S)).point(lambda v:int(v*.72))
    d=ImageDraw.Draw(bg); cx,cy=S/2,S*.62
    for ang,L,wd in [(-72,.27,.085),(72,.27,.085),(-37,.33,.1),(37,.33,.1),(0,.39,.11)]:
        t=np.radians(ang); L*=S*pad; wd*=S*pad
        pts=[]
        for side in (1,-1):
            for u in np.linspace(0,1,40)[::side]:
                l=u*L; w=np.sin(u*np.pi)*wd*side
                pts.append((cx+np.sin(t)*l+np.cos(t)*w, cy-np.cos(t)*l+np.sin(t)*w))
        d.line(pts+[pts[0]],fill=(240,205,140),width=int(S*.016),joint="curve")
    d.arc([S*.3,S*.56,S*.7,S*.72],20,160,fill=(240,205,140),width=int(S*.016))
    bg.resize((sz,sz),Image.LANCZOS).save(f"public/icons/{name}.png",optimize=True)
icon(180,"apple-touch-icon",1); icon(192,"icon-192",1); icon(512,"icon-512",1); icon(512,"maskable-512",.78)
icon(1024,"splash-mark",.8)
sp=Image.new("RGB",(1179,2556),(9,7,24)); mark=Image.open("public/icons/splash-mark.png").resize((360,360))
msk=Image.new("L",(360,360),0); ImageDraw.Draw(msk).ellipse([8,8,352,352],fill=255)
sp.paste(mark,(410,1050),msk.filter(ImageFilter.GaussianBlur(6))); sp.save("public/icons/splash-1179x2556.png",optimize=True)
pathlib.Path("public/icons/splash-mark.png").unlink()
