/* The questions for speaking practice. They're written for this page in the style of the test, not taken from
   it. The Part 1 subjects are ones that people reported from tests in autumn 2026. The front page and the
   speaking page both use this file, so they always agree on today's questions. */
(() => {
  "use strict";
  /* kind | question | point | point | point | last line | Part 3 questions about the same subject... */
  const cards = `
People|Describe a person who taught you something useful|who this person is|what they taught you|how they taught it|and explain why it is still useful to you|What makes someone a good teacher?|Do people learn better from teachers or from friends?|Will technology ever replace teachers?
People|Describe someone in your family you enjoy spending time with|who this person is|how often you see each other|what you do together|and explain why you enjoy their company|How has family life changed in your country?|Is it better to live with parents or alone as a young adult?|What can older people teach younger people?
People|Describe a person you know who works very hard|who this person is|what kind of work they do|how you know them|and explain how you feel about the way they work|Is hard work more important than talent?|Why do some people work too much?|How can companies help workers rest?
People|Describe a friend who is very different from you|who this friend is|how you met|how you are different|and explain why you are still good friends|What makes a friendship last?|Is it easy to make friends as an adult?|Are online friendships as real as others?
People|Describe a famous person you would like to have dinner with|who this person is|what they are known for|what you would ask them|and explain why you chose this person|Why are people so interested in celebrities?|Should famous people be role models?|How has social media changed fame?
People|Describe a person who gave you good advice|who this person is|what the advice was|what you did after hearing it|and explain how the advice helped you|Who do young people ask for advice?|When is it better not to follow advice?|Should professionals or friends help with career choices?
Places|Describe a place where you can relax|where it is|how often you go there|what you do there|and explain why it helps you relax|Why is it hard for people to relax today?|Do cities have enough quiet places?|Is watching a screen a good way to rest?
Places|Describe a city you would like to live in for a year|where the city is|what you know about it|what you would do there|and explain why you want to live there|What makes a city good to live in?|Why do young people move to big cities?|What problems do growing cities have?
Places|Describe a place you know that is very noisy|where it is|when you go there|what makes it so noisy|and explain how you feel when you are there|Is noise a real problem in cities?|Who should control noise levels?|Why do some people like noisy places?
Places|Describe a building you find interesting|where it is|what it looks like|what it is used for|and explain why it interests you|Should old buildings be protected?|How are modern homes different from older ones?|Does the design of a building affect how people feel?
Places|Describe a cafe or restaurant you like|where it is|what you usually order|who you go with|and explain why you like it|Why do people enjoy eating out?|Are traditional dishes becoming less popular?|What makes a small business succeed?
Places|Describe a natural place in your country that visitors should see|where it is|how to get there|what people can do there|and explain why it is worth visiting|How can tourism damage nature?|Should people pay to enter natural parks?|Why do city people like going to nature?
Things|Describe something you own that you use every day|what it is|how you got it|what you use it for|and explain how life would be without it|Do people own too many things?|Why do people want the newest products?|Is it better to repair things or replace them?
Things|Describe a gift you enjoyed giving|what it was|who you gave it to|how you chose it|and explain why you enjoyed giving it|When do people give gifts in your country?|Is an expensive gift a better gift?|Do children receive too many presents?
Things|Describe an app or website that helps you|what it is|how you found it|how you use it|and explain why it is helpful|How have apps changed daily life?|Should children have limits on screen time?|What risks come with sharing data online?
Things|Describe something you saved money to buy|what it was|how long you saved|how you felt when you bought it|and explain if it was worth the wait|Should children learn about money at school?|Why do some people find it hard to save?|Does buying things make people happy?
Things|Describe a piece of clothing you like wearing|what it looks like|where you got it|when you wear it|and explain why you like it so much|Do clothes show who we are?|Should schools have uniforms?|What are the problems with fast fashion?
Things|Describe a meal you can cook well|what it is|how you learned to make it|who you cook it for|and explain why you like making it|Should everyone learn to cook?|Why do people cook less than before?|How do eating habits differ between generations?
Experiences|Describe a time when you had to wait for something|what you were waiting for|how long you waited|what you did while waiting|and explain how you felt about it|Are people less patient than before?|How can businesses make waiting easier?|Can waiting be good for us?
Experiences|Describe a time you helped someone|who you helped|what the problem was|how you helped|and explain how you felt afterwards|Why do some people like to volunteer?|Do people in cities help each other less?|Should schools teach children to help others?
Experiences|Describe a time you made a mistake and learned from it|what the mistake was|when it happened|what you did about it|and explain what you learned|Why are people afraid of mistakes?|Do we learn more from success or failure?|How should managers react to mistakes?
Experiences|Describe a journey that did not go as planned|where you were going|who you were with|what went wrong|and explain how you felt at the end|What makes a trip stressful?|Do people prefer planned or free trips?|How will travel change in the future?
Experiences|Describe a time you were very busy|when it was|what you had to do|how you organized your time|and explain how you felt when it was over|Why are people so busy today?|How can people manage time better?|Is being busy a sign of success?
Experiences|Describe an important decision you made|what the decision was|what your other options were|who helped you decide|and explain if you think it was the right one|Which decisions are hardest for young people?|Is it better to decide fast or slowly?|Should parents make decisions for teenagers?
Experiences|Describe a time you tried something for the first time|what you tried|where and when it happened|who was with you|and explain if you would do it again|Why do some people avoid new things?|Are young people more open to change?|How can people become more confident?
Experiences|Describe a celebration you remember well|what the celebration was for|who was there|what people did|and explain why you remember it so well|Why are celebrations important?|Have traditional celebrations changed?|Do people spend too much on them?
Experiences|Describe a time you received good service|where you were|what you needed|what the person did|and explain why you were happy with it|What does good customer service mean?|Will machines replace people in service jobs?|Why do some companies give poor service?
Experiences|Describe a time you worked in a team|what the team had to do|who was in it|what your part was|and explain how well the team worked together|What makes a good team leader?|Is it better to work alone or in a group?|How does remote work change teams?
Ideas|Describe a skill you would like to learn|what the skill is|how you would learn it|how long it would take|and explain why you want to learn it|Which skills will matter most in the future?|Is it harder to learn as an adult?|Can people learn everything online?
Ideas|Describe a goal you want to reach in the next few years|what the goal is|when you decided on it|what you need to do|and explain why it matters to you|Why do people set goals?|Is it bad to change your goals?|How do goals change with age?
Ideas|Describe a habit you would like to change|what the habit is|when it started|what you have tried so far|and explain why you want to change it|Why are bad habits hard to break?|How do children learn good habits?|Can technology help with healthy habits?
Ideas|Describe a job you think is important for society|what the job is|what people in it do|what skills it needs|and explain why it is so important|Why are some important jobs badly paid?|Which jobs may disappear?|What matters more, salary or interest?
Ideas|Describe an invention that changed how people live|what it is|who uses it|what people did before it|and explain why it was such a big change|Do inventions always improve life?|Who should pay for scientific research?|What problem should inventors solve next?
Ideas|Describe a rule you agree or disagree with|what the rule is|where it applies|what happens if people break it|and explain why you agree or disagree with it|Why do we need rules?|Should children help make rules at home?|Are there too many rules at work?
Media|Describe a film or series you could watch again|what it is|what it is about|when you first saw it|and explain why you would watch it again|Why do people rewatch the same things?|Are films better at home or in a cinema?|Do films influence how people behave?
Media|Describe a song that means a lot to you|what the song is|when you first heard it|when you listen to it|and explain why it is special|How does music affect our mood?|Is traditional music still popular?|Why does some music become popular all over the world?
Media|Describe a book or article that taught you something|what it was|why you read it|what it was about|and explain what you learned from it|Do people read less than before?|Will paper books disappear?|How can parents help children enjoy reading?
Media|Describe a video you watched online that you liked|what it was about|how you found it|who you shared it with|and explain why you liked it|Why are short videos so popular?|Can people learn well from videos?|How do we know if something online is true?
Media|Describe an interesting piece of news you heard|what the news was|where you heard it|who you talked about it with|and explain why it was interesting|Where do people get their news today?|Is there too much bad news?|How can we spot fake news?
Media|Describe a sport or game you enjoy|what it is|how you play or watch it|who you do it with|and explain why you enjoy it|Why are sports important for children?|Are professional players paid too much?|Are video games a kind of sport?
People|Describe a person who helped you|who this person is|why you needed help|what this person did|and explain how you felt about it|Is it easy to ask other people for help?|Why do some people prefer to solve problems alone?|How can communities support people in need?
Things|Describe a piece of technology you find useful|what it is|when you started using it|what you use it for|and explain why it is so useful to you|Do people depend on technology too much?|How do older and younger people use technology differently?|What new technology will change our lives next?
Experiences|Describe an event you enjoyed attending|what the event was|where it was|what happened there|and explain why you enjoyed it|Why do people like going to big events?|Is watching an event online as good as being there?|Should the government pay for public events?
Places|Describe a place in your city that you like to visit|where it is|how often you go there|what you do there|and explain why you like it|What makes a public place attractive?|Are there enough free places to go in your city?|How will cities change in the next twenty years?
`.trim().split("\n").map(l => { const [kind, q, a, b, c, last, ...more] = l.split("|"); return { kind, q, points: [a, b, c], last, more }; });
  /* The test always opens with one of the first three: you, your home or where you're from. */
  const part1 = [
    {"topic":"Your work or studies","qs":["Do you work or are you a student?","Why did you choose that subject or job?","What do you find most interesting about it?","What would you like to do in the future?"]},
    {"topic":"Your home","qs":["Do you live in a house or an apartment?","Which room do you spend the most time in?","What would you like to change about your home?","Do you plan to live there for a long time?"]},
    {"topic":"Your hometown","qs":["Where is your hometown?","What do you like most about it?","Has it changed much since you were a child?","Is it a good place for young people?"]},
    {"topic":"Computers and tablets","qs":["How often do you use a computer?","When did you first learn to use one?","Do you prefer a computer or a phone for studying?","What would be difficult for you without a computer?"]},
    {"topic":"Collecting things","qs":["Do you collect anything?","Did you collect things as a child?","Why do you think people like collecting things?","Where do people keep things that they collect?"]},
    {"topic":"Losing things","qs":["Do you often lose things?","What do you do when you can't find something?","Have you ever found something that wasn't yours?","How do you make sure you don't forget things?"]},
    {"topic":"Paper","qs":["Do you still write on paper?","Do you prefer paper books or books on a screen?","When was the last time you got a letter or a card?","Do you think people should use less paper?"]},
    {"topic":"Shoes","qs":["What kind of shoes do you wear most often?","Do you prefer comfortable shoes or good-looking shoes?","Have you ever bought shoes online?","Do you spend a lot of money on shoes?"]},
    {"topic":"Advertisements","qs":["Where do you usually see advertisements?","Is there an advertisement you remember well?","Have you ever bought something because of an advertisement?","Do you skip advertisements when you can?"]},
    {"topic":"Secondary school","qs":["Did you enjoy secondary school?","What was your favourite subject there?","Are you still in touch with your friends from school?","Would you like to go back for one day?"]},
    {"topic":"Fruit and vegetables","qs":["Which fruit do you like best?","Did you like vegetables as a child?","How often do you eat fresh fruit?","Is it easy to buy good fruit in winter where you live?"]},
    {"topic":"Feeling tired","qs":["When do you usually feel tired?","What do you do when you feel tired?","Do you feel more tired after studying or after sport?","How many hours of sleep do you need?"]},
    {"topic":"Travelling","qs":["Do you like travelling?","What was your last trip?","Do you prefer to travel alone or with other people?","Which country would you like to visit next?"]},
    {"topic":"Being polite","qs":["Are you a polite person?","Who taught you to be polite?","How do people show that they are polite in your country?","Is it important to be polite to people you don't know?"]},
    {"topic":"Headphones","qs":["Do you often use headphones?","What do you listen to with them?","Are there places where people shouldn't use headphones?","Do you choose headphones for the sound or for the look?"]},
    {"topic":"Music","qs":["What kind of music do you like?","When do you usually listen to music?","Have you ever been to a concert?","Did you learn to play an instrument as a child?"]},
    {"topic":"Social media","qs":["Which social media do you use most?","How much time do you spend on it every day?","Do you like posting photos?","Would you like to use it less?"]},
    {"topic":"Dreams","qs":["Do you often remember your dreams?","Do you like hearing about other people's dreams?","Do you think dreams mean something?","Have you ever had the same dream twice?"]},
    {"topic":"Evenings","qs":["What do you usually do in the evening?","Do you prefer evenings at home or outside?","Do you do the same things on weekends?","What did you do in the evening as a child?"]},
    {"topic":"Parks","qs":["How often do you go to a park?","What do people do in parks in your city?","Did you play in parks as a child?","Would you like to have more parks near your home?"]},
    {"topic":"Remembering names","qs":["Are you good at remembering names?","What do you do when you forget someone's name?","Does your name have a special meaning?","Is it important to remember people's names?"]},
    {"topic":"The weather","qs":["What is the weather like in your city now?","What is your favourite season?","Does the weather change your mood?","Would you like to live in a warmer country?"]}
  ];
  const OPENING = 3, others = part1.slice(OPENING), plain = t => String(t || "").toLowerCase().replace(/[^a-z ]/g, "").trim();
  const prime = n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return n > 1; };
  const step = n => { let k = 7; while (!prime(k) || n % k === 0) k++; return k; }; // goes through all of them before one comes back
  const start = day => Math.round(Date.parse(day + "T00:00:00Z") / 864e5), at = (list, n) => list[((n * step(list.length)) % list.length + list.length) % list.length];
  globalThis.SPEAKING = {
    cards, part1,
    /* The same questions all day on every device. "topic" is the card from your study plan, if there is one. */
    today(day, topic) {
      const n = start(day), card = plain(topic) && cards.find(c => plain(c.q) === plain(topic));
      return { card: card || at(cards, n), part1: [part1[((n % OPENING) + OPENING) % OPENING], at(others, n * 2), at(others, n * 2 + 1)] };
    },
    random(kind) { const pool = cards.filter(c => !kind || c.kind === kind); return pool[Math.floor(Math.random() * pool.length)]; }
  };
})();
