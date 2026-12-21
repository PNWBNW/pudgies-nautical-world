for k in 0.08 0.12; do for w in 0.2 0.24; do for g in 1 1.25; do for hf in 0.4 0.5; do
 r=$(KICK=$k WRONG=$w PULL=0.8 GAIN=$g HALF=$hf N=400 node sim.js | awk '{printf "%s:%s/%s %s ", $1, $3, $5, $9}')
 echo "K$k W$w G$g H$hf | $r"; done; done; done; done
