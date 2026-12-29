# Kevin's Grove

My landing page. Every tree is one project, and the bigger the tree, the closer it is to ready.

## Add a project

1. Open `projects.js` and pick the pencil to edit it.
2. Copy one whole block, from `{` to `},`, and paste it where you want it. The order in the file is the order on the page.
3. Change the words between the quotes. The notes at the top of the file say what each line means.
4. Commit the change. The page grows the new tree and card by itself, usually within a few minutes.

## Add a web game

Each game has its own folder here, and the folder's name is its web address:

```
feed-the-ducks/
  index.html    the game
  README.md     what it is, how to play, credits
```

1. Make a folder with a short name in lowercase, with dashes for spaces, like `color-flight`.
2. Put the game in it with its page named `index.html`. Keep everything the game needs, such as pictures, sounds and font licenses, in the same folder.
3. Set the project's `link` in `projects.js` to that name between slashes, like `"/color-flight/"`.

Once a game is shared, don't rename its folder, because old links would stop working.

A project that isn't a web page, like a Roblox game, needs no folder. Just give it a block in `projects.js` with its full link.

## What the files do

- `index.html`: the page and the site's name (look for SITE NAME)
- `projects.js`: the projects
- `style.css`: colors and layout
- `grove.js`: draws the trees and pictures
- One folder for each web game
- `fonts/`: the National Park typeface, used under the Open Font License beside it
