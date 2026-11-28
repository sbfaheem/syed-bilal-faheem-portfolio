"""Original procedural hero motion, no imported textures, video or music.
Optional regeneration: Python + numpy + opencv-python + ffmpeg.
"""
from pathlib import Path
import subprocess
import numpy as np
import cv2

S=720; FPS=24; N=192
OUT=Path(__file__).resolve().parents[1]/'public/assets/visuals'
OUT.mkdir(parents=True,exist_ok=True)
Y,X=np.mgrid[:S,:S].astype(np.float32); X=(X-S/2)/(S/2); Y=(Y-S/2)/(S/2)
rad=X*X+Y*Y
base=np.empty((S,S,3),np.float32); base[:]=[14,10,11] # BGR
base+=np.exp(-rad*4.2)[...,None]*np.array([28,6,17],np.float32)
edge=np.clip((1-np.sqrt(rad))/.14,0,1)[...,None]
a=np.linspace(0,2*np.pi,241); rng=np.random.default_rng(2026)
stars=rng.uniform(-.97,.97,(115,2)); ph=rng.uniform(0,2*np.pi,115)

def render(k):
    t=2*np.pi*k/N; bg=base.copy(); core=np.zeros((S,S,3),np.uint8); spark=np.zeros_like(core)
    for i,(x,y) in enumerate(stars):
        if x*x+y*y>.90 or x*x+y*y<.19: continue
        f=.35+.65*(.5+.5*np.sin(2*t+ph[i]))**3
        cv2.circle(spark,(int((x+1)*S/2),int((y+1)*S/2)),1,(int(145*f),int(60*f),int(110*f)),-1,cv2.LINE_AA)
    for j in range(18):
        p=j*2.399963; q=j*.73
        # warped, intersecting 3-D magnetic filaments; integer frequencies close the loop
        r=1+.045*np.sin(5*a+q+2*t)+.05*np.cos(3*a+p-t)
        x=r*np.cos(a); y=r*np.sin(a); z=.14*np.sin(3*a+q+t)+.08*np.sin(7*a-p-2*t)
        tilt=.17+.97*np.sin(p); yaw=q+.27*np.sin(t+p)
        y,z=y*np.cos(tilt)-z*np.sin(tilt),y*np.sin(tilt)+z*np.cos(tilt)
        x,z=x*np.cos(yaw)+z*np.sin(yaw),-x*np.sin(yaw)+z*np.cos(yaw)
        # slow orbital roll
        theta=.24*np.sin(t); x,y=x*np.cos(theta)-y*np.sin(theta),x*np.sin(theta)+y*np.cos(theta)
        scale=226*(4.7/(4.7-z)); xx=S/2+x*scale; yy=S/2+y*scale
        pts=np.round(np.stack([xx,yy],axis=-1)).astype(np.int32)
        lum=.52+.48*(.5+.5*np.sin(q+t))
        color=(int(245*lum),int((95+32*(j%3))*lum),int((178+20*(j%3))*lum))
        cv2.polylines(core,[pts],True,color,1 if j%4 else 2,cv2.LINE_AA)
        for offset in [0,111] if j%3==0 else [0]:
            idx=(int(k*len(a)/N)+j*17+offset)%240
            cv2.circle(spark,tuple(pts[idx]),2,(255,205,250),-1,cv2.LINE_AA)
    low=cv2.resize(core,(S//4,S//4),interpolation=cv2.INTER_AREA)
    wide=cv2.resize(cv2.GaussianBlur(low,(0,0),8),(S,S),interpolation=cv2.INTER_LINEAR).astype(np.float32)
    med=cv2.GaussianBlur(core,(0,0),5).astype(np.float32)
    fine=cv2.GaussianBlur(core,(0,0),1.6).astype(np.float32)
    img=bg+wide*6.6+med*2.6+fine*.9+core.astype(np.float32)*.74+spark.astype(np.float32)*.9
    img=np.clip(img,0,255); img=img*edge+np.array([14,10,11],np.float32)*(1-edge)
    return img.astype(np.uint8)

poster=render(24); cv2.imwrite(str(OUT/'hero-energy-poster.webp'),poster,[cv2.IMWRITE_WEBP_QUALITY,86])
cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','bgr24','-video_size',f'{S}x{S}','-framerate',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',str(OUT/'hero-energy.mp4')]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(N): p.stdin.write(render(i).tobytes())
p.stdin.close(); assert p.wait()==0
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(OUT/'hero-energy.mp4'),'-c:v','libvpx-vp9','-crf','34','-b:v','0','-deadline','good','-cpu-used','4','-row-mt','1','-an',str(OUT/'hero-energy.webm')],check=True)
