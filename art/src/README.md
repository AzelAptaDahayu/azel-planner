# How Pita and her room are made

Blender scripts (Python, no Blender window needed). They render the pictures in the folder above.

```
pip install bpy pillow numpy          # Blender as a Python module (made with 5.3)
mkdir -p out
# put fredoka700.ttf (Google Fonts, OFL) next to these files for the letters on the icons
python3 room.py t=morning pita=0 res=1160 spp=56 out=out/F_morning_empty.png
python3 room.py t=evening pita=0 res=1160 spp=56 out=out/F_evening_empty.png
python3 room.py t=evening pita=1 res=1160 spp=56 out=out/F_evening.png      # only used to find the crop
python3 room.py t=late    pita=0 res=1160 spp=64 out=out/F_late_empty.png
python3 room.py t=night   pita=1 res=1160 spp=56 out=out/F_night.png        # Pita asleep
python3 garden.py          res=1160 spp=56 out=out/F_garden.png
python3 garden.py t=late   res=1160 spp=64 out=out/F_garden_late.png
python3 pitas.py res=460 spp=56       # one body without a face per mood, and the ribbon
python3 icons.py res=300 spp=64 && python3 icons2.py res=300 spp=64
python3 prep.py                       # crop, shrink and save as ../*.webp
```

- `room.py` and `garden.py` use the same camera, so every picture lines up and Pita stands on the same spot.
- Pita's body has no face on purpose: `pita.js` draws the face live on top, so she can blink and talk.
- After changing a picture, bump `VERSION` in `sw.js`.
