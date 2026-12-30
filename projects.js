/* ============================================================
   YOUR PROJECTS. This is the only file you need to edit to add one.

   TO ADD A PROJECT
   1. Copy one whole block below, from { to the }, with its comma.
   2. Paste it where you want it. The order here is the order on the page.
   3. Change the words between the quotes and save.
   The page grows a new tree and a new card for it by itself.

   WHAT EACH LINE MEANS
   id      A short name with no spaces. Must be different for every project.
   name    The project's name.
   kind    What it is, such as "Roblox game" or "Web game".
   text    One sentence about it.
   stage   How far along it is, and how big its tree is:
             1 = Planning    2 = Building    3 = Testing    4 = Ready
   link    Where the button goes. Leave it as "" for no button.
             For a web game, use its folder's name between slashes:
             "/feed-the-ducks/".
             For anything else, use the full address ("https://...").
   button  The words on the button, such as "Play it".
   color   The color of its tree and card.
   tree    The tree's shape: "round", "cloud", "tall", "wide" or "pine".
   art     The picture: "ducks", "colors", "balls", "saucer", "coins", "pets",
             "case", "pegs", "storm", "coffee" or "stars".
             Use "stars" for anything new.
   ============================================================ */

const PROJECTS = [
  {
    id: "feed-the-ducks",
    name: "Feed the Ducks",
    kind: "Web game",
    text: "Sit on a bench by the lake, hold out a snack and see how many ducks waddle over.",
    stage: 4,
    link: "/feed-the-ducks/",
    button: "Feed them",
    color: "#35b8a6",
    tree: "round",
    art: "ducks"
  },
  {
    id: "color-flight",
    name: "Color Flight",
    kind: "Web game",
    text: "Fly through every color a screen can show, find famous brand colors, then race the clock to match one.",
    stage: 4,
    link: "/color-flight/",
    button: "Fly in",
    color: "#a566e0",
    tree: "pine",
    art: "colors"
  },
  {
    id: "ball-pit-meltdown",
    name: "Ball Pit Meltdown",
    kind: "Web game",
    text: "Drop balls, match two of the same and watch them fuse into something bigger.",
    stage: 4,
    link: "/ball-pit-meltdown/",
    button: "Drop in",
    color: "#5b7cf0",
    tree: "tall",
    art: "balls"
  },
  {
    id: "saucer-snacker",
    name: "Saucer Snacker",
    kind: "Web game",
    text: "Fly a little UFO, suck up everything smaller than you and grow from a bedroom to the whole universe.",
    stage: 4,
    link: "/saucer-snacker/",
    button: "Start snacking",
    color: "#e0568a",
    tree: "cloud",
    art: "saucer"
  },
  {
    id: "coins-on-the-rail",
    name: "Coins on the Rail",
    kind: "Web game",
    text: "Stand beside the tracks, stack coins on the rail and watch a freight train press them flat.",
    stage: 4,
    link: "/coins-on-the-rail/",
    button: "Step up",
    color: "#d9824f",
    tree: "wide",
    art: "coins"
  },
  {
    id: "pet-daycare",
    name: "Pet Daycare",
    kind: "Web game",
    text: "A quiet room by a duck pond where cats, dogs and other animals live their own day around you.",
    stage: 2,
    link: "/pet-daycare/",
    button: "Come in",
    color: "#d8ab45",
    tree: "round",
    art: "pets"
  },
  {
    id: "who-pooped-the-bed",
    name: "Who Pooped the Bed?",
    kind: "Web game",
    text: "Grill five animals under one lamp, walk through their memories and catch the culprit.",
    stage: 2,
    link: "/who-pooped-the-bed/",
    button: "Take the case",
    color: "#b5473f",
    tree: "cloud",
    art: "case"
  },
  {
    id: "pegfall",
    name: "Pegfall",
    kind: "Web game",
    text: "Drop up to 1,000 balls through 3D pyramids, cones and other peg shapes, and see where they land.",
    stage: 4,
    link: "/pegfall/",
    button: "Drop some",
    color: "#3f9fd8",
    tree: "pine",
    art: "pegs"
  },
  {
    id: "big-wind-band",
    name: "Big Wind Band",
    kind: "Web game",
    text: "Steer a tornado that turns whatever it picks up into music, and carry the right tune to six porches.",
    stage: 4,
    link: "/big-wind-band/",
    button: "Start the wind",
    color: "#b4cf3a",
    tree: "wide",
    art: "storm"
  },
  {
    id: "coffee-counter",
    name: "Coffee Counter",
    kind: "Web game",
    text: "Stand behind a cherry wood counter, grind the beans, pull the lever and hand over a warm cup while it rains.",
    stage: 2,
    link: "/coffee-counter/",
    button: "Open the café",
    color: "#e2bd8c",
    tree: "tall",
    art: "coffee"
  }
];
