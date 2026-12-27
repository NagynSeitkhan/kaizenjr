// The notes of every update, told like a game's. The old ones are written here. From
// December 28, 2026 on they come from GitHub (lib/releases.ts): a line in a commit
// message like "Fixed: Bun's lightstick" becomes a note.
export const KINDS = ["New", "Fixed", "Balance", "Known problem"] as const;
export type Kind = (typeof KINDS)[number];
export interface Patch {
  day: string;
  name: string;
  notes: [Kind, string][];
}
export const LAST = "Add the app counter, Sunday Wrapped and a fairer sleep time"; // the newest commit told below

export const PATCHES: Patch[] = [
  {
    day: "2026-12-27",
    name: "The one that counts everything",
    notes: [
      ["New", "Instagram opens are counted. Instagram has not been told."],
      ["New", "Sunday Wrapped. Your week gets a title, and you don’t get a vote."],
      ["Balance", "Sleep no longer includes the hour when the phone was watching you."],
      ["Fixed", "The server moved from America to Frankfurt, so clicks stopped crossing an ocean. They were tired."],
      ["Known problem", "Violet has opinions about 2 AM. This is not a problem, says Violet."],
    ],
  },
  {
    day: "2026-12-27",
    name: "The walking one",
    notes: [
      ["New", "Walk to Seoul. 3,800 km, six walkers, no snacks packed."],
      ["New", "Money. Bun is the judge. Bun has never paid for anything."],
      ["New", "Music. The squad now dances to whatever you play, including the embarrassing ones."],
      ["Fixed", "Steps arrive on time. Before, they walked here."],
      ["Balance", "The boxes on Today can be moved. The squad can’t lift them, so it’s your job."],
    ],
  },
  {
    day: "2026-12-27",
    name: "The talkative one",
    notes: [
      ["New", "A talk show with six hosts and one guest. The guest is always you."],
      ["New", "Fan call, 30 seconds each. Bun uses 28 of them to stare."],
      ["New", "A timer for burgers. It works for laundry too, but it was made for burgers."],
      ["Balance", "“But why?” was added after every answer. We’re sorry. You’ll thank us."],
      ["Fixed", "Sentences like “technology is good” can now be reported."],
    ],
  },
  {
    day: "2026-12-26",
    name: "The desktop one",
    notes: [
      ["New", "A group chat. They say they’re not talking about you. They are."],
      ["New", "A claw machine. It is fair. Please stop looking at it like that."],
      ["New", "Fancam mode. Everyone is the main character, one at a time, in order."],
      ["Fixed", "The Y2K windows open, close and move. It took us 27 years."],
      ["Known problem", "Sunny keeps minimizing the other windows."],
    ],
  },
  {
    day: "2026-12-26",
    name: "The dressing room",
    notes: [
      ["New", "Hats, wings, crowns and star glasses, all of them optional except emotionally."],
      ["New", "The sky is the real one over Astana. If it’s grey, that’s not a bug."],
      ["Fixed", "Glasses now match the eyes. Nobody can explain how they were blue before."],
      ["Fixed", "Bun’s lightstick no longer leaves the screen. Bun denies everything."],
      ["Balance", "The squad flies between pages instead of teleporting. Safer."],
    ],
  },
  {
    day: "2026-12-26",
    name: "The cozy one",
    notes: [
      ["New", "A pixel room. Rent is one full day of tasks."],
      ["New", "A mailbox. Six pen pals who live in the same browser as you."],
      ["New", "A radio in the room. It has four songs and one mood."],
      ["Balance", "Words you forgot come back. They hold no grudge."],
      ["New", "A back button on every page. Finally, an exit."],
    ],
  },
  {
    day: "2026-12-25",
    name: "The one with ears",
    notes: [
      ["New", "Sounds. Off by default, after an incident with beeps."],
      ["New", "The squad goes to sleep when you do. Bun was already asleep."],
      ["Fixed", "The right girl eats now. The left one ate twice and said nothing."],
      ["New", "A login that gets slower when someone guesses. Guess slower."],
    ],
  },
  {
    day: "2026-12-25",
    name: "The big paint job",
    notes: [
      ["New", "Pixel heroes, Bunny, Garden and Concert. Four moods, one personality."],
      ["New", "Six characters moved in. They brought no luggage and one carrot."],
      ["New", "An essay desk with the exam clock. The clock is not on your side, but it’s honest."],
      ["Fixed", "Moodle talks to the dashboard. Moodle uses few words."],
      ["Balance", "Grey was removed from the front page. It may come back stronger."],
    ],
  },
  {
    day: "2026-12-25",
    name: "The fun page",
    notes: [
      ["New", "A study pet, a speaking roulette, your life in weeks and a time capsule, all before lunch."],
      ["New", "YouTube Wrapped. What it knows stays in your browser. It knows a lot."],
      ["Known problem", "The pet is happier about your homework than you are."],
    ],
  },
  {
    day: "2026-09-26",
    name: "The long quiet",
    notes: [
      ["Fixed", "“5.30” is a time again. For a moment it was the year 2030."],
      ["Known problem", "No updates for three months. The dashboard waited by the door. It’s fine."],
    ],
  },
  {
    day: "2026-09-21",
    name: "The nagging one",
    notes: [
      ["New", "Urgent reminders repeat until you answer. The bot learned this from mothers."],
      ["New", "Every course has a color. No course chose its own."],
      ["Fixed", "One update never arrived. It was sent again, with a stronger voice."],
    ],
  },
  {
    day: "2026-09-17",
    name: "The Telegram one",
    notes: [
      ["New", "You can text the dashboard. It texts back. It’s the most stable relationship here."],
      ["New", "It understands Russian and Kazakh dates. “Ертең” no longer means “error”."],
      ["New", "A trash you can climb out of."],
      ["Fixed", "Buttons do things when pressed. A big day for buttons."],
    ],
  },
  {
    day: "2026-09-16",
    name: "The notes",
    notes: [
      ["New", "Notes, for ideas you have at 1 AM and don’t understand at 9."],
      ["Fixed", "The date picker opens. It had been shy."],
      ["Balance", "Long notes are folded. Reading them is optional, like before."],
    ],
  },
  {
    day: "2026-09-02",
    name: "The time zone war",
    notes: [
      ["Fixed", "The dashboard believed it lived in London. It has been told."],
      ["Fixed", "Deadlines stopped moving by five hours. You may not have noticed. Moodle did."],
    ],
  },
  {
    day: "2026-08-22",
    name: "The first one",
    notes: [
      ["New", "A calendar, a list and one message every morning. No pets. No bunnies. Dark times."],
    ],
  },
];
