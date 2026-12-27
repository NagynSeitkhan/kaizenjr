// The fan call: Speaking Part 1 as a K-pop video call event. Six short calls, one
// question each. The questions are written for this page. No database in here, the
// browser uses it too.
export const CALL = "fancall"; // its row in FunSave
export const HELLO = 4; // seconds: she says hi and you read the question
export const TALK = 30; // seconds of the call
export const BYE = 3;
const ORDER = [3, 1, 4, 0, 2, 5]; // the kind one first, the hungry one last

const QUESTIONS: string[][] = [
  [
    "Do you prefer mornings or evenings?",
    "Do you enjoy spending time alone?",
    "What kind of books do you like to read?",
    "Is there a quiet place near your home?",
    "How often do you watch films?",
    "Do you find it easy to wait for things?",
    "Do you like looking at the night sky?",
    "What do you usually do before you go to sleep?",
    "Did you read a lot when you were a child?",
    "Can you study in a noisy place?",
    "Do you prefer to watch films at home or at the cinema?",
    "Do you ever write things by hand?",
    "What do you like to do when it rains?",
    "Are you good at keeping secrets?",
    "Do you like to sit by the window when you travel?",
    "How often do you turn off your phone?",
    "Do you prefer short conversations or long ones?",
    "Was there a subject you didn’t like at school?",
    "Do you prefer quiet music or loud music?",
    "Do you like going for walks?",
  ],
  [
    "What kind of music gives you energy?",
    "Do you do any sport?",
    "What’s your favourite season?",
    "Did you enjoy sport at school?",
    "Do you like singing?",
    "What do you usually do at the weekend?",
    "Do you enjoy going to parties?",
    "What was the last concert or show you went to?",
    "Do you like trying new things?",
    "What do people do for fun in your city?",
    "Do you prefer to exercise alone or with other people?",
    "What was your favourite game when you were a child?",
    "Are you looking forward to anything at the moment?",
    "Do you like cold weather?",
    "Would you like to learn to dance?",
    "When did you last laugh a lot?",
    "Do you know how to swim?",
    "Do you like playing board games?",
    "What do you do when you’re bored?",
    "Do you like being in a big group of people?",
  ],
  [
    "Do you like taking photos of yourself?",
    "What colours do you like to wear?",
    "Do you enjoy shopping for clothes?",
    "How often do you look in the mirror?",
    "Do you keep your old photos?",
    "How often do you change your hairstyle?",
    "Do you prefer comfortable clothes or beautiful ones?",
    "Would you like to be famous?",
    "Do you like wearing jewellery?",
    "Do you post photos online?",
    "Who takes the best photos of you?",
    "Do you enjoy visiting museums?",
    "What do you usually wear to work or university?",
    "Do you like your name?",
    "Did you like drawing when you were a child?",
    "Do you ever buy clothes online?",
    "When did someone last say something nice about you?",
    "Do you like decorating your room?",
    "Do you ever wear perfume?",
    "What’s the most beautiful place in your city?",
  ],
  [
    "Who do you live with?",
    "Do you have any pets?",
    "How much sleep do you usually get?",
    "Do you like your home town?",
    "What do you like most about your home?",
    "How often do you see your family?",
    "Do you like giving presents?",
    "Do you have many close friends?",
    "Who do you call when you have good news?",
    "Do you know your neighbours well?",
    "What do you do to stay healthy?",
    "Do you drink enough water?",
    "Are you similar to anyone in your family?",
    "How do you relax after a long day?",
    "Do you like having guests at home?",
    "Have you ever looked after someone else’s pet?",
    "What was your childhood home like?",
    "Do you have any plants at home?",
    "Do you find it easy to remember birthdays?",
    "Do you ever take a nap during the day?",
  ],
  [
    "Do you work, or are you a student?",
    "Why did you choose your subject?",
    "How do you usually get to work or university?",
    "Do you make to-do lists?",
    "Were you good at maths at school?",
    "Are you usually on time?",
    "Which app do you use most often?",
    "How do you plan your day?",
    "Do you prefer to study in the morning or at night?",
    "Do you like working in a team?",
    "What’s the first thing you do when you get to work?",
    "Do you ever lose things?",
    "Is your room usually tidy?",
    "Do you use a paper calendar or the one on your phone?",
    "How much time do you spend on a computer each day?",
    "Do you find it easy to save money?",
    "How long does it take you to get to work?",
    "What job did you want to have when you were a child?",
    "Do you enjoy long train journeys?",
    "What would you like to learn next?",
  ],
  [
    "What do you usually eat for breakfast?",
    "Do you like cooking?",
    "What’s a popular dish in your country?",
    "Do you have a favourite snack?",
    "How often do you eat in restaurants?",
    "Do you like vegetables?",
    "What food did you like when you were a child?",
    "Do you prefer sweet food or salty food?",
    "Do you drink more tea or coffee?",
    "Who cooks the best food in your family?",
    "Have you ever tried to bake a cake?",
    "Do you like spicy food?",
    "Is there any food you don’t like?",
    "How often do you have food delivered?",
    "What do you usually have for lunch?",
    "Do you eat a lot of fruit?",
    "Do you like eating with other people?",
    "Have you ever grown your own vegetables?",
    "Is there a food you’d like to try one day?",
    "Do you ever watch something while you eat?",
  ],
];
export const CALLS = QUESTIONS[0].length;
// They can't hear you, so nobody says how good the answer was.
const HI: string[][] = [
  ["oh. it’s you. good.", "hi. my camera is on, right?", "i rehearsed a smile for this. anyway.", "quick. before they notice i’m having fun."],
  ["HIIIII!!! IT’S YOU!!!", "CAN YOU SEE ME??? I CAN SEE YOU!!!", "I’VE BEEN WAITING ALL DAY!!!", "WE ONLY HAVE 30 SECONDS!!! TALK FAST!!!"],
  ["Hello. Yes, it’s really me.", "Wait. Is this my good side? Okay, go.", "You may take one screenshot.", "I wore my best outfit for this call."],
  ["hi sweetie! did you eat?", "you came! i’m so happy", "hello hello, are you warm enough?", "there you are! i saved you a seat"],
  ["hello. we have 30 seconds. i checked", "caller number one. well, number 4012", "i prepared a question. it’s a good one", "good evening. this call is in my calendar"],
  ["hi!!! are you holding food?", "hello i ate the signal but it’s fine", "hi. i’m a bunny. ok next topic", "QUICK. before they take the snacks away"],
];
const BYES: string[][] = [
  ["bye. i waved. you didn’t see it.", "ok. same time tomorrow. or whatever.", "that was 30 seconds? hm."],
  ["NOOO!!! ONE MORE MINUTE!!!", "BYEEEE!!! I LOVE YOU!!!", "THE STAFF IS PULLING ME AWAY!!!"],
  ["You’re welcome.", "I’ll sign your photo. Twice.", "Goodbye. Remember my face."],
  ["bye sweetie, sleep early!", "take care of yourself, okay?", "aww, already? bye bye"],
  ["time. exactly 30 seconds. beautiful", "bye. i’ll write the report", "next call in 3, 2"],
  ["wait i didn’t get to the carrot part", "bye!!! send soup!!!", "ok bye i’m going to eat the phone"],
];
export interface Talk {
  by: number;
  hi: string;
  question: string;
  bye: string;
}
export const callOf = (id: number): Talk[] =>
  ORDER.map((by) => ({ by, hi: HI[by][(id + by) % HI[by].length], question: QUESTIONS[by][id % CALLS], bye: BYES[by][(id + by) % BYES[by].length] }));

export interface CallSave {
  v: 1;
  calls: { id: number; day: string }[];
}
export function readCalls(x: unknown): CallSave {
  const calls = (x as Partial<CallSave> | null)?.calls;
  const seen = new Set<number>();
  return {
    v: 1,
    calls: (Array.isArray(calls) ? calls : [])
      .filter((c) => c && Number.isInteger(c.id) && c.id >= 0 && typeof c.day === "string" && /^\d{4}-\d\d-\d\d$/.test(c.day) && !seen.has(c.id) && seen.add(c.id))
      .map((c) => ({ id: c.id, day: c.day })),
  };
}
export const nextCall = (s: CallSave) => 1 + Math.max(-1, ...s.calls.map((c) => c.id));
export const called = (id: number, day: string) => (s: CallSave): CallSave => (s.calls.some((c) => c.id === id) ? s : { v: 1, calls: [...s.calls, { id, day }] });
