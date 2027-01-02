# ORA file

Save ORA writes the picture on the Stage as an OpenRaster file: a page of A4 in layers, for a drawing program. What the menu does on the page is in [design.md](design.md#states).

## Modules

| Module | Job |
|---|---|
| `src/lib/ora/page.ts` | The pages and their resolution, and the page as a window on the Stage (`onPage()`). **Change the page size or the resolution only here.** |
| `src/lib/ora/writer.ts` | `oraFile()` makes the file from a tree of groups and layers, and refuses one that is too large. |
| `src/lib/ora/skeleton.ts` | `drawingTemplate()` puts the layers of a Guide into the groups of the drawing template. |
| `src/lib/ora/drawn-box.ts` | The smallest box round what a layer holds. |
| `src/lib/png.ts` | `pngOf()` makes the PNG of a canvas in a worker. Save PNG uses it too. |
| `src/lib/guides/head/save-ora.ts` | Draws the layers of the head one after another and puts the file together. |

The modules in `src/lib/ora/` know nothing about the head. `spec-read.ts` there reads a file back; only tests use it.

## Structure

A zip whose files are stored without compression, because PNG files do not get smaller:

1. `mimetype`, always first, with `image/openraster`.
2. `stack.xml`: the page (`w`, `h`, `xres`, `yres`) and the tree of groups (`stack`) and layers (`layer`), top first.
3. `data/<n>.png`: the pictures. Layers that share a picture point to one file; the five empty layers to draw on do.
4. `mergedimage.png` and `Thumbnails/thumbnail.png`: all that shows, as one picture, for programs that show a preview.

Top to bottom:

| Group | Layers |
|---|---|
| `4 Sketch (use blue)` | `Clean sketch` 60%, `Rough sketch` 40%, selected |
| `3 Line art (use black)` | `Lines` |
| `2 Color` | `Shadows`, `Flat color` |
| `5 Guides (hide when done)` | the layers of the Guide, on the head `Perspective`, `Labels`, `Construction`, `Hidden lines`, `Finished look` and `Model` 40%, then `My guide lines` 35% |
| `6 Reference` | `Paste references here`, `Reference image` at its Image opacity |
| none | `Background`, white |

- The layers to draw on have the size of the page. The two empty helpers, `My guide lines` and `Paste references here`, are 1 x 1. All other layers are cut to what they hold.
- An empty layer of the Guide is left out, unless it is always there, as `Model` is.
- `Perspective` has the boxes round the head, the neck and the torso, the dashes of a kept line with its vanishing point and the name of that point, and the Cone of vision with its degrees. What the figure or a tube covers of a box is here too, pale as on the Stage. The Cone is the only thing of it that stays with the Finished look.
- `Labels` has all other names that the Stage shows, at the same place and as large against the head. The two exceptions are not names of the drawing: the reading at the foot of the Stage and the buttons are in no layer.
- `Construction` has the lines, points, bands, tubes, planes, shades and marks that show in front, the outline, and all that the Stage draws over the figure: the Paper lines, and a point inside the head with its pale ring.
- `Hidden lines` has what the figure covers, thinner and paler, as on the Stage. What shows pale through a tube is in `Construction`, because the tube there would cover the layer below.
- These four show what the Stage shows, so the learner's Layers choices count, and with the Finished look on there are no lines and no names. Two things differ: a Step that is still drawing in is complete, and a kept line is bold but does not dim the others.
- `Model` is the grey figure, with the neck and the torso while they are on the Stage. It is drawn solid, and its layer has 40%, whatever Head see-through says. With the Finished look on it is the grey figure too, but hidden, so the file opens looking like the Stage. `mergedimage.png` and the thumbnail leave it out then.
- `Finished look` is there only while the look is on. It has the whole dressed figure: skin, eyes, hair, brow hairs and lashes, with the neck and the torso while they are on the Stage. It is drawn solid, and the opacity of the layer is the strength of the figure on the Stage, 30% over an image at the start. So the learner can make it stronger in the drawing program.
- `Reference image` is drawn from the file that the learner chose, not from the Stage. Its place and its flip are in the pixels. It is left out at 0% and where none of it is on the page.

## Page

- A4 at 300 ppi: 2480 x 3508 upright, 3508 x 2480 wide.
- The shorter side of the Stage fills the shorter side of the page, and the middles lie on each other. So the page cuts off the ends of a longer Stage, and above and below it can show more than the Stage does. A Stage of 944 x 460 (a window of 1280 x 800) shows 49% of its width on the upright page and 69% on the wide one.
- The camera is that of the Stage, looking through a larger or smaller window (`setViewOffset`). A camera made for the shape of the page would stand at another distance on a tall Stage, and the head would no longer match the image.

## Limit of the reader

PhotoCraft reads at most 1 GiB decoded. It counts 8 bytes for each pixel of every layer, and counts a shared picture once for each layer. `oraFile()` refuses more than 900 MiB before it writes. One full page is 66.4 MiB, and the fullest file, 13 full layers, is 863 MiB. A higher resolution breaks this soon: at 310 ppi the fullest file is over the limit.

## Drawing

- All layers are drawn before the first wait, because the learner can turn the head or replace the image while the file is made. A layer that is drawn later must be safe against that.
- `drawPage()` in `scene.ts` gives the layers from the top one down. It draws the boxes and the two line layers with the figure in the depth only, and writes the names and the Cone over them in 2D, with the same functions as Save PNG. The boxes go to `Perspective` by their materials, the pale parts too. Each other pale line goes to one of the two line layers by the stencil that the tubes leave, so no part is in both.
- The page has the pixel ratio of its scale, so lines, points and dashes are as thick and as long against the head as on the Stage. The offset that keeps lines clear of the skin grows with it: with that of the Stage, the edges of bold lines showed teeth at this size.
- A plane or a band of `Construction` lies over the pale lines of `Hidden lines`, where on the Stage it lies under them. A line that runs on behind a dot shows faintly over the dot on the Stage, and not in the file. Both are hard to see.
- `Perspective` is the top layer of the Guide. So boxes, dashes and the Cone lie over names, Paper lines and the proportion line, which on the Stage lie over them, and the white rim of the degrees of the Cone can cover a part of a name.
- **Never draw the Cone straight on a canvas of page size.** On the Arc A380 of the server with Mesa, a path of many pieces there, such as the dashes, crashes the graphics process of Chromium. Every canvas of the page is then empty. Save PNG crashed in the same way on a Stage of 4524 x 2116 pixels, and its file was blank. `willReadFrequently` on the canvas of the layer did not help once a WebGL picture was drawn on it. So `layCone()` draws the Cone on a canvas of its own in main memory and lays that on the layer, or on the picture of Save PNG.
- When the graphics process crashes for another reason, canvases are empty without an error, and about 1 s later the Stage draws again. So `save()` in `Stage.svelte` listens for `webglcontextlost` on the Stage during the whole save and then fails in words. When the page reads a canvas back at the moment of the crash, Chromium blocks the page for about 20 s first. `Browser.crashGpuProcess` of the DevTools protocol makes such a crash for a trial.
- The names and the degrees of the Cone stand where they do on the Stage, so the edge of a page that is narrower than the Stage can cut them off.
- Then the page waits for the PNG of one layer after another, so the browser can work in between. Each large canvas is freed as soon as its layer is cut out.
- A browser makes a WebGL canvas smaller without a word when the card cannot hold it. `page-renderer.ts` compares the size it got with the size it asked for, and the save fails in words.
- The soft edges of hair and skin have no pale or dark rim over white, dark blue, red and an image, because the canvas and the PNG keep the colour of a half covered pixel apart from its strength.
- **Never make a PNG with `toBlob()` or `convertToBlob()` on the page.** Chromium makes it there when the page is idle, and after a click it can count the page as busy until the mouse moves. Then each picture waits 1 s, and a file took 8 s instead of 1 s. In a worker there is no wait, and the files are the same byte for byte.

## In PhotoCraft

The user opened an upright file with the neck and one without it on 2027-01-02: both open, and the user accepted them. The page stays A4 at 300 ppi (decided by the user the same day). A file with `Finished look` opens too, with `Model` hidden, and `Finished look` can be hidden alone (the user, 2027-01-02). The fullest file, with an image, all boxes, the cone, lines and names, works there too (the user, 2027-01-02).
