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

## The Lomba offices

```
pip install OpenEXR opencv-python-headless
python3 icons3.py res=300 spp=64      # briefcase, bulb, surfboards, globe, coins (crop them the way prep.py does)
bash office.sh                        # all rooms and people, day and evening, about 20 minutes on 2 cores
python3 prep_office.py                # paints the 7 offices and saves ../of-*.webp
python3 inject_office.py ../../office.js   # writes the places on the parts sheet into office.js
```

- `office_lib.py` has the camera and light (straight from the front, 32 degrees from above) and the clay people, chairs and desks. `office.py` makes the room in strips: wall, floor, team rug, sofas. `office_parts.py` makes everything that moves around: 14 heads without a face, bodies, desks, bean bags, crown, cup, cards.
- Walls, curtains, sofas and shirts are rendered in a neutral colour and painted in `prep_office.py`, so a new office colour needs no new render: change `OFFICE` there.
- One floor board is 35 px at 150 px per unit (42 px in the saved pictures). Keep that, or the strips no longer fit together.
- A new office needs: a colour in `OFFICE`, its own thing in `office.py` (kind=top), an icon, a line in `LIFT` in `office.js`, and its name in the picture list in `sw.js`.
