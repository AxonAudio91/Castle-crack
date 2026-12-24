import cairo
S=192; c=cairo.RecordingSurface(cairo.CONTENT_COLOR_ALPHA, cairo.Rectangle(0,0,S,S)); x=cairo.Context(c)
def col(h): x.set_source_rgb(*[int(h[i:i+2],16)/255 for i in (0,2,4)])
def poly(pts,h):
    x.move_to(*pts[0])
    for p in pts[1:]: x.line_to(*p)
    x.close_path(); col(h); x.fill()
def rect(a,b,w,h,k): x.rectangle(a,b,w,h); col(k); x.fill()
def oval(a,b,rx,ry,k):
    x.save(); x.translate(a,b); x.scale(rx,ry); x.arc(0,0,1,0,7); x.restore(); col(k); x.fill()
rect(0,0,S,S,'24405c'); oval(96,168,110,44,'8fd14f')
def tower(a,b,s,m,d):
    oval(a,b,34*s,13*s,d); rect(a-24*s,b-52*s,48*s,52*s,'e8e0d0'); rect(a+8*s,b-52*s,16*s,52*s,'bfb5a2')
    oval(a,b-52*s,32*s,10*s,d); poly([(a-30*s,b-56*s),(a,b-104*s),(a+30*s,b-56*s)],m)
    rect(a-7*s,b-22*s,14*s,22*s,d)
tower(46,150,0.72,'ff9b3d','a9520c'); tower(146,150,0.72,'b57bf0','62339a'); tower(96,168,1.25,'3fd0c9','12736f')
def png(n, path):
    o = cairo.ImageSurface(cairo.FORMAT_ARGB32, n, n); y = cairo.Context(o)
    y.scale(n / S, n / S); y.set_source_surface(c, 0, 0); y.paint(); o.write_to_png(path)
png(192, 'res/mipmap-xxxhdpi/icon.png')
import os
os.makedirs('web', exist_ok=True)
for n in (180, 192, 512): png(n, f'web/icona-{n}.png')
