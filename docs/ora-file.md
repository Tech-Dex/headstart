# ORA file

Save ORA writes the picture on the Stage as an OpenRaster file: a page of A4 in layers, for a drawing program. What the menu does on the page is in [design.md](design.md#states).

## Modules

| Module | Job |
|---|---|
| `src/lib/ora/page.ts` | The pages and their resolution, and the page as a window on the Stage (`onPage()`). **Change the page size or the resolution only here.** |
| `src/lib/ora/writer.ts` | `oraFile()` makes the file from a tree of groups and layers, and refuses one that is too large. |
| `src/lib/ora/skeleton.ts` | `drawingTemplate()` puts the layers of a Guide into the groups of the drawing template. |
| `src/lib/ora/drawn-box.ts` | The smallest box round what a layer holds. |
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
| `5 Guides (hide when done)` | the layers of the Guide, `My guide lines` 35% |
| `6 Reference` | `Paste references here`, `Reference image` at its Image opacity |
| none | `Background`, white |

- The layers to draw on have the size of the page. The two empty helpers, `My guide lines` and `Paste references here`, are 1 x 1. All other layers are cut to what they hold.
- An empty layer of the Guide is left out, unless it is always there, as `Model` is.
- `Model` is the grey figure, with the neck and the torso while they are on the Stage. It is drawn solid, and its layer has 40%, whatever Head see-through says. With the Finished look on it is the grey figure too.
- `Reference image` is drawn from the file that the learner chose, not from the Stage. Its place and its flip are in the pixels. It is left out at 0% and where none of it is on the page.

## Page

- A4 at 300 ppi: 2480 x 3508 upright, 3508 x 2480 wide.
- The shorter side of the Stage fills the shorter side of the page, and the middles lie on each other. So the page cuts off the ends of a longer Stage, and above and below it can show more than the Stage does. A Stage of 944 x 460 (a window of 1280 x 800) shows 49% of its width on the upright page and 69% on the wide one.
- The camera is that of the Stage, looking through a larger or smaller window (`setViewOffset`). A camera made for the shape of the page would stand at another distance on a tall Stage, and the head would no longer match the image.

## Limit of the reader

PhotoCraft reads at most 1 GiB decoded. It counts 8 bytes for each pixel of every layer, and counts a shared picture once for each layer. `oraFile()` refuses more than 900 MiB before it writes. One full page is 66.4 MiB, and the fullest file, 13 full layers, is 863 MiB. A higher resolution breaks this soon: at 310 ppi the fullest file is over the limit.

## Drawing

- `Model` and the Reference image are drawn before the first wait, because the learner can turn the head or replace the image while the file is made. A layer that is drawn later must be safe against that.
- Then the page waits for the PNG of one layer after another, so the browser can work in between. Each large canvas is freed as soon as its layer is cut out.
- A browser makes a WebGL canvas smaller without a word when the card cannot hold it. `page-renderer.ts` compares the size it got with the size it asked for, and the save fails in words.

## In PhotoCraft

The user opened an upright file with the neck and one without it on 2027-01-02: both open, and the user accepted them. The page stays A4 at 300 ppi (decided by the user the same day).
