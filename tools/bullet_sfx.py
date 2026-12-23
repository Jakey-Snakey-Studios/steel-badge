"""Cuts the bullet strikes in sfx/ (bmetal, bstone, bcar) from recorded CC0 Freesound takes in the Game Assets library.
python tools/bullet_sfx.py "<Game Assets>/Audio/Impacts and Destruction/Freesound CC0" """
import re, subprocess, sys
SRC = {'bmetal': ('bullet-impacts_pushkin_144444.mp3', '', [(0.02, .33), (3.83, .29), (3.43, .22), (7.57, .21), (11.07, .7), (10.36, .5)]),
       'bstone': ('bullets-hit_Woodingp_116645.mp3', '', [(0.14, .38), (1.18, .6), (4.06, .6), (6.31, .38), (7.95, .6)]),
       'bcar': ('bullet-hits-the-car_BorekPL_399550.mp3', 'afftdn=nr=14:nf=-38,', [(0.11, .6), (1.74, .6), (3.67, .6)])}
for name, (f, pre, cuts) in SRC.items():
    for i, (at, n) in enumerate(cuts, 1):
        af = f'{pre}atrim={at}:{at + n},asetpts=PTS-STARTPTS,highpass=f=70,afade=t=in:d=0.002,afade=t=out:st={n * .5:.3f}:d={n * .5:.3f}'
        run = lambda a, *o: subprocess.run(['ffmpeg', '-hide_banner', '-y', '-i', f'{sys.argv[1]}/{f}', '-ac', '1', '-ar', '44100', '-af', a, *o], capture_output=True, text=True, check=True).stderr
        peak = float(re.search(r'max_volume: ([-\d.]+)', run(af + ',volumedetect', '-f', 'null', '-'))[1])
        run(f'{af},volume={-1.5 - peak:.2f}dB', '-b:a', '112k', f'sfx/{name}{i}.mp3')
        print(name + str(i), 'gain', round(-1.5 - peak, 1))
