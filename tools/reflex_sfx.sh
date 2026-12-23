#!/bin/sh
# Cuts the Reflex sounds from recorded Sonniss GDC takes: sh tools/reflex_sfx.sh "<Game Assets>/Audio"
W="$1/Impacts and Destruction"; T='silenceremove=start_periods=1:start_threshold=-38dB'
cut() { ffmpeg -hide_banner -loglevel error -y -i "$1" -vn -map_metadata -1 -ac 1 -ar 44100 -af "$T,atrim=0:$3,asetpts=PTS-STARTPTS,$4afade=t=out:st=$5:d=$6,loudnorm=I=-16:TP=-1.5" -ar 44100 -b:a 112k "sfx/$2.mp3"; }
cut "$W/Mechanical Wave - Cinematic Feel/WHSH_Sci-Fi Heavy Whoosh_MWSFX_CF 29.wav" rxin 2.6 "" 1.4 1.2 &
cut "$W/Rescopic Sound - Distinct Whooshes/WHSH_Pure SciFi-Whoosh Fast 03_RSCPC_DW.wav" rxout 1.3 "" 0.7 0.6 &
cut "$W/Rescopic Sound - Distinct Whooshes/WHSH_Deviant-Whoosh Flabby Slow 09_RSCPC_DW.wav" bpass1 0.9 "highpass=f=250," 0.4 0.5 &
cut "$W/Rescopic Sound - Distinct Whooshes/WHSH_Airy-Whoosh Wind Gust 11_RSCPC_DW.wav" bpass2 0.9 "highpass=f=250," 0.4 0.5 &
wait
