# Who Pooped the Bed?

A hard-boiled whodunit. It's two in the morning, somebody pooped the bed, and five animals all swear they were somewhere else.

**Play:** https://kgrove15.github.io/who-pooped-the-bed/

## How to play

- Every case opens the same way. Mudge shows you the bed, then the three photos, and then the suspects come in.
- Tap a suspect to put them under the lamp, then step into their memory.
- Touch things in the memory to ask about them, and touch any other animal in there to ask about that one. Lean on an answer if you don't buy it.
- The tabs go straight to the suspects, the bed, the photos and the board from anywhere in a case.
- In a memory, tap **My photo** in the corner to hold the photo of that room up against it, without leaving. Tap whatever in the photo doesn't match. If the two really disagree, it gets a red circle and is pinned to the board. From there you can put it to them right away, or keep looking. If there's no photo of that room, the corner says so.
- On the board, pinned pictures are joined by a red string. Tap one to pick up both sides. The number on the board's tab counts the pins you haven't used yet.
- The board lines the stories up beside your photos. Tap two in the same row that disagree, and put it to them. **Hint** lights up a pair that disagrees and that you haven't followed up yet. Tap it again for another. When there are none left, it takes you to the bed and explains what the accomplice leaving nothing means. After that there is one final clue that cracks the case, and it asks if you're sure first.
- Every night has one culprit, one accomplice, one liar with a different secret, one honest suspect who gets one thing wrong, and one who tells the truth.
- There are twenty suspects, and each case brings in five of them: Big Earl, Vivienne, Nibs, Old Walt, Dolores, Hamlet, Fast Eddie, Ma Peck, Spike Malone, Monty, Goldie, Professor Hoot, Count Flaps, Pixel, Scraps, Admiral Frost, Moonbeam, Madame Fleur, Barb and Ace Mallard.
- The house has seven rooms, and each case uses four: the kitchen, parlor, laundry, hall, bathroom, attic and garage.
- Each room has three things to ask about, and each thing can be found in one of three ways. The jar can be whole, smashed or taped up, and the phone can be quiet, ringing or off the hook. A photo shows two of the three things in its room. The flash washes out the third.
- The bed has three clues: a mark in the covers, the clock and the pillow. The culprit left two of them. The third is a red herring, left earlier by the liar. The accomplice only backs up the culprit's story and never leaves a clue. Catch the liar and they own up to it.
- Overlapping the bed clues won't name the culprit by itself. You need the stories too.
- To make the arrest, you need the card that tells the culprit from the accomplice: a clue from the bed, or somebody who saw the accomplice elsewhere.
- Plays upright or sideways. The button beside the sound button turns full screen on and off, where the browser allows it.

Every game deals a new case, and each case fits exactly one answer.

## The three-night story

Tap **Three-night story** on the title page. It is a first version, to see if it's fun.

- Three cases in one house, one a night. Each is a normal case with five suspects and four rooms, and ten of the twenty animals live in the house. All ten turn up along the way.
- Somebody is behind it all. Every culprit you catch hands over a note, and each note says something about whoever wrote it. The notebook keeps them.
- Night 1 is a warm-up the bed can settle. On night 2 somebody confesses, and it isn't true, and the red herring points at the wrong animal. On night 3 it's Mudge's own bed, and only a witness will do.
- Run out of tries and that night's note goes through the wash. The story carries on without it.
- Accuse the wrong animal and they remember. If they're back on a later night, they won't be leaned on.
- After night 3, name the mastermind out of all ten. You get one guess. The ending depends on that and on how many nights you solved.

A story has a name too, and the same name always deals the same story. Story names and case names are separate, so The Soggy Waffle story is not The Soggy Waffle case. A story saves by itself, next to your open case.

## Play a case again

Every case has a name, like The Soggy Waffle case. It is at the top of the line-up, on the title page while the case is open, and on the last page. To play that case again, on any device, tap **Case by name** on the title page and type the two words. Capitals and spaces don't matter.

You can also make up a name, such as your own. The same name always deals the same five suspects, the same rooms and the same answer. An old case number still works too, and brings back the first five suspects and the first four rooms, with each thing in one of only two ways.

Changing the number or order of the suspects, rooms or clues, or the way a case is dealt, changes which case or story a name brings up. That is fine to do, but raise `DEAL` in `index.html` when you do it, so that a case or story somebody has half finished is let go instead of being mixed up with the new one. The names in the history stay, and bring up new mysteries.

**History** on the title page lists every case and story you start, with its name, date and time. Tap one to play it again.

The history, your current case, your current story and the mute setting stay in your own browser.

## Files

- `index.html` is the whole game. Inside it, the second five suspects are together under `cast.js`, the ten after them under `cast2.js`, the three newer rooms and clues are under `rooms.js`, the third way each thing can be found, with every suspect's words for it, is under `states.js`, the clock and pillow are under `bedside.js`, the words for case names are under `names.js`, the history is under `history.js`, and the three-night story is under `story.js`. To update it, replace this one file.
- `FONTS.txt` holds the licenses of the fonts built into the page.

The drawings, sounds and music are all made in the game's own code. Cartoon poop only.
