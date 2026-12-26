from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
import argparse

SIZE = 4096
OUT = Path(__file__).resolve().parent / "textures"

def noise_field(rng, size, scale):
    w=max(2,size//scale)
    small=rng.random((w,w),dtype=np.float32)
    im=Image.fromarray(np.uint8(small*255)).resize((size,size),Image.Resampling.BICUBIC)
    return np.asarray(im,dtype=np.float32)/255.0

def make_texture(name, base, seed, style):
    rng=np.random.default_rng(seed)
    n1=noise_field(rng,SIZE,8); n2=noise_field(rng,SIZE,32); n3=noise_field(rng,SIZE,128)
    yy,xx=np.mgrid[0:SIZE,0:SIZE].astype(np.float32)
    if style=="water":
        wave=(np.sin(xx*.035+np.sin(yy*.012)*3)+np.sin(yy*.048+xx*.009))*.5
        detail=(n1-.5)*.22+(n2-.5)*.18+(n3-.5)*.12+wave*.08
        channels=[.5+detail*.55,.5+detail*.35,.95+detail*.15]
    elif style=="sand":
        detail=(n1-.5)*.36+(n2-.5)*.22+(n3-.5)*.16
        speck=(rng.random((SIZE,SIZE))>.997).astype(np.float32)*.22
        channels=[base[0]+detail+speck,base[1]+detail*.88+speck*.8,base[2]+detail*.7+speck*.5]
    elif style=="rock":
        detail=(n1-.5)*.42+(n2-.5)*.28+(n3-.5)*.18
        crack=np.clip(np.abs(np.sin(xx*.014+np.sin(yy*.011)*4))-.93,0,1)*.16
        channels=[base[0]+detail-crack,base[1]+detail*.9-crack,base[2]+detail*.8-crack]
    elif style=="wood":
        grain=np.sin(xx*.055+np.sin(yy*.006)*7)*.055+np.sin(xx*.16+yy*.008)*.025
        detail=(n1-.5)*.2+(n2-.5)*.1+(n3-.5)*.06+grain
        channels=[base[0]+detail,base[1]+detail*.75,base[2]+detail*.52]
    else:
        scale=np.sin(xx*.075+np.sin(yy*.05)*.4)*.045
        detail=(n1-.5)*.16+(n2-.5)*.1+(n3-.5)*.06+scale
        channels=[base[0]+detail,base[1]+detail,base[2]+detail]
    arr=np.stack([np.clip(c,0,1) for c in channels],axis=-1)
    Image.fromarray(np.uint8(arr*255),"RGB").save(OUT/name,"JPEG",quality=94,subsampling=0,optimize=True)

def main():
    OUT.mkdir(exist_ok=True)
    make_texture("water_normal.jpg",(0,0,0),11,"water")
    make_texture("fish_scale.jpg",(.57,.62,.60),22,"fish")
    make_texture("sand_albedo.jpg",(.68,.57,.40),33,"sand")
    make_texture("rock_albedo.jpg",(.36,.39,.37),44,"rock")
    make_texture("wood_albedo.jpg",(.42,.26,.15),55,"wood")
    print("Selesai: 5 tekstur JPG 4096x4096 tersimpan di",OUT)

if __name__=="__main__":
    main()
