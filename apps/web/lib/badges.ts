// Hidden badges. The server looks at the saves when you open Today (lib/badgeCheck.ts),
// and a found one is saved with its day. Until then the page only shows a hint.
export const BADGES_KEY = "badges"; // its row in FunSave
export type Art = "moon" | "shoe" | "snow" | "book" | "mic" | "claw" | "chat" | "phone" | "star" | "clock" | "heart" | "cookie";
export interface Badge {
  id: string;
  name: string;
  art: Art;
  hint: string;
  say: string; // what you did, once it's found
}
const B = (id: string, name: string, art: Art, hint: string, say: string): Badge => ({ id, name, art, hint, say });
export const BADGES: Badge[] = [
  // Sleep
  B("bear", "Hibernation", "moon", "Bears do it better, but you came close.", "Slept 9 hours or more in one night."),
  B("sunrise", "Before the sun", "moon", "The sun was late. You weren’t.", "Got up before 6:30 AM."),
  B("early", "Turned into a pumpkin", "moon", "Three nights in a row, the ball ended early.", "In bed before 11 PM, three nights in a row."),
  B("swiss", "Swiss clock", "clock", "Your pillow could set its watch by you.", "Went to bed within the same half hour, three nights in a row."),
  B("owl", "We saw that", "moon", "There is an hour when nobody should be here.", "Opened the dashboard between 2 and 5 AM."),
  // Walking
  B("legs", "Legs", "shoe", "You have two of them. Use them a lot in one day.", "10,000 steps in a day."),
  B("lost", "Are you lost?", "shoe", "Like the last one, but someone should call you.", "20,000 steps in a day."),
  B("mirror", "Mirror image", "shoe", "A number of steps that reads the same from both sides.", "Finished a day on a palindrome, like 5,665."),
  B("bus", "The bus misses you", "shoe", "A week of walking, no days off.", "Reached the step goal 7 days in a row."),
  B("penguin", "Penguin", "snow", "Most people stay inside at this temperature.", "5,000 steps on a day below −15°."),
  B("postcards", "Stamp collector", "shoe", "Somebody keeps writing from the road.", "Three cities behind you on the walk to Seoul."),
  // Weather and time
  B("snow", "Snow day", "snow", "It was falling outside. Inside, nothing was left to do.", "Finished the whole list while it was snowing."),
  B("storm", "Hold on to your hat", "snow", "Come in when the wind wants to.", "Visited during a real storm wind."),
  B("wish", "Make a wish", "clock", "There is a minute with four of the same.", "Were here at 11:11."),
  B("404", "Not found", "clock", "A very lost minute, twice a day.", "Were here at 4:04."),
  B("newyear", "First one here", "star", "Once a year, and only on day one.", "Opened the dashboard on January 1."),
  // The list
  B("lunch", "Done before lunch", "star", "Everything, while the morning still counts as morning.", "Finished the whole list before 1 PM."),
  B("groundhog", "Groundhog day", "clock", "The same thing again. And again. For two weeks.", "14 days in a row with something done."),
  B("ten", "Ten out of ten", "star", "Ten whole days. Not in a row, we’re not monsters.", "10 full days."),
  // Studying
  B("perfect", "Nothing to correct", "book", "The mistake list had a day off.", "A score with zero mistakes."),
  B("dot", "On the dot", "book", "Exactly as many words as they asked for. Not one more.", "An essay with exactly 150 or 250 words."),
  B("novel", "It’s an essay, not a novel", "book", "They asked for 250. You had more to say.", "More than 350 words in one essay."),
  B("dictionary", "Walking dictionary", "book", "Collect ten of something small that means a lot.", "10 words with your own sentences."),
  B("glow", "Glow-up", "book", "Five boring things became beautiful.", "Made 5 sentences better."),
  B("guest", "Regular guest", "mic", "The sofa remembers you.", "3 episodes of the talk show."),
  B("caller", "Biggest fan", "phone", "They picked up. Again, and again.", "5 fan calls."),
  B("voice", "Can’t be stopped", "mic", "Half an hour, in total, of just you.", "30 minutes of speaking practice."),
  B("free", "Free", "star", "There is a day after the exam. Come back then.", "The exam is over, and you still came."),
  // Playing
  B("gold", "Golden claw", "claw", "It only visits sometimes. It is very shiny.", "Caught the golden bunny."),
  B("zoo", "Too many plushies", "claw", "Is there still place on the bed?", "5 plushies from the claw machine."),
  B("weekend", "Weekend mode", "claw", "Three games, one day, no regrets.", "Played the claw machine, karaoke and lightsticks on one day."),
  B("decor", "Interior designer", "heart", "Ten things with a place of their own.", "10 things in the pixel room."),
  B("stickers", "Sticker problem", "heart", "One more won’t hurt. That’s what you said nine times.", "10 stickers on the dashboard."),
  B("hearts", "Carrying the chat", "chat", "They talk. You react. A lot.", "10 reactions in the squad chat."),
  B("names", "New identity", "chat", "One of them now goes by something else.", "Gave someone in the squad a new name."),
  B("mail", "Pen pal", "chat", "Never leave a letter closed. Ten times.", "Opened 10 letters."),
  B("booth", "Four poses", "heart", "Say cheese, four times.", "Took a strip in the photobooth."),
  // Phone, cookies and the rest
  B("offline", "Instagram who?", "phone", "A whole day, and an app wonders where you are.", "A full day without opening Instagram."),
  B("checking", "Just checking", "phone", "Just checking. Just checking. Just checking.", "Opened Instagram 40 times in a day."),
  B("oracle", "It knew", "cookie", "One of the predictions was right, and you admitted it.", "A fortune came true."),
  B("crumbs", "Crumbs everywhere", "cookie", "A week of dessert.", "Opened 7 fortune cookies."),
  B("dinner", "Dinner is a project", "clock", "Watch something travel to you.", "Set a timer for food."),
  B("goals", "The year is scared", "star", "Tell the next year what’s coming.", "Put at least 3 goals on the 2027 board."),
  B("notes", "Someone reads them", "book", "Developers cry when this happens.", "Read the patch notes."),
  B("both", "They were here all along", "heart", "Be very serious. Then don’t be.", "Used the brutal look, and let the squad back in."),
];
export const badgeOf = (id: string) => BADGES.find((b) => b.id === id);
export const DID = ["notes", "booth"]; // these the page itself has to say

export interface Found {
  id: string;
  day: string;
}
export interface BadgeSave {
  v: 1;
  got: Found[];
}
export function readBadges(x: unknown): BadgeSave {
  const got = (x as Partial<BadgeSave> | null)?.got;
  const seen = new Set<string>();
  return { v: 1, got: (Array.isArray(got) ? got : []).filter((f) => f && badgeOf(f.id) && /^\d{4}-\d\d-\d\d$/.test(f.day) && !seen.has(f.id) && seen.add(f.id)).map(({ id, day }) => ({ id, day })) };
}
