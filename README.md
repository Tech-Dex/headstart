# headstart

Learn to draw heads, hands and more with interactive guides you can turn, tilt and follow step by step, right in your browser.

**Open it: https://tech-dex.github.io/headstart/**

- Guides: perspective, organic forms, clothing folds, hair, head, nose, torso, body, hand, foot, light and shadow, colour, composition
- [Written notes](HOW-TO-DRAW.md)
- [PhotoCraft templates and brushes](templates/)

Plain HTML, CSS and JavaScript with no dependencies and no build step. `style.css` and `ui.js` hold the shared look and page layout; Some body poses come from the [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), created with funding from NSF EIA-0196217. `perspective-guide.html` teaches perspective with boxes, and `forms.js` adds its cylinders, spheres and intersections. `gesture.js` draws the body guide's gesture views; `eyes.js`, `ears.js` and `mouth.js` draw the eyes, ears and mouth on every page; `shade.js` draws the light and shadow; `store.js` remembers settings in your browser (`localStorage`). To run locally, open `index.html`.

Commits follow [Conventional Commits](https://www.conventionalcommits.org/).

[MIT License](LICENSE)
