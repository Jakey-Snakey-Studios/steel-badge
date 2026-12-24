#!/bin/sh
# Cuts the powered-round sounds from recorded Sonniss GDC takes: sh tools/rounds_sfx.sh "<Game Assets>/Audio"
A="$1"
cut() { ffmpeg -hide_banner -loglevel error -y -ss "$3" -i "$1" -vn -map_metadata -1 -ac 1 -ar 44100 -af "atrim=0:$4,asetpts=PTS-STARTPTS,$5afade=t=in:d=0.002,afade=t=out:st=$6:d=$7,loudnorm=I=-15:TP=-1.5" -ar 44100 -b:a 112k "sfx/$2.mp3"; }
cut "$A/Weapons/BluezoneCorp - Sci Fi Weapon/Bluezone_BC0295_sci_fi_weapon_cannon_shot_002.wav" rhex 0 1.0 "" 0.45 0.55 &
cut "$A/Weapons/Pole Position - Lynx 50 Cal Sniper Rifle/Lynx 50 - FIRING - Take 2 - 4m Left - CSS5.wav" rap 8.97 1.3 "highpass=f=45," 0.3 1.0 &
cut "$A/Weapons/BluezoneCorp - Sci Fi Weapon/Bluezone_BC0295_sci_fi_weapon_gun_shot_008.wav" rric 0 0.8 "" 0.3 0.5 &
cut "$A/Weapons/Rescopic Sound - Sci-Fi Energy Weapons/SCIWeap_Shot Pulse YR 05_RSCPC_SFEW.wav" rarc 0.03 1.1 "" 0.4 0.7 &
cut "$A/Weapons/Rescopic Sound - Sci-Fi Energy Weapons/SCIWeap_Reload Compact O 01_RSCPC_SFEW.wav" rload 0.02 1.7 "" 1.3 0.4 &
cut "$A/Anime, Arcade and UI/344 Audio - Elemental Palette Designed Vol. 1/WINDDsgn_Wind, Rush, Whoosh, Long x5 01_344 Audio_Elemental Palette Designed Vol 1.wav" rinc 0.04 0.9 "lowpass=f=2600," 0.4 0.5 &
Z="$A/Impacts and Destruction/BluezoneCorp - High Voltage/Bluezone_BC0299_electricity_surge_discharge_electrical_arc_crackling_002_01.wav"
cut "$Z" zap1 0.04 0.6 "" 0.35 0.25 &
cut "$Z" zap2 1.26 0.6 "" 0.35 0.25 &
wait
