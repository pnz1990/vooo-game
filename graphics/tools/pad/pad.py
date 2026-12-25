# A virtual Switch pad as licensed makers build them (Bluetooth style, vendor 0, product 0), for Linux and as root:
#   sudo python3 -I tools/pad/pad.py [name] [serial]
# Lines on port 7070:  b <bits>   h <hat 0-8>   s <lx> <ly> <rx> <ry> (0..65535)   quit
import os,struct,socket,sys,time,glob
rd=bytes.fromhex('05010905a1010601ff8521092175089530810285300930750895308102853109317508966901810285320932750896690181028533093375089669018102853f05091901291015002501750195108102050109391500250775049501814205097504950181010501093009310933093416000027ffff00007510950481020601ff85010901750895309102851009107508953091028511091175089530910285120912750895309102c0')
name=(sys.argv[1] if len(sys.argv)>1 else 'Lic2 Pro Controller').encode();uniq=(sys.argv[2] if len(sys.argv)>2 else '98:b6:e9:00:00:01').encode()
nodes=lambda:set(glob.glob('/dev/hidraw*')+glob.glob('/dev/input/*'))
before=nodes()
fd=os.open('/dev/uhid',os.O_RDWR)
os.write(fd,struct.pack('<I128s64s64sHHIIII4096s',11,name,b'virtual',uniq,len(rd),5,0,0,1,0,rd))
time.sleep(1)
new=[p for p in nodes() if p not in before]
for p in new:
    if not os.path.isdir(p):os.chmod(p,0o666)
print('made',new,flush=True)
st=dict(b=0,h=8,s=[32768]*4)
def send():
    r=struct.pack('<BHB4H',0x3f,st['b'],st['h'],*st['s']);os.write(fd,struct.pack('<IH4096s',12,len(r),r))
srv=socket.socket();srv.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1);srv.bind(('127.0.0.1',7070));srv.listen(4)
srv.settimeout(1800)
while True:
    try:c,_=srv.accept()
    except socket.timeout:break
    data=c.recv(200).decode().split()
    if data and data[0]=='quit':c.close();break
    if data:
        if data[0]=='b':st['b']=int(data[1])
        if data[0]=='h':st['h']=int(data[1])
        if data[0]=='s':st['s']=[int(x) for x in data[1:5]]
        send()
    c.send(b'ok');c.close()
os.write(fd,struct.pack('<I',1));os.close(fd)
