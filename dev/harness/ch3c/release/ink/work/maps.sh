#!/bin/bash
# maps.sh base|build clouds times [size] [--mobile]: the four squid's waters
W=/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/ink/work; v=$1; c=$2; export TIMES=$3 SIZE=${4:-laptop} CLOUDS=$c
MAP=reef AT=-80,-24,0,0.6 RAD=2.3 TAG=$v-squib$c$4 $W/run.sh $v look.js $5
MAP=reef AT=80,-53,80,2.4 RAD=3.3 GLOW=1 TAG=$v-jetter$c$4 $W/run.sh $v look.js $5
MAP=rime AT=-120,-20,0,0.8 RAD=2.4 TAG=$v-shiver$c$4 $W/run.sh $v look.js $5
MAP=waterville AT=-160,-12,0,0 RAD=2.2 TAG=$v-wvsquid$c$4 $W/run.sh $v look.js $5
