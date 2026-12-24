#!/bin/bash
# all pictures of the 3D Lomba office (about 20 minutes on 2 cores). Then: python3 prep_office.py && python3 inject_office.py ../../office.js
cd "$(dirname "$0")"
for t in day eve; do
  python3 office_parts.py t=$t spp=36
  for k in top lounge floor team; do python3 office.py kind=$k t=$t spp=36; python3 office.py kind=$k t=$t mask=1; done
  for o in lomba kuliah kandui cuan ukm karier belajar; do
    B=3.45,5.3; case $o in lomba|kuliah) B=2.05,5.3;; ukm|cuan) if [ $t = eve ]; then B=2.05,5.3; fi;; esac
    python3 office.py kind=top t=$t off=$o spp=36 border=$B out=out/of_top_${t}_$o; python3 office.py kind=top t=$t off=$o border=$B out=out/of_top_${t}_$o mask=1
  done
done
echo ALLDONE
