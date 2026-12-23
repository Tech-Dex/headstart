# headstart

Learn to draw heads, hands and more with interactive guides you can turn, tilt and follow step by step, right in your browser.

**Open it: https://tech-dex.github.io/headstart/** Or download the repository and open `index.html`: there is nothing to install.

## Please read this first

**headstart was built by a beginner in drawing, with a lot of AI help (Claude). It can contain mistakes.** A wrong line in a guide teaches the wrong thing, so I am actively looking for reviews from professional artists and teachers. If you spot something wrong, confusing or missing, please [leave a comment on the review issue](https://github.com/Tech-Dex/headstart/issues/1) or [open a new issue](https://github.com/Tech-Dex/headstart/issues/new) for one specific problem. Name the guide and the step, and say what you would change. Screenshots help.

## What this project is for

It is for people who learn by doing and by turning things around, not by watching long videos. Each guide shows a form you can rotate, lets you switch the construction lines on and off, and can teach you step by step, with the lines named and the parallels and proportions shown. The lessons follow tutorials I study (Drawabox, Proko and others), and each page links to its sources.

It is not a replacement for a teacher or a full course. It is a free practice aid, made by a learner for learners, and it will keep changing as reviews come in.

## What is in it

- Guides: perspective, organic forms, clothing folds, hair, head, nose, torso, body, hand, foot, cartoon animals (items such as swords and chests are coming), light and shadow, colour, composition
- [Written notes](HOW-TO-DRAW.md)
- [PhotoCraft templates and brushes](static/templates/)

Plain HTML, CSS and JavaScript with no dependencies and no build step. `style.css` and `ui.js` hold the shared look and page layout; Some body poses come from the [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), created with funding from NSF EIA-0196217. `perspective-guide.html` teaches perspective with boxes, and `forms.js` adds its cylinders, spheres and intersections. `animals.html` is the animal guide: `animal.js` is its engine and `animals/` holds one definition file per animal (see [animals/README.md](animals/README.md)); `items/` is where the definitions of things such as swords and chests will go (see [items/README.md](items/README.md)). `gesture.js` draws the body guide's gesture views; `eyes.js`, `ears.js` and `mouth.js` draw the eyes, ears and mouth on every page; `shade.js` draws the light and shadow; `store.js` remembers settings in your browser (`localStorage`). To run locally, open `index.html`.

Commits follow [Conventional Commits](https://www.conventionalcommits.org/).

## Thanks

Thank you to everyone who believes in this project and helps it grow: the people who open issues, review the drawings, and send pull requests.

- [Henrik Juhl (travisdk)](https://github.com/travisdk): animal guide

[MIT License](LICENSE)
