"""0.21.0 sounds: the Magnum and Buckshot shots and the body blows under each hit, cut from recorded takes. python tools/heavy_sfx.py "<Game Assets>/Audio" <out folder>"""
import glob, subprocess, sys, os
A, O = sys.argv[1], sys.argv[2]; os.makedirs(O, exist_ok=True)
def cut(pat, out, at, n, af, fo, fd, lufs=-15):
    f = glob.glob(os.path.join(A, *pat))[0]; subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', str(at), '-t', str(n), '-i', f, '-map_metadata', '-1', '-ac', '1', '-af', f'{af}afade=t=in:d=0.002,afade=t=out:st={fo}:d={fd},loudnorm=I={lufs}:TP=-1.5', '-ar', '44100', '-b:a', '112k', os.path.join(O, out + '.mp3')], check=True); print(out, os.path.getsize(os.path.join(O, out + '.mp3')))
cut(['Weapons', 'Pole Position - Desert Eagle*', '*FIRING - Take 1*'], 'rmag', 9.995, 1.4, 'bass=g=3:f=90,', 0.35, 1.05)
cut(['Weapons', 'Pole Position - Franchi*', '*Semi*'], 'rbuck', 8.35, 1.3, 'bass=g=3:f=90,', 0.35, 0.95)
for i, k in enumerate(['punch_general_body_impact_03', 'punch_grit_wet_impact_05', 'punch_blocked_02']): cut(['_feel-2026-12-26', 'sonniss', 'Gamemaster*Punch Sound Pack', k + '.wav'], f'thump{i + 1}', 0, 0.45, 'lowpass=f=2400,bass=g=4:f=100,', 0.2, 0.25, -17)
