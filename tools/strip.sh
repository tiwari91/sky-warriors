#!/bin/sh
# Join the pictures of a folder into one sheet: strip.sh <folder> <columns> <out.jpg>
n=$(ls "$1"/*.jpg | wc -l); r=$(( (n + $2 - 1) / $2 ))
nice ffmpeg -loglevel error -y -pattern_type glob -i "$1/*.jpg" -vf "scale=640:-1,tile=$2x$r:padding=4" -frames:v 1 -update 1 "$3"
