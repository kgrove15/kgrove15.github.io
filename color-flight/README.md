# Color Flight

Fly through every color a screen can show, in CIELAB or as an RGB cube. It runs in the browser on a phone or a computer, with nothing to install.

## How to play

- **Start:** drag to turn the shape, then tap **Fly inside**. It plays best with the phone held sideways.
- **Fly on a phone:** the left thumb flies and the right thumb looks around. **View** holds the switches for brands, the cube's edges, **All visible**, **CMYK** and **Flip look**, which reverses the right thumb. **Full** hides the browser's bars where the browser allows it.
- **Fly on a computer:** W A S D to fly, E and Q for up and down, Shift for speed, drag to look, scroll to zoom.
- **Match a color:** fly from gray to the target. The clock starts on your first move, and you match at a CIEDE2000 difference of 1 or less.
- **Slice:** cut the shape by lightness, chroma and hue.
- **All visible:** a faint outline of every surface color the eye can see in daylight, around the part a screen can show. That inner shape has corners because it is the RGB cube, bent into CIELAB. The outline is the optimal color solid (MacAdam limits) for D65 and the CIE 1931 2 degree observer.
- **CMYK:** the colors a press can print, as a solid shape while the screen's shape turns to glass. Stripes mark the greens, blues and yellows that print reaches and a screen doesn't. The press condition is GRACoL 2013 on coated paper (CGATS 21-2, CRPC6), from the measured values in the public CGATS characterization file. They are carried from D50 to the game's D65 white with the Bradford method, and the paper keeps its own color. Other inks and papers print a different range.
- **Brands:** tap a brand's marker to glide to its color, or use the search button beside Match a color. On a computer, the / key opens the search.

Your best times and the Flip look setting stay in your own browser.

## Files

These files work from any folder of a website.

- `index.html` is the whole game. To update it, replace this one file.
- `OFL.txt` is the license of the font built into the page, IBM Plex Sans Condensed.

This is a personal hobby project, not a commercial one. Brand names belong to their owners, who have no connection to it. The small icons were drawn for this game and aren't company logos, and the brand colors are approximate.
