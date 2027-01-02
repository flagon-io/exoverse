# The game in one street, on each chip by itself: bash series.sh <scratch folder> <lat,lon> <lat,lon to look at> "<card> <step>"...
S=$1 FROM=$2 TO=$3; shift 3; cd "$(dirname "$0")"
for what in "$@"; do
  set -- $what
  PROFILE=$S/chrome-$1 ONLY=${ONLY:-game,bare,paced,alone,tiny} ROUNDS=${ROUNDS:-3} PROFILE_CPU=1 PATIENCE=${PATIENCE:-100} MEASURE=${MEASURE:-5} SAY=1 node game.mjs $1 $2 $FROM $TO $S/out walk
done
echo SERIES DONE
