"""Render the original demo miniatures. Requires Pillow for authoring only."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageColor
from math import cos, sin, pi

OUT = Path(__file__).resolve().parents[1] / 'public/art'
OUT.mkdir(parents=True, exist_ok=True)
boxes = []

def block(x,y,z,w,d,h,c):
    boxes.append((x,y,z,w,d,h,ImageColor.getrgb(c)))

def eye(x,y,z,size=1):
    block(x,y,z,size,.28,size*1.15,'#fef6df')
    block(x+.05,y+.29,z+.06,size*.59,.18,size*.84,'#20222c')
    block(x+.12,y+.48,z+size*.61,size*.19,.07,size*.21,'#fff9ee')

def shade(c,f): return tuple(min(255,round(v*f)) for v in c)
def project(c):
    x,y,z=c
    return (x-y*.76,x*.32+y*.45-z)
def render(name):
    faces=[]
    for x,y,z,w,d,h,col in boxes:
        a,b,c=x+w,y+d,z+h
        depth=x+w*.5+y+d*.5+z+h*.5
        surfaces=[
          ([(a,y,z),(a,b,z),(a,b,c),(a,y,c)],.71),
          ([(x,b,z),(a,b,z),(a,b,c),(x,b,c)],.91),
          ([(x,y,c),(a,y,c),(a,b,c),(x,b,c)],1.15)]
        for i,(points,factor) in enumerate(surfaces):
            faces.append((depth+i*.001,[project(p) for p in points],shade(col,factor)))
    xs=[p[0] for _,ps,_ in faces for p in ps];ys=[p[1] for _,ps,_ in faces for p in ps]
    w,h=1440,1080
    scale=min((w-153)/(max(xs)-min(xs)),(h-108)/(max(ys)-min(ys)))
    ox=w/2-(min(xs)+max(xs))*scale/2;oy=h/2-(min(ys)+max(ys))*scale/2
    image=Image.new('RGBA',(w*2,h*2))
    draw=ImageDraw.Draw(image)
    for _,pts,col in sorted(faces,key=lambda t:t[0]):
        coords=[((ox+x*scale)*2,(oy+y*scale)*2) for x,y in pts]
        draw.polygon(coords,fill=col)
    image.resize((w,h),Image.Resampling.LANCZOS).save(OUT/(name+'.png'),optimize=True)
    boxes.clear()

def shoes(x,y,col):
    block(x-.4,y-.3,0,2.4,2.9,.52,'#e8e4cf')
    block(x-.32,y-.22,.52,2.25,2.8,.54,col)
    block(x+.05,y-.12,1,1.65,1.47,.45,col)
    for offset in (.1,.63):block(x+.19,y+offset,1.45,1.3,.18,.1,'#f4f0e2')

# Shark runner: serrated fins, a two-tone snout and three trainers.
for x,y in [(1.4,-.2),(5.8,-.6),(3.7,3.3)]:
    shoes(x,y,'#296bfa');block(x+.3,y+.27,1.45,1,1,2,'#5288af')
block(1,0,3.1,6,3.3,2.4,'#699ec2');block(.1,.4,3.2,1.5,2.8,1.5,'#93b7c9')
block(-1,.65,3,2,2.7,.75,'#cdd6ca');block(1.4,.3,2.6,4.7,2.7,.55,'#ccd9d6')
block(2.3,.2,5.15,3.8,2.8,.7,'#79a8bd')
block(4.8,.8,5.8,1.4,1,1,'#5290ad');block(5.3,.85,6.7,.85,.9,.85,'#47849f')
block(6.8,1,3.7,1.6,1.7,1.2,'#5793af');block(8.1,.95,4.7,.63,1.7,1.38,'#659fb7')
block(8.1,.95,3.05,.64,1.7,.66,'#659fb7')
eye(1.28,3.32,4.35,.82)
for x in (2.7,3.1,3.5):block(x,3.33,3.83,.15,.13,.82,'#487998')
block(4.1,3.24,3.65,1.3,1.2,.45,'#48819b');block(5.1,4.1,3.45,.82,.7,.31,'#48819b')
render('shark-runner')

# A watermelon rind, four feet, ears and an articulated elephant trunk.
for x in (1,4.8):
 for y in (.1,3):block(x,y,.4,1.25,1.35,2.2,'#47976c');block(x,y,0,1.25,1.6,.45,'#e5bc99')
block(.45,0,2,6.1,4.3,3,'#5ca74c');block(1.1,.1,4.9,4.9,4.1,.8,'#8cbc5e')
for x in (1.6,3.5,5.3):block(x,4.3,2.1,.55,.13,2.9,'#2e815a');block(x,.1,5.7,.5,4.05,.13,'#548d45')
block(-1.6,2.2,2.3,3.15,3,2.85,'#ea8185');block(-1.6,2.1,5.1,3.15,2.9,.47,'#83bd5f')
block(.95,4.65,3.12,1.3,.9,2.15,'#70aa5d');block(1.18,5.55,3.44,.72,.11,1.25,'#f3ab99')
block(-1.65,4.15,1.1,.86,1.3,2,'#e79597');block(-2.34,4.1,.9,1.05,1.35,.76,'#efab99')
block(-.32,5,2,.52,.55,.96,'#f3e1bf')
eye(-.21,5.2,3.82,.62)
for x in (-1.13,.68):block(x,5.21,3.28,.24,.12,.32,'#733d49')
render('melon-elephant')

# A footed coffee cup with an open handle and pleated tutu.
for x in (1.2,3.6):block(x,1.8,.3,.62,.67,2.15,'#d99982');block(x-.3,1.75,0,1.25,1.04,.46,'#d17690')
for x,y in ((-.2,1),(1,0),(2.4,-.2),(3.8,.1),(4.3,1.4),(3.5,2.8),(2.1,3.2),(.6,2.8)):
 block(x,y,2.25,1.5,1.35,.67,'#ed9db4')
block(1,.7,2.8,3.2,2.5,2,'#d27698');block(.2,.2,4.8,4.7,3.4,2.95,'#e8d7b4')
block(-.03,-.02,7.65,5.1,3.85,.37,'#fff1c6');block(.39,.4,8.02,4.26,2.98,.11,'#985d3f')
for x,y,w in [(1,1,2.8),(1.3,2,2), (2.6,1.45,1.05)]:block(x,y,8.13,w,.32,.08,'#efcd8d')
block(4.8,.5,5.15,1.55,.7,.61,'#e8d7b4');block(5.85,.5,5.6,.51,.7,1.73,'#e8d7b4');block(4.78,.5,7.12,1.4,.7,.55,'#e8d7b4')
eye(1,3.6,6.1,.63);eye(3.1,3.6,6.1,.63)
block(2.1,3.61,5.55,.72,.2,.22,'#ba775a');render('coffee-dancer')

# Succulent elephant with pot boots, spines and a blossom.
for x,y in [(0,0),(3,0),(0,2.6),(3,2.6)]:
 block(x,y,0,1.15,1.1,1,'#b16b45');block(x-.1,y-.1,1,1.35,1.3,.43,'#da9461')
block(-.35,-.15,1.45,5.3,3.9,3.6,'#3f927b');block(.1,.13,5,4.45,3.2,.68,'#69ae86')
for x in (.3,1.65,3):block(x,3.76,1.7,.36,.2,3.1,'#74af76')
block(-1,1.3,3.5,2.6,3.8,2.25,'#78ae83');block(-1.15,4,1.85,.73,.9,2.1,'#65a383')
block(1.32,3.6,3.6,1.42,1.22,1.65,'#8fb585');eye(.18,5.1,4.44,.55)
for x,y in ((1,1.1),(1.6,.5),(2.1,1.2),(1.6,1.8)):block(x,y,5.7,.75,.7,.6,'#f590a0')
block(1.7,1.2,6.1,.55,.55,.5,'#f8bd55');render('cactus-herd')

# Gliding manta with triangular, stepped wings.
for x in range(5):
 reach=5-x
 block(x,-reach,2+x*.18,1.15,reach*2,.48,'#6d89d9' if x%2 else '#8bb6ef')
block(-1,-1.8,2.23,5.6,3.6,1.6,'#a2c6f5');block(3.8,-.7,2.45,4.2,1.35,.83,'#788ad8')
block(7.55,-.32,2.7,1.8,.7,.53,'#9d97e2')
eye(-.7,1.8,2.76,.67)
for x in (1,2.6):block(x,-.46,3.83,.9,1.2,.25,'#efe1a6')
render('sky-glider')

# Coral axolotl with a propeller and three pairs of gill fans.
block(0,0,1.55,5,3.2,2.15,'#f2a3a3');block(-1,0,2.6,3.55,3.9,2.25,'#fabbb1')
for x in (.3,3.35):
 for y in (-.1,2.35):block(x,y,.65,1,1.2,.94,'#ea9f97')
for y in (-.65,3.84):
 for i in range(3):
  block(i*.66,y,3.15+i*.63,.76,.86,1.1,'#d96586')
block(4.8,.85,1.85,2.95,1.42,1,'#e494a5');block(6.72,1,2.85,1,1.15,.76,'#d4799a')
eye(-.7,3.91,3.56,.55);eye(.92,3.91,3.56,.55)
block(.25,1.25,4.85,.6,.62,1.1,'#e4a34f')
block(-2.3,1.1,5.8,5.7,.85,.22,'#7dc6cf');block(.1,-.9,5.82,.85,4.4,.22,'#ffc568')
render('propeller-axolotl')

# A soft-edged cubic fleece around a dark sheep face.
for x in (.7,3.45):
 for y in (.5,2.85):block(x,y,0,.78,.8,1.8,'#646f80')
for x,y,z,w,d,h in ((-.4,0,2,5.3,3.85,2.45),(.1,.3,4.38,4.35,3.4,.8),(.3,-.3,1.55,3.85,4.1,.7)):
 block(x,y,z,w,d,h,'#dfe1d0')
for x in (.25,1.8,3.5):block(x,3.68,2.42,1.22,.5,1.43,'#eceddc')
block(-1.2,2,2.55,2.45,2.34,2.16,'#707a8a');block(-1.3,1.9,4.5,2.62,2.48,.75,'#f0ece0')
for x in (-1.78,1.08):block(x,2.5,3.55,.85,1.07,.61,'#8292a3')
eye(-.9,4.36,3.46,.47);eye(.34,4.36,3.46,.47)
render('cloud-sheep')

# Rocket bird, with stacked flame tiles, fins and an oversize helmet visor.
block(0,.4,2,4.6,3.9,4.15,'#dd805a');block(.4,.65,6.14,3.7,3.42,.65,'#edaa72')
block(.48,4.23,3.65,3.6,.43,2,'#506e89');block(.83,4.67,4.25,2.76,.22,.86,'#85c9cd')
block(1.47,4.65,3,1.4,1.3,.65,'#ffc355')
for x in (-1,4.35):block(x,.96,2.8,1.25,1.75,2.75,'#c66d59');block(x+.12,1.08,2.26,.97,1.5,.6,'#88a3ad')
for x in (.3,2.63):
 block(x,.88,1.4,1.75,2.22,.68,'#738391');block(x+.1,1, .55,1.5,1.94,.9,'#ffb656');block(x+.47,1.32,0,.84,.99,.58,'#f67947')
render('rocket-bird')

# Original hero miniatures based on the public spotlight silhouettes.
# Jetzilla: biped with swept wings, twin nacelles, a segmented tail and horn.
for x in (0,3.4):
    block(x,1,0,1.9,3,.7,'#ac6343')
    block(x+.15,1.25,.7,1.45,1.8,2.4,'#687773')
block(.25,.55,2.6,4.6,2.7,4.5,'#546a6c')
block(1,3.1,3,2.8,.6,3,'#b6b9a5')
for k in range(5):
    block(2-k*.16,-k*.9,2.8+k*.18,1.6-k*.2,1.2,.9,'#677f80')
for direction in (-1,1):
    for k in range(4):
        block(2+direction*(2+k),.3-k*.5,6.4+k*.25,1.4,1.65,.39,'#b5c5bf')
    block(2+direction*3.7,-.15,5.95,1.16,2.25,1.05,'#d78541')
block(.8,1.2,6.95,3.35,2.9,1.85,'#657e80')
block(1,3.8,6.8,3.1,1.7,.97,'#99a5a0')
for x in (1.1,3.15):
    eye(x,4.03,7.86,.58)
    block(x,.95,8.75,.5,.7,1.05,'#f1c05d')
render('jetzilla')

# Porcelain tank, open bowl, pedestal and raised singing head.
block(-.2,0,0,4.8,4.2,.62,'#bcc5cc')
block(.6,.3,.6,3.3,2.7,2.3,'#c4d4d9')
block(-.45,.1,2.3,5,4.6,1.45,'#d5e4e4')
block(-.7,.1,3.7,5.4,4.9,.55,'#f1f3df')
block(-.15,.6,4.25,4.3,3.8,.09,'#557779')
block(.35,-1,3.4,3.9,1.25,3.8,'#d3e2df')
block(.05,-1.2,7.15,4.5,1.65,.45,'#eaf2eb')
block(1.1,1.7,4.3,1.8,1.55,1.65,'#c89872')
block(.5,1.2,5.85,3.2,2.6,2.65,'#ccaa84')
block(.4,1.02,8.4,3.45,2.7,.52,'#48474a')
eye(.85,3.8,7.18,.6);eye(2.6,3.8,7.18,.6)
block(1.25,3.82,6.42,1.56,.14,.31,'#804f46')
render('skibidi-toilet')

# A three-headed black hound. Each head has a red collar and pointed ears.
for x in (.5,4.2):
    for y in (0,3.4):
        block(x,y,0,1.35,1.8,2.8,'#303b4d')
        block(x-.1,y+.1,0,1.6,2.1,.6,'#626e80')
block(0,0,2.4,5.9,4.8,2.7,'#303448')
for j,(x,z) in enumerate([(-1.4,5.2),(1.8,6.35),(5,5.15)]):
    block(x+.25,3.1,z-.95,1.85,1.3,1.65,'#a43d47')
    block(x,3.1,z,2.55,2,1.85,'#414b61')
    block(x+.25,5,z+.05,2.1,1.15,.89,'#616a7d')
    for dx in (0,1.92):
        block(x+dx,3.2,z+1.8,.63,.77,.88,'#313444')
        block(x+dx+.1,5.1,z+1.03,.36,.18,.35,'#ff654e')
block(3,-1.5,3.7,1.05,2.5,.85,'#454c60')
block(3,-2,4.3,.95,1.2,.97,'#ab4452')
render('cerberus')

# Kitsune: stepped white tail fan behind a low crimson-marked fox.
for dx,dy,dz in [(1.4,-1.2,.1),(1.4,-.9,.65),(1.1,-.7,1.15),(.65,-.5,1.55),
                 (.15,.1,1.68),(.55,.45,1.48),(1.05,.67,1.12),(1.25,.85,.72),(1.5,.8,.3)]:
    for step in range(4):
        x,y,z = 3.6+dx*step,1+dy*step,2.6+dz*step
        side = [1.05,1.48,1.87,1.28][step]
        fur = '#a92143' if step == 3 else '#dceaf0'
        block(x,y,z,side,side,side,fur)
for x,y in [(-.6,.15),(-.15,2.35),(2.6,0),(3,2.2)]:
    block(x,y,.15,.78,.9,1.7,'#d6e5e9')
    block(x,y,.75,.81,.92,.54,'#aa2947')
    block(x-.27,y-.02,0,1.12,1.08,.41,'#324455')
block(-.2,.1,1.65,4.2,3.05,1.95,'#dce7e9')
block(-1.5,.7,2.35,2.5,2.95,2.05,'#e2ecf0')
block(-2.14,1.45,2.51,1.05,2.02,.98,'#e2ecf0')
block(-2.34,2.3,2.78,.48,.96,.51,'#354358')
for y in (.85,2.7):
    block(-.84,y,4.36,1.15,.75,1.02,'#cfdde6')
    block(-.43,y+.08,5.35,.72,.53,.55,'#ad2e49')
block(-1.15,3.64,3.14,.76,.14,.26,'#a42647')
eye(-.86,3.64,3.56,.43)
for x in (.2,.89,1.59):
    block(x,3.13,2.74,.36,.2,.56,'#b73050')
render('kitsune')

# A broad-shouldered gorilla balanced on long knuckles, wearing copper regalia.
for x in (.25,3.15):
    block(x,-.15,.35,1.85,2.65,2.3,'#243144')
    block(x-.05,1.05,.04,1.95,2.05,.68,'#30394b')
block(.22,.04,2.05,4.9,3.57,4.26,'#242936')
block(.4,3.38,2.13,4.5,.55,1.21,'#c85f29')
block(1.46,3.92,2.05,2.26,.46,1.39,'#ebaa50')
block(2.1,4.37,2.28,1.03,.14,.9,'#9f472d')
for x in (-1.48,4.85):
    block(x,.72,4.4,1.9,2.89,2.02,'#282c3a')
    block(x-.06,1.05,5.7,2.02,2.56,.52,'#d99132')
    block(x-.25,1.67,2.05,2.09,2.67,2.72,'#28303e')
    block(x-.31,2.03,1.46,2.22,2.63,.62,'#ad5429')
    block(x-.22,2.25,.11,2.12,2.72,1.35,'#263348')
    for finger in range(3):
        block(x-.15+finger*.65,4.85,.02,.52,.39,.48,'#435063')
block(1.06,1.37,6.12,3.2,2.91,2.27,'#303142')
block(1.3,4.15,6.22,2.72,.8,1,'#91615e')
for x in (1.48,3.24):
    eye(x,4.27,7.38,.49)
    block(x-.12,4.25,7.88,.86,.32,.25,'#442f38')
block(1.2,1.55,8.34,3.02,2.61,.56,'#e5a536')
for x,y in [(1.2,1.59),(3.64,1.59),(1.2,3.49),(3.64,3.49),(2.49,3.55)]:
    block(x,y,8.9,.55,.55,.89,'#efb947')
block(2.34,4.15,8.47,.57,.16,.35,'#bc4042')
render('kingorilla')

# Pineapple dragon: crown of leaves, stepped golden belly and lime-edged wings.
for x in (.1,2.65):
    block(x,1.07,.42,1.02,1.42,1.15,'#85aa39')
    block(x-.24,1.32,.03,1.49,1.94,.46,'#a2b346')
block(.12,.2,1.41,3.62,3.09,2.87,'#d2a23b')
block(.63,2.99,1.7,2.6,.64,2.32,'#e3af43')
for x,z in [(.95,2.03),(2.3,2.03),(1.65,3.03)]:
    block(x,3.59,z,.34,.12,.3,'#ac8534')
for sign in (-1,1):
    for k in range(3):
        x=1.3+sign*(1.96+.7*k)
        block(x,-.15-.6*k,3.2+.58*k,1.25,1.1,1.37,'#bd8c31')
        block(x,-.23-.6*k,4.45+.58*k,1.28,1.22,.41,'#82a937')
block(1.02,-1.75,1.49,1.72,2.18,.97,'#acc144')
block(1.35,-2.58,1.9,1.02,1.16,1.02,'#87a939')
block(.15,.8,4.04,3.35,3.19,2.48,'#93be3b')
block(.48,3.62,4.14,2.55,1.49,1.16,'#b0c447')
for x in (.66,2.44):
    eye(x,3.98,5.56,.52)
    block(x+.06,4.88,5.06,.34,.15,.2,'#687a32')
for dx,dy,steps in [(-.62,.14,3),(.62,.13,3),(.02,-.65,3),(-.35,-.31,4),(.27,.32,4),(.04,0,5)]:
    for k in range(steps):
        width=max(.38,1.05-.14*k)
        block(1.54+dx*k,1.75+dy*k,6.4+.65*k,width,.7,.93,'#537d35' if k%2 else '#73983c')
render('dragonini-ananasini')

# A blue elephant beneath a ridged coconut shell, with two forward-curving tusks.
for x,y in [(.05,.13),(.1,2.8),(3.53,.18),(3.63,2.86)]:
    block(x,y,.42,1.08,1.29,2.25,'#4a6d8d')
    block(x-.14,y-.03,.03,1.4,1.54,.47,'#587b9a')
block(0,0,2.39,5.23,4.18,2.64,'#577d93')
block(1.21,-.12,2.66,4.21,4.44,2.65,'#624738')
block(1.61,.35,5.22,3.47,3.61,.65,'#795b43')
for x in (2.03,3.28,4.45):
    block(x,4.25,3.1,.24,.13,1.88,'#927055')
    block(x,.55,5.87,.22,3.07,.13,'#927055')
block(-1.43,1.01,2.61,2.95,3.46,2.81,'#6288a3')
block(.68,3.7,3.05,1.56,1.03,2.05,'#557a99')
block(.99,4.66,3.38,.89,.16,1.31,'#6c8fa6')
eye(-.72,4.47,4.45,.45)
block(-1.57,2.68,1.05,.94,1.13,2.2,'#668ba2')
block(-2.17,2.65,.87,.92,1.18,.73,'#7597aa')
for y in (1.48,3.97):
    block(-1.68,y,2.58,.61,.43,1.06,'#eee6cf')
    block(-2.27,y,2.19,.79,.49,.57,'#eee6cf')
    block(-2.73,y+.04,2.37,.56,.4,.39,'#f4eed9')
render('cocofanto-elefanto')
