# Kevin's Grove

My landing page. Every tree is one project, and the bigger the tree, the closer it is to ready.

## Add a project

1. Open `projects.js` and pick the pencil to edit it.
2. Copy one whole block, from `{` to `},`, and paste it where you want it. The order in the file is the order on the page.
3. Change the words between the quotes. The notes at the top of the file say what each line means.
4. Commit the change. The page grows the new tree and card by itself, usually within a few minutes.

## Give a web game its own link

Either way works, and each game updates on its own without touching this page.

- **A folder here:** put the game in a folder of this repository with its page named `index.html`, like `color-flight/`.
- **Its own repository:** put the game in a public repository with `index.html` at the top level, then open **Settings**, **Pages** there and publish from `main`, like `feed-the-ducks`.

Then set the project's `link` in `projects.js` to that name between slashes, like `"/color-flight/"`.

## What the files do

- `index.html`: the page and the site's name (look for SITE NAME)
- `projects.js`: the projects
- `style.css`: colors and layout
- `grove.js`: draws the trees and pictures
- `fonts/`: the National Park typeface, used under the Open Font License beside it
