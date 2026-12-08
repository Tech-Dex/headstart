# Item definitions

Coming soon: things such as swords and chests, built from simple forms like the animals.

Put the definition files of the items here, one `.js` file per item (for example `items/sword.js`), in the same style as `animals/`: each file registers its definition in a shared register, and the page loads the files with script tags. Use `.js` and not `.json`, because `fetch()` of a local file is blocked on `file://` and the project must work when you open `index.html` straight from disk. `items.html` is only a placeholder until the first item exists.
