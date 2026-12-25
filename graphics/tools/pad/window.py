# Pictures of and clicks into the whole virtual screen, the browser's own little windows included. Xvfb runs on :77 with -fbdir <dir>.
#   window.py <dir> shot out.png | click x y
import ctypes,sys,struct,zlib,time
where,what,*rest=sys.argv[1:]
if what=='shot':
    b=open(where+'/Xvfb_screen0','rb').read();h=struct.unpack('>25I',b[:100]);W,H,bpl,nc=h[4],h[5],h[12],h[19];o=h[0]+nc*12;rows=b''
    for y in range(H):
        r=b[o+y*bpl:o+y*bpl+W*4];px=bytearray(W*3);px[0::3]=r[2::4];px[1::3]=r[1::4];px[2::3]=r[0::4];rows+=b'\0'+bytes(px)
    c=lambda t,x:struct.pack('>I',len(x))+t+x+struct.pack('>I',zlib.crc32(t+x))
    open(rest[0],'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',W,H,8,2,0,0,0))+c(b'IDAT',zlib.compress(rows,1))+c(b'IEND',b''))
else:
    X=ctypes.CDLL('libX11.so.6');X.XOpenDisplay.restype=ctypes.c_void_p;X.XOpenDisplay.argtypes=[ctypes.c_char_p];d=ctypes.c_void_p(X.XOpenDisplay(b':77'))
    T=ctypes.CDLL('libXtst.so.6')
    T.XTestFakeMotionEvent(d,-1,int(rest[0]),int(rest[1]),0);X.XFlush(d);time.sleep(.2)
    for on in (1,0):T.XTestFakeButtonEvent(d,1,on,0);X.XFlush(d);time.sleep(.06)
    X.XSync(d,0)
