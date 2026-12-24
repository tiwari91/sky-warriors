// The story of the career, chapters 1 to 3. A line: [ who, mood, text ]. "hero" is the player.
// Cast: "person:pose:clothes". Everybody and every place here is invented.
import { callFor } from "./career.js";
import { PLACES } from "./task.js";
import { L } from "./world.js";

const HOME = L - 2080;      // where a lesson joins the way to the runway

export const CH1 = [
	{ id: "platform", ch: 1, kind: "scene", place: "platform", title: "Chandanpur station. {me} is 22", cast: [ "maa:shrug", "hero:stand:home", "papa:stand" ], pic: "The day I left home",
		lines: [ [ "maa", "sad", "I packed twelve parathas. Share nine." ], [ "papa", "calm", "The air force has a kitchen, Sudha." ], [ "maa", "calm", "Is it MY kitchen? And {me}, fly slowly. Not too high." ] ],
		choices: [ { text: "\"I will call every Sunday, Maa.\"", do: { family: 8, skill: -2 }, set: c => { c.flags.sunday = true; }, say: [ [ "maa", "happy", "Every Sunday! Papa, you are my witness." ] ] }, { text: "\"I will study day and night.\"", do: { skill: 5, family: -4 }, say: [ [ "papa", "happy", "Good. But eat also. In between, at night." ] ] } ] },
	{ id: "night", ch: 1, kind: "scene", place: "crewroom", title: "Flying school, the night before the medical check", cast: [ "hero:stand:suit", "tenzin:shrug" ],
		lines: [ [ "tenzin", "shocked", "Tomorrow the doctor looks inside us. What if she finds the samosas?" ], [ "hero", "calm", "Then she will write a book about you, Tenzin." ] ],
		choices: [ { text: "Go to bed at nine", do: { health: 5 }, say: [ [ "tenzin", "sad", "Nine? My grandmother sleeps later than you." ] ] }, { text: "Run ten rounds in the dark", do: { skill: 3, health: -7 }, note: "You will be tired at the check", set: c => { c.flags.ran = true; }, say: [ [ "tenzin", "happy", "I will count for you. From my bed." ] ] } ] },
	{ id: "breath", ch: 1, kind: "breath", place: "clinic", title: "Medical check", cast: [ "hero:sit:suit", "doctor:board" ], lines: [ [ "doctor", "calm", "Breathe in, breathe out. Keep the ball between the lines." ] ] },
	{ id: "refused", ch: 1, kind: "scene", place: "clinic", when: c => !c.flags.breath, title: "Refused", cast: [ "hero:sit:suit", "doctor:board" ],
		lines: [ [ "doctor", "sad", "Not today, {me}. Your heart runs faster than a jet." ], [ "hero", "shocked", "Refused? But I already told the whole street!" ], [ "doctor", "happy", "I said today. Come back in two weeks." ] ],
		choices: [ { text: "Rest at home for two weeks", do: { health: 12, family: 6 }, say: [ [ "doctor", "calm", "Good. Fewer parathas than your mother says." ] ] }, { text: "Train slowly with Tenzin every morning", do: { health: 7, trust: 5 }, say: [ [ "doctor", "happy", "Slowly. The word is slowly." ] ] } ] },
	{ id: "breath2", ch: 1, kind: "breath", easy: true, place: "clinic", when: c => !c.flags.breath, title: "Medical check, second try", cast: [ "hero:sit:suit", "doctor:board" ], lines: [ [ "doctor", "happy", "You look better. Slow breaths. Think of a river." ] ] },
	{ id: "circuit", ch: 1, kind: "flight", lesson: true, place: "apron", title: "Lesson 1: up and down", cast: [ "teacher:proud", "hero:stand:pilot" ],
		lines: [ [ "teacher", "calm", "I am Virk. I have no jokes. Take off, come round, land softly." ], [ "teacher", "calm", "Near the ground, hold the UP key a little. The runway is not your enemy." ] ],
		task: { hops: [ [ 1500, HOME, 150 ] ] }, pass: r => r.home && r.q >= 1 && !r.grass ? { ok: true, text: r.q === 2 ? "Up and down, soft as butter" : "Up and down, in one piece" } : { ok: false, text: r.home ? "A landing for a kangaroo. Again" : "The ground won. Again" } },
	{ id: "marriage", ch: 1, kind: "scene", place: "phone", title: "Sunday, a call from home", cast: [ "hero:phone:suit", "tenzin:stand" ],
		lines: [ [ "maa", "happy", "{me}! The Tripathis know somebody for you. Tall! Own scooter!" ], [ "hero", "shocked", "Maa, trainees may not marry. It is a real rule." ], [ "maa", "sad", "Who made that rule? A bachelor?" ] ],
		choices: [ { text: "\"It must wait. And I want to choose myself.\"", do: { family: 2, trust: 2 }, say: [ [ "maa", "calm", "Hm. Choose. But choose before I am ninety." ] ] }, { text: "Laugh, and ask about her knee", do: { family: 7 }, say: [ [ "maa", "happy", "My knee! You remembered! It is a very bad knee." ] ] }, { text: "\"The line is... krrr... very bad...\"", do: { skill: 3, family: -7 }, note: "She knows that trick", say: [ [ "tenzin", "happy", "Best radio noise in our whole class." ] ] } ] },
	{ id: "lowfly", ch: 1, kind: "flight", lesson: true, place: "apron", title: "Lesson 2: low and quiet", cast: [ "teacher:board", "hero:proud:pilot" ],
		lines: [ [ "teacher", "calm", "Now stay low. Ten seconds below fifty metres, through the gorge." ], [ "teacher", "happy", "Flying under the bridge is forbidden. I will look at the birds." ] ],
		task: { from: 1700, end: 5600, low: 10 }, pass: r => r.home && r.low >= 10 && r.crashes < 2 ? { ok: true, text: `${Math.round(r.low)} seconds low. The fish waved` } : { ok: false, text: r.low < 10 ? `Only ${Math.round(r.low)} seconds low. I saw you from my bed. Again` : "Too low. That is called digging. Again" } },
	{ id: "form", ch: 1, kind: "flight", lesson: true, place: "apron", title: "Lesson 3: together", cast: [ "teacher:proud", "hero:stand:pilot" ],
		lines: [ [ "teacher", "calm", "I fly in front. You stay in the ring at my left wing." ], [ "teacher", "calm", "Small moves. W is faster, S is slower. Be a quiet neighbour." ] ],
		task: { from: 1700, end: 9400, lead: true, hold: 13 }, pass: r => r.held >= r.hold ? { ok: true, text: "Close, calm, and no scratches" } : { ok: false, text: "You were in another village. Again" } },
	{ id: "solo", ch: 1, kind: "flight", lesson: true, place: "apron", title: "First solo", cast: [ "teacher:stand", "hero:proud:pilot" ],
		lines: [ [ "teacher", "calm", "Today I stay on the ground. My knees asked for it." ], [ "hero", "shocked", "Alone, sir?" ], [ "teacher", "happy", "The jet will be there too. Go. Bring both back." ] ],
		task: { hops: [ [ 4300, HOME, 170 ] ] }, pass: r => r.home ? { ok: true, text: "Your first solo. Nobody held your hand" } : { ok: false, text: "You walked back alone. Also a solo. Again" } },
	{ id: "wings", ch: 1, kind: "scene", place: "stall", title: "The evening after", cast: [ "teacher:stand", "hero:proud:suit", "tenzin:cheer" ], pic: "First solo. Virk sir almost smiled",
		lines: [ [ "teacher", "calm", "I trained two hundred pilots. You are one of them." ], [ "tenzin", "happy", "From him that is a love letter!" ] ],
		choices: [ { text: "Pay chai for everybody", do: { trust: 7 }, say: [ [ "teacher", "happy", "Two sugars. And you did not see me smile." ] ] }, { text: "Call home first", do: { family: 8 }, say: [ [ "papa", "happy", "Alone? In the sky? Sudha! Bring the sweets!" ] ] } ] },
	{ id: "r1", ch: 1, kind: "rank", to: 1, place: "apron", cast: [ "teacher:salute", "hero:salute:suit" ] }
];

export const CH2 = [
	{ id: "squadron", ch: 2, kind: "scene", place: "crewroom", title: "First squadron. {me} is {age}", cast: [ "arjun:stand", "hero:salute:suit", "kavya:proud" ],
		lines: [ [ "arjun", "happy", "New pilot! Do you play carrom? Say no. Kavya takes salaries." ], [ "kavya", "happy", "Only half of them. Welcome, {me}. No call sign yet?" ], [ "hero", "calm", "Not yet, ma'am." ], [ "kavya", "calm", "It will find you. Usually after something silly." ] ],
		choices: [ { text: "Play carrom until late", do: { trust: 7, health: -5 }, say: [ [ "kavya", "happy", "Thank you for my new shoes, {me}." ] ] }, { text: "Read the jet's handbook, then sleep", do: { skill: 5, health: 3 }, say: [ [ "arjun", "calm", "A pilot who reads. We must study this." ] ] }, { text: "Call home about the new squadron", do: { family: 7 }, say: [ [ "maa", "happy", "Are the others eating well? Give them my number." ] ] } ] },
	{ id: "first", ch: 2, kind: "flight", place: "apron", title: "First real mission", cast: [ "ops:board", "hero:salute:pilot" ],
		lines: [ [ "ops", "calm", "Three unknown drones in the valley. Nobody sits in them. Stop them." ], [ "ops", "happy", "Help Iqbal with the jet, listen to Lobo, and come back in one piece." ] ],
		task: { base: [ "engine", "tower" ], drones: 3, missile: true, day: "wind", alarm: "Drones in our valley! This one is yours!" }, after: (c, r) => { c.call = callFor(r); } },
	{ id: "callsign", ch: 2, kind: "call", place: "stall", title: "The tea stall decides", cast: [ "kavya:proud", "hero:shrug:suit", "fuel:stand", "arjun:cheer" ], pic: "The day I became {call}",
		lines: [ [ "fuel", "happy", "Silence! The council of the tea stall has spoken." ], [ "kavya", "happy", "Every pilot gets a name from the sky. This is yours." ] ] },
	{ id: "wedding", ch: 2, kind: "scene", place: "lawn", title: "On leave: a cousin's wedding", cast: [ "maa:stand", "naina:stand", "hero:stand:kurta", "rohan:stand" ],
		lines: [ [ "naina", "happy", "You are the pilot? I build bridges. Please stop flying under them." ], [ "rohan", "happy", "I teach nine-year-olds. So I also know danger." ], [ "maa", "happy", "I am not looking. I only stand near the sweets." ] ],
		choices: [ { text: "Ask Naina for a dance", do: { family: 8 }, set: c => { c.partner = "naina"; }, say: [ [ "naina", "happy", "One dance. If you step on me, I build a wall." ] ] }, { text: "Ask Rohan for a dance", do: { family: 8 }, set: c => { c.partner = "rohan"; }, say: [ [ "rohan", "happy", "I dance like I correct homework. Slowly, with sighs." ] ] }, { text: "Dance with Maa. Love can wait", do: { family: 6, trust: 2 }, say: [ [ "maa", "happy", "Left foot, {me}! The other left!" ] ] } ] },
	{ id: "r2", ch: 2, kind: "rank", to: 2, place: "apron", cast: [ "ops:salute", "hero:salute:suit" ] }
];

export const CH3 = [
	{ id: "convert", ch: 3, kind: "flight", lesson: true, jet: "garuda", place: "apron", title: "A bigger bird. {me} is {age}", cast: [ "wso:proud", "hero:stand:pilot" ],
		lines: [ [ "wso", "happy", "I am Ira. I sit behind you, watch the screen, and bring biscuits." ], [ "wso", "calm", "She is heavy but quick. Turn and press E: the nozzles swing her round." ] ],
		task: { from: 2100, drones: 1, hops: [ [ 6400, HOME, 170 ] ] }, pass: r => r.home ? { ok: true, text: "You and the Garuda are friends now" } : { ok: false, text: "She threw you off. Again" } },
	{ id: "posting", ch: 3, kind: "scene", place: "office", title: "A hard posting", cast: [ "ops:board", "hero:stand:suit" ],
		lines: [ [ "ops", "calm", "Three far bases need a pilot, {call}. None of them is a holiday." ], [ "hero", "calm", "Which one is easy, ma'am?" ], [ "ops", "happy", "The one you do not pick. It is always that one." ] ],
		choices: [ [ "snow", "Take socks. Then take more socks." ], [ "desert", "The sand gets into everything. Even into the tea." ], [ "coast", "Learn to like rain that comes from the side." ] ].map(([ id, t ]) => ({ text: `${PLACES[id].name}, ${PLACES[id].text.toLowerCase()}`, note: PLACES[id].risk, set: c => { c.place = id; }, say: [ [ "ops", "happy", t ] ] })) },
	{ id: "distance", ch: 3, kind: "scene", place: "quarters", when: c => !!c.partner, title: "One suitcase, two people", cast: c => [ `${c.partner}:stand`, "hero:stand:home" ],
		lines: c => c.partner === "naina" ? [ [ "naina", "calm", "Two years far away. And my bridge here needs three." ], [ "naina", "sad", "I am proud of you. I am also angry. Both fit in one person." ] ] : [ [ "rohan", "calm", "My class wrote you a letter. It has a hundred spelling mistakes." ], [ "rohan", "sad", "I do not like this posting. I like you. That is my whole problem." ] ],
		choices: [ { text: "\"Marry me first. Small wedding, big lunch.\"", do: { family: 14, skill: -2 }, note: "The wedding is this week", set: c => { c.flags.married = true; }, say: [ [ "maa", "happy", "SMALL? I already invited four hundred." ] ] }, { text: "\"Let us wait. I will write every week.\"", do: { family: 4, skill: 2 }, set: c => { c.flags.letters = true; }, say: [ [ "hero", "happy", "Real letters. With tea stains, so you know it is me." ] ] }, { text: "\"Maybe we should stop here.\"", do: { family: -8, skill: 5 }, note: "This ends it", set: c => { c.flags.ended = c.partner; c.partner = ""; }, say: [ [ "hero", "sad", "Thank you for the dances. All of them." ] ] } ] },
	{ id: "alone", ch: 3, kind: "scene", place: "quarters", when: c => !c.partner && !c.flags.ended, title: "One suitcase", cast: [ "maa:stand", "hero:stand:home", "papa:stand" ],
		lines: [ [ "maa", "calm", "So far away, and nobody to check your sweater?" ], [ "papa", "calm", "Let them be, Sudha. Some birds fly alone and sing very well." ] ],
		choices: [ { text: "Stay two extra days with them", do: { family: 11, trust: -3 }, say: [ [ "maa", "happy", "Two days! I start with the big pot." ] ] }, { text: "Leave early and learn the new base", do: { skill: 5, family: -4 }, say: [ [ "papa", "calm", "Go. But phone when you land. Not only when you crash." ] ] } ] },
	{ id: "hospital", ch: 3, kind: "scene", place: "phone", title: c => `${PLACES[c.place].name}, late at night`, cast: [ "hero:phone:suit", "kavya:stand" ],
		lines: [ [ "maa", "sad", "Papa is in hospital. His heart. He says I must not tell you." ], [ "hero", "shocked", "Maa... there is a mission in the morning." ], [ "maa", "calm", "I know. I am not asking. I am only telling." ] ],
		choices: [ { text: "Go home tonight. The mission waits a week", do: { family: 15, trust: -8 }, set: c => { c.flags.papa = "went"; }, say: [ [ "kavya", "calm", "Go. I tell Meera ma'am. She will shout, then help." ] ] }, { text: "Fly in the morning, then take the first train", do: { family: -7, trust: 9 }, note: "You will fly with a heavy heart", set: c => { c.flags.heavy = true; c.flags.papa = "late"; }, say: [ [ "hero", "sad", "Tell him to wait for me. Tell him it is an order." ] ] }, { text: "Ask Kavya to sit with him. Her leave starts today", do: { family: 3, trust: 2 }, note: "It is not the same as you", set: c => { c.flags.papa = "kavya"; }, say: [ [ "kavya", "happy", "I take the carrom board. He will be well, and poor." ] ] } ] },
	{ id: "hard", ch: 3, kind: "flight", jet: "garuda", place: "apron", title: c => `${PLACES[c.place].name}. ${PLACES[c.place].risk}`, cast: [ "ops:board", "hero:salute:pilot", "wso:proud" ],
		lines: c => [ [ "ops", "calm", { snow: "Drones over the pass, {call}. The runway is ice. Brake early.", desert: "Drones behind the dunes, {call}. Full power cooks the engine. Short bites only.", coast: "Drones in the storm, {call}. It is night. Trust your ring and your ears." }[c.place] ], [ "wso", "happy", { snow: "I brought soup. If it freezes, it is a weapon.", desert: "I brought water. And a broom.", coast: "I brought a torch. For the biscuits." }[c.place] ] ],
		task: c => ({ base: [ "fuel", "tower" ], drones: 3, missile: true, place: c.place, alarm: "Drones! Everybody up, and hold on to your hats!" }) },
	{ id: "after3", ch: 3, kind: "scene", place: "stall", title: "Two weeks later", cast: [ "papa:stand", "hero:stand:suit", "maa:stand" ], pic: c => `${PLACES[c.place].name}. Papa came to see it himself`,
		lines: c => [ [ "papa", "happy", "The doctors said no travel. So I travelled quietly." ], { went: [ "papa", "calm", "You sat by my bed for a week and snored. Best medicine." ], kavya: [ "papa", "calm", "Your friend Kavya won my watch. I like her." ], late: [ "papa", "calm", "You flew that morning. I was angry until lunch. Then I was proud." ] }[c.flags.papa], [ "maa", "calm", "Enough. Who wants a paratha?" ] ],
		choices: [ { text: "\"I should come home more often.\"", do: { family: 8 }, set: c => { c.flags.promise = true; }, say: [ [ "papa", "happy", "Come. The roof still leaks. It misses you." ] ] }, { text: "\"Come, Papa. I will show you the jet.\"", do: { trust: 5, family: 4 }, say: [ [ "papa", "shocked", "So big! And THIS you fly slowly, yes?" ] ] } ] },
	{ id: "r3", ch: 3, kind: "rank", to: 3, place: "apron", cast: [ "ops:salute", "hero:salute:suit" ] }
];
