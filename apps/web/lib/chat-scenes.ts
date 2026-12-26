import type { Job } from "@/lib/jobs";

// What the squad says to each other. The number is who's talking:
//   0 the calm leader, says little and it's dry
//   1 the hype one, everything is amazing
//   2 the dramatic one, everything is about her
//   3 the sweet one, worries that you ate
//   4 the competitive one, counts everything
//   5 the bunny, chaos, always hungry
// {3} is the name of number 3, and [mission] and such are filled in by lib/chat.ts.
// A line with a question mark in front is something you can answer.
export type Scene = string[];

const done: Record<Job, Scene[]> = {
  reading: [
    ["0: reading is done.", "1: LET'S GOOO", "4: how many right though", "3: {4}, just say well done", "4: well done. how many right though"],
    ["2: They read a whole passage about, what, beetles? For us?", "0: probably beetles.", "5: were the beetles tasty"],
    ["1: reading: done!!! [her] is doing a victory lap", "2: She's been on that lap for ten minutes.", "3: let her have it"],
  ],
  listening: [
    ["3: listening is done, my ears are so proud", "5: i have the biggest ears here so technically i did it", "0: no."],
    ["1: did you hear that?? listening is DONE", "4: heard it. noted it. put it in my spreadsheet", "2: You have a spreadsheet about us?", "4: about everyone."],
    ["0: listening done. good.", "1: “good”?! {0}, that was INCREDIBLE", "0: that's what i said."],
  ],
  writing: [
    ["2: Someone wrote something today. I felt it in my soul.", "4: that was the fridge", "3: well done, shake out your hand a little"],
    ["1: WRITING IS DONE", "0: the hardest one, too.", "5: i wrote something once. it was a carrot. i drew it", "3: it's on the fridge, sweetie"],
    ["4: writing, checked. that's the one people skip", "2: Not our main character.", "1: NOT OUR MAIN CHARACTER"],
  ],
  speaking: [
    ["1: they SPOKE! out loud! in english!", "2: The voice of a generation.", "0: speaking is done. nice."],
    ["5: who was talking earlier", "3: that was speaking practice, sweetie", "5: it sounded very smart so i got scared"],
    ["4: speaking done. did you say “it depends”?", "0: everyone says it depends.", "4: it depends on who"],
  ],
  mistakes: [
    ["0: you looked at your mistakes today. that's how people get good.", "3: that takes courage, you know", "5: i never make mistakes i make surprises"],
    ["4: mistakes reviewed. this is literally the cheat code", "1: CHEAT CODE!!!", "2: I would review mine, but I haven't found any."],
  ],
  sleep: [
    ["3: you went to bed on time, I almost cried", "2: I did cry.", "0: she did."],
    ["1: SLEEP: DONE", "5: my favorite homework", "0: finally, something you're good at.", "5: thank you"],
  ],
};

export const SCENES = {
  hello: [
    "1: IS THIS THING ON",
    "0: yes. welcome to the group chat.",
    "1: WE HAVE A GROUP CHAT!!!! this is the best day of my life",
    "2: I agreed to join only if I'm the main character.",
    "4: there's six of us, that's a 16.7% chance per day",
    "3: hi sweetie! did you eat today?",
    "5: did someone say eat",
    "? Hi everyone! > 1: HIIIIIII | 3: hi love, make yourself at home",
    "? Who made this group? > 0: me. | 2: It was my idea. | 0: it was not.",
    "? I'm muting this > 2: Excuse me? | 5: what is muting. is it food",
  ] as Scene,

  /* ---------- Mornings ---------- */
  morning: [
    ["1: GOOD MORNINGGGG", "0: it's early.", "1: that's why it's a good MORNING, {0}", "? Good morning! > 1: see?? they get it | 0: fine. good morning.", "? Five more minutes > 3: okay, but only five | 5: i vote for five hours"],
    ["3: good morning! water first, then phone", "2: They're already on the phone.", "3: then water second", "? Drinking water now > 3: my favorite person | 4: 1 glass. keep going", "? Tea counts, right? > 0: tea counts. | 3: tea counts a little"],
    ["4: day plan: win", "0: that's not a plan.", "4: it's the shortest plan. i win at plans too"],
    ["5: i had a dream that we were all made of rice", "2: And I was?", "5: also rice", "2: Beautiful rice?", "5: …rice", "? Same dream here > 5: WE ARE CONNECTED | 0: concerning.", "? Violet would be the best rice > 2: Finally, someone with taste."],
    ["2: I woke up like this.", "4: you woke up at eleven", "2: Exactly like this."],
    ["0: new day.", "1: NEW DAY!!!", "3: a new day, and nobody is allowed to be mean to themselves today", "? Deal > 3: pinky promise | 1: PINKY PROMISE", "? No promises > 3: I'm watching you | 5: she really is. she has a chair for it"],
    ["1: what's everyone doing today", "4: counting", "2: Being looked at.", "5: snacks", "0: same as yesterday. it works.", "? Groundhog day, haha > 0: yes. but we're getting better at it. | 5: what's a groundhog and can it share", "? Something new today! > 1: TELL US EVERYTHING"],
    ["3: it's cold outside, take a hat", "5: i have two hats. they're my ears", "4: ears aren't hats", "5: then why are they on my head"],
  ] as Scene[],
  slept: {
    long: [
      ["3: [slept] of sleep!!!", "1: THAT'S A REAL HUMAN AMOUNT", "0: impressive."],
      ["0: [slept].", "2: Beauty sleep. I recognize it.", "4: new personal best? checking the spreadsheet"],
      ["5: [slept] of sleep, that's almost as much as me before lunch", "3: we're so proud of you"],
    ],
    fine: [
      ["3: you slept [slept]. not bad at all!", "4: 8 is better though", "3: {4}."],
      ["0: [slept] of sleep. that'll do.", "1: THAT'LL DO GREAT"],
    ],
    short: [
      ["3: only [slept] of sleep, sweetie?", "2: Even I need more, and I'm perfect.", "? It was worth it > 2: Was it a concert? Say it was a concert. | 3: nap today, please", "? I know, I know > 3: no judging. early night tonight? | 0: judging a little."],
      ["0: [slept]. that's a nap.", "5: a GOOD nap", "0: it was the whole night.", "5: oh. oh no", "? Tonight will be better > 0: i'll believe it at eleven. | 1: WE BELIEVE IT NOW", "? Coffee will fix it > 4: coffee fixes 0 of 7 things | 3: water too, please"],
    ],
  },
  missed: [
    ["4: yesterday had some empty boxes", "3: and today has fresh ones. come here", "0: one day is nothing. two is a pattern."],
    ["1: yesterday was a rest day!!", "4: it wasn't on the plan as a rest day", "1: it was a SURPRISE rest day"],
    ["2: We don't talk about yesterday.", "5: what happened yesterday", "2: We don't talk about it."],
    ["0: yesterday wasn't a full one.", "3: that's okay. start with the smallest thing today", "5: i'm the smallest thing"],
  ] as Scene[],

  /* ---------- Bias of the day, one list for each of them ---------- */
  bias: [
    [
      ["0: apparently i'm today's bias.", "1: LEADER!! LEADER!! LEADER!!", "0: please [mission]. that's all i want.", "? On it > 0: good. | 1: she's smiling. i can see it. she's SMILING", "? What do I get? > 0: a coin and my respect. | 4: respect isn't in the spreadsheet"],
      ["0: center spot today. it's bright here.", "0: if you [mission], i'll do one dance move.", "2: One?", "0: one."],
    ],
    [
      ["1: IT'S MY DAY!!!!! I'M THE BIAS!!!!!", "0: we know. everyone knows. the neighbors know.", "1: ONE mission: [mission]!!! we can do it!!!", "? Let's gooo > 1: LET'S GOOOOOOO | 5: goooo", "? Calm down, sunshine > 1: i am SO calm right now!!!!"],
      ["1: center spot!!! hi mom!!!", "3: hi, love", "1: today's mission is to [mission]! i already believe in you!!!"],
    ],
    [
      ["2: Finally. A day about me.", "4: yesterday you also said that", "2: Yesterday I was practicing. Now: [mission]. For me.", "? For you, anything > 2: I'm framing this message.", "? For my exam, actually > 2: The exam is also about me, if you think about it."],
      ["2: The crown fits. Of course it does.", "2: My one wish: [mission]. And applause.", "5: 👏", "2: Thank you, small one."],
    ],
    [
      ["3: oh, it's my day? you really didn't have to", "1: IT'S AUTOMATIC BUT WE LOVE YOU", "3: then please [mission], and eat something warm after", "? I will, promise > 3: I packed you a snack | 5: where", "? You're the sweetest > 3: stop it, I'm all pink | 4: you're always pink"],
      ["3: center spot! I brought cookies for everyone", "3: today, just [mission]. slowly is fine", "5: how many cookies is everyone"],
    ],
    [
      ["4: i'm the bias. as calculated.", "0: it's a rotation.", "4: AS CALCULATED. mission: [mission]. time starts now", "? Challenge accepted > 4: finally, a worthy opponent", "? No timers, please > 4: fine. a very quiet timer | 3: {4}. no timer."],
      ["4: first place today, me", "2: It's not a competition.", "4: that's what second place says. now go [mission]"],
    ],
    [
      ["5: i'm the bias????", "5: i want to thank carrots", "5: mission: [mission]. then we eat", "? Yes chef > 5: 👩‍🍳🥕", "? Who gave you a crown? > 5: found it. it's shiny. it's mine | 0: it's yours until midnight."],
      ["5: center spot. so this is what tall feels like", "0: you're the same height.", "5: SO TALL. ok go [mission] while i enjoy it"],
    ],
  ] as Scene[][],
  thanks: [
    ["0: mission done. i saw that.", "0: *one dance move*", "1: SHE DID IT!!! SHE DID THE MOVE!!!"],
    ["1: MISSION COMPLETE!!! I'M CRYING!!! IN A HAPPY WAY!!!", "3: here, a tissue"],
    ["2: You did my mission. You may kiss the ring.", "4: you don't have a ring", "2: It's a figure of speech, and also buy me a ring."],
    ["3: you did it! I knew you would. I made you a sticker in my head", "5: can i see it", "3: it's in my head, love"],
    ["4: mission done. that's 1 coin for you and 1 win for me", "0: how is it your win", "4: good management"],
    ["5: MISSION DID!!!", "0: done.", "5: MISSION DONE DID!!!"],
  ] as Scene[],

  /* ---------- What you did ---------- */
  done,
  full: [
    ["1: EVERYTHING IS DONE!!!! THE WHOLE LIST!!!!", "0: full day. proud of you.", "1: {0} SAID PROUD!!! screenshot this!!!", "? *takes a bow* > 2: The bow could be deeper, but yes.", "? I'm so tired > 3: then rest, you earned it | 5: come nap with me. bring bread"],
    ["4: 100%. my favorite number", "5: i'm so full i'm a circle", "3: you did so well today, sweetie"],
    ["2: A full day. I'd give a speech, but I'm emotional.", "4: she has the speech ready, it's 9 pages", "2: Ten."],
    ["0: that's the list. all of it.", "5: party???", "1: PARTY!!!!!", "0: quiet party.", "1: party. (quiet)"],
  ] as Scene[],
  late: [
    ["4: so. nobody has done [job] today 👀", "0: [her] is looking at the door.", "3: there's still time! even ten minutes is something", "? On my way > 1: THEY'RE COMING!!! | 0: told you.", "? Not today, sorry > 3: that's okay, tell us tomorrow | 4: noted (with love)"],
    ["5: who skipped [job] 👀", "2: Don't look at me. Well, do look at me, but not because of that.", "? I'm hiding > 5: me too. it's fun here | 0: we can see both of you.", "? Doing it now! > 4: timer started. kidding. mostly"],
    ["2: [her] has been sitting next to [job] all day. Alone. In dramatic lighting.", "0: you put that light there.", "2: And it's working."],
    ["1: friendly reminder!!! [job]!!! it's lonely!!!", "0: that was loud for a friendly one.", "1: friendly REMINDER!!!"],
  ] as Scene[],
  streak: [
    ["4: [n] days in a row. i checked twice", "1: [n]!!!! IN A ROW!!!!", "0: this is a habit now. congratulations, you're stuck with us."],
    ["3: [n] days without a gap, look at you", "2: I've never done anything [n] days in a row, except be stunning."],
  ] as Scene[],
  best: [
    ["4: NEW BEST. [skill]: [score]. i'm updating everything", "1: AAAAAAAAAA", "0: aaa.", "1: {0} SCREAMED!!! KIND OF!!!", "? AAAAAA > 1: AAAAAAAAAAAAA | 5: AAAA (what are we screaming about)", "? It was luck > 0: it was not luck. | 4: luck isn't in the spreadsheet"],
    ["2: [score] in [skill]. Your best ever. I'm putting it in my biography.", "3: we saw you work for it, sweetie"],
  ] as Scene[],
  score: [
    ["4: [skill]: [score]. saved", "0: every number helps.", "3: and you're more than a number, okay?"],
    ["1: a new [skill] score!!! [score]!!!", "4: now we know what to fix", "5: i know what to fix. lunch"],
  ] as Scene[],
  essay: [
    ["2: [words] words. I read every single one, out loud, in the bath.", "3: that explains the echo", "0: good essay."],
    ["4: essay finished, [words] words", "1: that's more words than i said today!!!", "0: impossible."],
    ["5: i ate your essay", "0: she means she liked it.", "5: no. well, also that", "? It's saved, right? > 0: it's saved. | 5: i only ate the copy", "? How did it taste? > 5: like chapter two"],
  ] as Scene[],
  word: [
    ["0: today's word is “[word]”.", "1: i'm going to use it in EVERY sentence", "0: please don't."],
    ["2: “[word]”. It even sounds expensive.", "4: one more word in the bank", "5: can the bank also hold snacks"],
    ["3: “[word]”, what a nice one", "5: [word] [word] [word] [word]", "0: she does this until bedtime now."],
  ] as Scene[],

  /* ---------- Games ---------- */
  plush: [
    ["1: A PLUSHIE!!!! YOU WON THE [plush]!!!!", "4: one coin? respect", "5: can i eat it", "0: no."],
    ["2: The [plush] is cute. Not as cute as me, but cute.", "3: let's make it a little bed in the pixel room", "5: i was in a machine once. it was a fridge"],
    ["4: new item in the collection: [plush]", "4: the machine never stood a chance", "1: THE MACHINE NEVER STOOD A CHANCE"],
    ["5: who is this. who is the [plush]", "3: a new friend, sweetie", "5: does the new friend have snacks", "? They share > 5: welcome to the family", "? They are the snack > 0: please don't tell her that. | 5: 👀"],
    ["0: you caught the [plush].", "0: i would have caught it too.", "4: you tried nine times yesterday", "0: that was research."],
  ] as Scene[],
  gold: [
    "1: AAAAAAAAAAAAAAAAAAAA",
    "4: THE GOLDEN BUNNY. THE RAREST ONE. I NEED TO SIT DOWN",
    "2: Gold. Finally someone in this house understands me.",
    "0: okay. that was actually cool.",
    "5: she looks like me but rich",
    "3: I'm so proud, I'm calling everyone",
    "? I am unstoppable > 4: confirmed by the spreadsheet | 1: UNSTOPPABLE!!!!",
    "? Pure luck > 0: no. we were watching. that was skill.",
  ] as Scene,
  karaoke: [
    ["1: YOU DID KARAOKE WITHOUT ME???", "2: [score] points. My vocal lessons are paying off.", "0: your what?"],
    ["4: karaoke: [score] points. words are basically a sport", "5: i sang too. i know one word. it's carrot"],
  ] as Scene[],
  lightsticks: [
    ["1: THE LIGHTSTICKS!!! [score]!!! THE CROWD WENT WILD!!!", "0: we were the crowd.", "1: WE WENT WILD!!!"],
    ["4: [score] on the lightsticks. let me check who's first", "4: it's me. but it's close", "2: Nobody has ever seen your score, {4}.", "4: it's private"],
  ] as Scene[],

  /* ---------- Anything ---------- */
  random: [
    ["2: Who ate the strawberry cake in the room?", "4: there are crumbs and very small footprints", "5: could be anyone", "? It was me > 2: I trusted you. | 5: WE NEVER FOUND THE REAL ONE", "? Check the bunny > 5: i want a lawyer | 3: I'll bake another one"],
    ["1: if we had a debut song what would it be called", "2: “Look at Me (I'm Violet)”", "4: “First Place”", "0: “Nap”.", "5: “Carrot (carrot remix)”", "? “Groundhog Day” > 1: THAT'S A HIT!!! | 0: we'd sing it every day.", "? The carrot remix > 5: platinum | 2: I'm leaving the group."],
    ["5: do fish know that it's raining", "0: …", "0: i'm not going to sleep tonight.", "? They feel it > 5: i knew it. smart little guys", "? Go to bed > 5: it's day | 5: anyway do birds know about fridges"],
    ["4: i raced {5} to the door and won", "5: we were racing?", "4: 1 to 0"],
    ["3: I made soup! who wants soup", "1: ME", "5: me", "2: Is it a pretty soup?", "3: it has little stars in it", "2: Me.", "? Save some for me > 3: yours has extra stars", "? What kind? > 3: warm | 0: that's not a kind. it's good though."],
    ["2: New rule: nobody walks in front of me during my window moment.", "0: your what?", "2: When I look out of the window. Sadly. In good light."],
    ["1: what's our fandom name!!!", "4: “the winners”", "5: “snacks”", "3: “sweethearts”?", "? Sweethearts! > 3: oh, that makes me so happy | 2: I'll allow it.", "? Snacks, obviously > 5: HELLO MY SNACKS | 0: this is how it ends."],
    ["0: someone moved the plant.", "5: it wanted to see the tv", "0: did it say that.", "5: with its leaves"],
    ["4: arm wrestling results: me, me, me, {3}", "3: I didn't want to hurt your feelings, so I stopped after one"],
    ["1: who wants to practice the choreo", "2: I was born ready.", "0: you were born late. your own story.", "2: Fashionably."],
    ["5: i put googly eyes on the fridge", "3: so that's why I said good morning to it", "? I love it > 5: his name is frank | 0: we're keeping frank.", "? Why though > 5: he looked lonely"],
    ["2: Describe me in one word.", "1: SPARKLY", "4: loud", "3: lovely", "0: here.", "5: tall", "? Iconic > 2: You understand me. | 2: The rest of you, take notes.", "? Dramatic > 2: *faints* | 0: noted."],
    ["3: reminder that you can stand up and stretch right now", "4: i'm already stretching. i started before you said it", "5: i'm lying down but in a stretched way"],
    ["0: quiet today.", "1: TOO QUIET", "0: and it's over."],
  ] as Scene[],
  night: [
    ["3: it's getting late, sweetie. phone down soon?", "2: I need nine hours to look this effortless.", "5: zzz", "? Going to bed! > 3: good night, sleep tight | 0: good night.", "? One more video > 0: that's how it starts. | 4: it's never one"],
    ["0: lights out soon.", "1: good NIGHT!!! (whisper)", "0: that was not a whisper."],
    ["5: i'm already in my pajamas", "2: You've been in them since noon.", "5: i like to be early"],
    ["4: whoever falls asleep first wins", "5: zzzzz", "4: …she's too good at this", "? I'm in > 4: go. now. you're losing", "? Not sleepy yet > 3: just lie down and look at the ceiling a bit | 0: the ceiling is boring. it works."],
    ["2: Dream of me.", "1: dream of ALL of us!!", "3: dream of nothing, just rest"],
  ] as Scene[],

  /* ---------- Big days ---------- */
  mock: [
    "4: mock day. this is the one where mistakes are FREE",
    "1: FREE MISTAKES!!!",
    "0: it's practice. it only has to teach you something.",
    "3: water, a snack, and a comfy sweater",
    "5: i'll guard your chair",
    "? Wish me luck > 2: You don't need luck, you have me. | 1: GOOD LUCK ANYWAY!!!",
    "? I'm nervous > 3: that just means you care. breathe with me | 0: in. out. good.",
  ] as Scene,
  eve: [
    "0: tomorrow.",
    "3: no more studying tonight, you've done it already",
    "4: i checked the spreadsheet. you're ready",
    "5: i put a carrot in your pocket for luck",
    "1: we'll all be there!!! quietly!!!",
    "? Thank you, all of you > 3: always, sweetie | 2: I'm not crying. It's the lighting.",
    "? I'm scared > 0: that's normal. you know more than you think. | 3: go to bed early, we'll wake up with you",
  ] as Scene,
  exam: ["0: this is it.", "1: YOU'VE GOT THIS!!!!", "2: Walk in there like I walk in anywhere.", "4: read the question twice. then win", "3: breathe, love", "5: 🥕🍀", "? Let's go > 0: go. | 1: GOOOOOO"] as Scene,
  over: [
    "1: IT'S OVER!!!! YOU DID THE EXAM!!!!",
    "4: whatever the score is, you showed up every day. i have proof",
    "3: now you rest. that's an order",
    "5: so do we get cake",
    "? CAKE > 5: CAKE | 1: CAAAAKE",
    "? What do I do now? > 2: Whatever you want. Imagine that. | 0: sleep. then everything else.",
  ] as Scene,

  /* ---------- Your status ---------- */
  status: {
    "In my study era": [["2: An era. I respect an era.", "4: putting it in the spreadsheet", "1: STUDY ERA!!! what do we wear"], ["0: good.", "1: we should be quiet then!!! SHHHH!!!", "0: {1}."]],
    "Main character today": [["2: Excuse me?", "0: there's room for two.", "2: …Fine. You get the left side."], ["1: YES YOU ARE!!!", "5: i'm the tree in the background"]],
    "Sleepy": [["5: SAME", "3: lie down for a bit, love", "0: we'll keep it down. {1}?", "1: i didn't say anything"], ["5: welcome to the club. here's your blanket", "2: Sleepy, but make it cute."]],
    "Need a hug": [["3: come here", "1: GROUP HUG!!!", "0: okay. one hug.", "5: i'm in the middle. it's warm"], ["3: always. what happened, sweetie?", "2: I'll allow you to touch the hair.", "5: i brought you half of my snack. the good half"]],
    "Groundhog day": [["0: again?", "5: again?", "0: again?", "5: again?"], ["4: same day again? good, that's called training", "3: then let's put one nice new thing in it"]],
    "Locked in": [["4: finally. let's work", "0: doors closed. phone away.", "1: (cheering quietly)"], ["2: Focused people have such good jawlines.", "4: 25 minutes, go"]],
    "Boba break": [["5: WHERE", "3: enjoy it! and drink some water too", "4: extra pearls, that's the correct answer"], ["2: Less ice, half sugar. I'm not difficult.", "5: i will have the lid"]],
  } as Record<string, Scene[]>,
  anyStatus: [
    ["1: NEW STATUS!!!", "0: we see it.", "5: i like it. it has letters"],
    ["2: That's very “you”.", "3: we're with you, whatever it is"],
    ["4: status noted", "1: we support this!!! whatever it is!!!"],
  ] as Scene[],
};
