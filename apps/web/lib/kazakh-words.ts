// Kazakh words with their Korean twins. The words were checked in Wiktionary, Claude wrote
// the sentences. A changed one needs a second check, because it's for practicing.

export interface Line {
  kk: string;
  en: string;
}
export interface Word {
  id: string;
  kk: string;
  ko: string;
  read: string; // how the Korean one sounds
  en: string;
  right: Line & { ko: string };
  wrong: Line; // correct grammar, but it can't be true
  twin?: [kk: string, ko: string, en: string]; // the same ending in both languages
}
const w = (id: string, kk: string, ko: string, read: string, en: string, right: [string, string, string], wrong: [string, string], twin?: Word["twin"]): Word => ({ id, kk, ko, read, en, right: { kk: right[0], ko: right[1], en: right[2] }, wrong: { kk: wrong[0], en: wrong[1] }, twin });

export const WORDS: Word[] = [
  w("carrot", "сәбіз", "당근", "danggeun", "carrot", ["Қоян сәбіз жейді.", "토끼가 당근을 먹어요.", "The rabbit eats a carrot."], ["Мен сәбізбен тіс жуамын.", "I brush my teeth with a carrot."]),
  w("sleep", "ұйқы", "잠", "jam", "sleep", ["Ұйқым келді.", "잠이 와요.", "I’m sleepy. In both languages, sleep “comes” to you."], ["Ұйқым қашса, бірден ұйықтап кетемін.", "When I can’t sleep, I fall asleep right away."]),
  w("spoon", "қасық", "숟가락", "sutgarak", "spoon", ["Сорпаны қасықпен ішемін.", "국을 숟가락으로 먹어요.", "I eat soup with a spoon."], ["Жаңбыр жауса, қасық киемін.", "When it rains, I wear a spoon."], ["қасықпен", "숟가락으로", "with a spoon"]),
  w("blanket", "көрпе", "이불", "ibul", "blanket", ["Түнде көрпе жамыламын.", "밤에 이불을 덮어요.", "At night I cover myself with a blanket."], ["Таңертең бір кесе көрпе ішемін.", "In the morning I drink a cup of blanket."]),
  w("butterfly", "көбелек", "나비", "nabi", "butterfly", ["Көбелек гүлге қонды.", "나비가 꽃에 앉았어요.", "The butterfly landed on a flower."], ["Көбелек автобус жүргізіп келді.", "The butterfly came driving a bus."], ["гүлге", "꽃에", "onto the flower"]),
  w("kettle", "шәйнек", "주전자", "jujeonja", "kettle", ["Шәйнек қайнап тұр.", "주전자가 끓고 있어요.", "The kettle is boiling."], ["Шәйнек маған ренжіп, үйіне кетті.", "The kettle got upset with me and went home."]),
  w("guest", "қонақ", "손님", "sonnim", "guest", ["Үйге қонақ келді.", "집에 손님이 왔어요.", "A guest came to our home."], ["Қонақ шәйнектің ішінде ұйықтап қалды.", "The guest fell asleep inside the kettle."], ["Үйге", "집에", "to the home"]),
  w("hedgehog", "кірпі", "고슴도치", "goseumdochi", "hedgehog", ["Кірпінің тікені бар.", "고슴도치는 가시가 있어요.", "A hedgehog has spines."], ["Кірпіні жастық қылып ұйықтаймын.", "I sleep with a hedgehog as my pillow."]),
  w("bus-stop", "аялдама", "정류장", "jeongnyujang", "bus stop", ["Аялдамада автобус күтіп тұрмын.", "정류장에서 버스를 기다리고 있어요.", "I’m waiting for the bus at the bus stop."], ["Аялдама бүгін кешігіп келді.", "The bus stop came late today."], ["Аялдамада", "정류장에서", "at the bus stop"]),
  w("lazy", "жалқау", "게으르다", "geeureuda", "lazy", ["Мысығым өте жалқау.", "우리 고양이는 아주 게을러요.", "My cat is very lazy."], ["Мысығым жалқау болғандықтан, күнде үй жинайды.", "My cat is lazy, so it cleans the house every day."]),
  w("star", "жұлдыз", "별", "byeol", "star", ["Аспанда жұлдыз көп.", "하늘에 별이 많아요.", "There are many stars in the sky."], ["Аспандағы жұлдызды шайға салып іштім.", "I put a star from the sky in my tea and drank it."], ["Аспанда", "하늘에", "in the sky"]),
  w("snowstorm", "боран", "눈보라", "nunbora", "snowstorm", ["Далада боран соғып тұр.", "밖에 눈보라가 쳐요.", "There’s a snowstorm outside."], ["Боранды сөмкеге салып, үйге алып келдім.", "I put the snowstorm in my bag and brought it home."], ["Далада", "밖에", "outside"]),
  w("grandma", "әже", "할머니", "halmeoni", "grandma", ["Әжем нан пісірді.", "할머니가 빵을 구웠어요.", "My grandma baked bread."], ["Әжем тойға ұшатын кілеммен келді.", "My grandma came to the party on a flying carpet."]),
  w("mirror", "айна", "거울", "geoul", "mirror", ["Мен айнаға қарадым.", "저는 거울을 봤어요.", "I looked in the mirror."], ["Айнаны нанға жағып жедім.", "I spread a mirror on bread and ate it."]),
  w("key", "кілт", "열쇠", "yeolsoe", "key", ["Кілтімді жоғалттым.", "열쇠를 잃어버렸어요.", "I lost my key."], ["Кілтке су құйсаң, гүлдейді.", "If you water a key, it blooms."], ["Кілтімді", "열쇠를", "the thing you lost gets an ending"]),
  w("stairs", "баспалдақ", "계단", "gyedan", "stairs", ["Баспалдақпен көтерілдік.", "계단으로 올라갔어요.", "We went up by the stairs."], ["Баспалдақты қалтама салып алдым.", "I put the stairs in my pocket."], ["Баспалдақпен", "계단으로", "by the stairs"]),
  w("umbrella", "қолшатыр", "우산", "usan", "umbrella", ["Қолшатырыңды ал, жаңбыр жауады.", "우산을 가져가세요. 비가 올 거예요.", "Take your umbrella, it’s going to rain."], ["Қолшатырды шайға малып жеймін.", "I dip my umbrella in tea and eat it."]),
  w("dream", "түс", "꿈", "kkum", "dream", ["Кеше қызық түс көрдім.", "어제 재미있는 꿈을 꿨어요.", "I had an interesting dream yesterday."], ["Түсімді табаға қуырып жедім.", "I fried my dream in a pan and ate it."]),
  w("glasses", "көзілдірік", "안경", "angyeong", "glasses", ["Көзілдірігім үстелде жатыр.", "안경이 책상 위에 있어요.", "My glasses are on the desk."], ["Көзілдірікті аяғыма киемін.", "I wear my glasses on my feet."]),
  w("rainbow", "кемпірқосақ", "무지개", "mujigae", "rainbow", ["Жаңбырдан кейін кемпірқосақ шықты.", "비가 온 뒤에 무지개가 떴어요.", "A rainbow came out after the rain."], ["Кемпірқосақты кір жуғышқа салдым.", "I put the rainbow in the washing machine."]),
  w("neighbor", "көрші", "이웃", "iut", "neighbor", ["Көршіміз өте жақсы адам.", "우리 이웃은 아주 좋은 사람이에요.", "Our neighbor is a very good person."], ["Көршім менің қалтамда тұрады.", "My neighbor lives in my pocket."]),
  w("frost", "аяз", "추위", "chuwi", "frost, bitter cold", ["Бүгін аяз қатты.", "오늘은 추위가 심해요.", "The cold is severe today."], ["Аязда мұз ериді.", "Ice melts in the bitter cold."]),
  w("rabbit", "қоян", "토끼", "tokki", "rabbit", ["Қоянның құлағы ұзын.", "토끼는 귀가 길어요.", "Rabbits have long ears."], ["Қоян арыстанды жеп қойды.", "The rabbit ate the lion."]),
  w("secret", "құпия", "비밀", "bimil", "secret", ["Бұл – біздің құпиямыз.", "이건 우리 비밀이에요.", "This is our secret."], ["Құпияны бәріне айту керек.", "A secret must be told to everyone."]),
  w("ant", "құмырсқа", "개미", "gaemi", "ant", ["Құмырсқа кішкентай, бірақ күшті.", "개미는 작지만 힘이 세요.", "An ant is small but strong."], ["Құмырсқа тоңазытқышты жалғыз көтерді.", "The ant lifted the fridge alone."]),
  w("gloves", "қолғап", "장갑", "janggap", "gloves", ["Қолғабыңды ки, күн суық.", "장갑을 끼세요. 날씨가 추워요.", "Put on your gloves, it’s cold."], ["Қолғапты аяғыма киемін.", "I wear gloves on my feet."]),
  w("gift", "сыйлық", "선물", "seonmul", "gift", ["Досыма сыйлық алдым.", "친구에게 줄 선물을 샀어요.", "I bought a gift for my friend."], ["Сыйлық маған ән айтып берді де, ұйықтап қалды.", "The gift sang me a song and fell asleep."], ["Досыма", "친구에게", "to my friend"]),
  w("lightning", "найзағай", "번개", "beongae", "lightning", ["Найзағай жарқ етті.", "번개가 번쩍했어요.", "The lightning flashed."], ["Найзағайды қапқа салып саттым.", "I put the lightning in a bag and sold it."]),
  w("brave", "батыл", "용감하다", "yonggamhada", "brave", ["Ол – батыл қыз.", "그 아이는 용감한 소녀예요.", "She is a brave girl."], ["Батыл адам өз көлеңкесінен қорқады.", "A brave person is afraid of their own shadow."]),
  w("pocket", "қалта", "주머니", "jumeoni", "pocket", ["Телефоным қалтамда.", "휴대폰이 주머니에 있어요.", "My phone is in my pocket."], ["Қалтамда үлкен теңіз бар.", "There’s a big sea in my pocket."], ["қалтамда", "주머니에", "in my pocket"]),
  w("cloud", "бұлт", "구름", "gureum", "cloud", ["Бүгін аспанда бұлт жоқ.", "오늘은 하늘에 구름이 없어요.", "There are no clouds in the sky today."], ["Бұлтты диванға төсеп қойдым.", "I spread a cloud over the sofa."], ["аспанда", "하늘에", "in the sky"]),
  w("lie", "өтірік", "거짓말", "geojinmal", "lie", ["Өтірік айтпа.", "거짓말하지 마세요.", "Don’t tell lies."], ["Өтірік – таза шындық.", "A lie is the pure truth."]),
  w("bridge", "көпір", "다리", "dari", "bridge", ["Біз көпірден өттік.", "우리는 다리를 건넜어요.", "We crossed the bridge."], ["Көпірді пешке пісіріп жедік.", "We baked the bridge in the oven and ate it."]),
  w("window", "терезе", "창문", "changmun", "window", ["Терезені аш.", "창문을 여세요.", "Open the window."], ["Терезе мені кешкі асқа шақырды.", "The window invited me to dinner."], ["Терезені", "창문을", "the thing you open gets an ending"]),
  w("space", "ғарыш", "우주", "uju", "space", ["Ғарышкер ғарышқа ұшты.", "우주비행사가 우주로 날아갔어요.", "The astronaut flew to space."], ["Ғарышқа автобуспен барып келдім.", "I went to space and back by bus."], ["ғарышқа", "우주로", "to space"]),
  w("button", "түйме", "단추", "danchu", "button (on clothes)", ["Түймем үзіліп қалды.", "단추가 떨어졌어요.", "My button came off."], ["Түймені қуырып жедім.", "I fried a button and ate it."]),
  w("patience", "шыдам", "인내심", "innaesim", "patience", ["Шыдамым таусылды.", "인내심이 바닥났어요.", "I ran out of patience."], ["Шыдамды тоңазытқышта сақтаймын.", "I keep patience in the fridge."]),
  w("cat", "мысық", "고양이", "goyangi", "cat", ["Мысық сүт ішіп отыр.", "고양이가 우유를 마시고 있어요.", "The cat is drinking milk."], ["Мысық менен кешірім сұрады.", "The cat apologized to me."]),
  w("boots", "етік", "부츠", "bucheu", "boots", ["Қыста етік киемін.", "겨울에 부츠를 신어요.", "I wear boots in winter."], ["Етігім мектепті үздік бітірді.", "My boot finished school with top marks."], ["Қыста", "겨울에", "in winter"]),
  w("grandchild", "немере", "손주", "sonju", "grandchild", ["Әжем немересін жақсы көреді.", "할머니는 손주를 사랑해요.", "Grandma loves her grandchild."], ["Немерем менен елу жас үлкен.", "My grandchild is fifty years older than me."], ["немересін", "손주를", "the one who is loved gets an ending"]),
  w("sea", "теңіз", "바다", "bada", "sea", ["Жазда теңізге барамыз.", "여름에 바다에 가요.", "In summer we go to the sea."], ["Теңізді бір шелекке құйып алдым.", "I poured the sea into one bucket."], ["теңізге", "바다에", "to the sea"]),
  w("pepper", "бұрыш", "고추", "gochu", "pepper", ["Бұрыш ащы болады.", "고추는 매워요.", "Pepper is hot."], ["Шашымды бұрышпен жуамын.", "I wash my hair with pepper."]),
  w("letter", "хат", "편지", "pyeonji", "letter", ["Досымнан хат келді.", "친구한테서 편지가 왔어요.", "A letter came from my friend."], ["Хатты турап, салат жасадым.", "I chopped a letter and made a salad."], ["Досымнан", "친구한테서", "from my friend"]),
  w("money", "ақша", "돈", "don", "money", ["Ақшам таусылды.", "돈이 다 떨어졌어요.", "I ran out of money."], ["Ақша ағашта өседі.", "Money grows on trees."]),
  w("desert", "шөл", "사막", "samak", "desert", ["Шөлде су аз.", "사막에는 물이 적어요.", "There’s little water in the desert."], ["Шөлде балықтар велосипед теуіп жүр.", "Fish are riding bicycles in the desert."], ["Шөлде", "사막에", "in the desert"]),
  w("soap", "сабын", "비누", "binu", "soap", ["Қолыңды сабынмен жу.", "비누로 손을 씻으세요.", "Wash your hands with soap."], ["Сабын – менің сүйікті тәттім.", "Soap is my favorite dessert."], ["сабынмен", "비누로", "with soap"]),
  w("leaf", "жапырақ", "잎", "ip", "leaf", ["Күзде жапырақ сарғаяды.", "가을에 잎이 노랗게 변해요.", "In autumn the leaves turn yellow."], ["Жапырақ маған хабарлама жазды.", "The leaf texted me."], ["Күзде", "가을에", "in autumn"]),
  w("table", "дастарқан", "밥상", "bapsang", "a table full of food", ["Дастарқан дайын, келіңіз!", "밥상을 차렸어요. 오세요!", "The table is set, please come!"], ["Дастарқан билеп, ән айтып берді.", "The table danced and sang a song."]),
];
