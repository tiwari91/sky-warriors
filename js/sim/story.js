// People, faults, days and the things they say. Everybody here is invented.
export const PILOTS = [
	{ id: "arjun", name: "Arjun Rawat", call: "Thermos", gift: "steady", good: "Steady hands", hint: "wind cannot shake him" },
	{ id: "kavya", name: "Kavya Nair", call: "Carrom", gift: "sharp", good: "Sharp shot", hint: "locks on twice as fast" },
	{ id: "tenzin", name: "Tenzin Dorje", call: "Jalebi", gift: "turns", good: "Fast turns", hint: "round and round, like his name" }
];
// The jets. The numbers are made for this game, they are not facts about the real aircraft. Tejas is the first one: its numbers must stay as they are.
export const JETS = {
	tejas: { id: "tejas", name: "Tejas", text: "small jet, one engine", size: [ 13.2, 8.2, 4.4 ], good: "Turns easily, short take-off", tank: 215, cruise: 135, fast: 190, slow: 88, lift: 62, push: 1, turn: 1, lag: 1, rockets: 7, flares: 3, lock: 1, cone: 0, pump: 1, stations: [ "Oil", "Side panel", "Wheel", "Air intake", "Nose probe" ] },
	su30: { id: "su30", name: "Su-30MKI", text: "big jet, two engines, two seats", size: [ 21.9, 14.7, 6.4 ], fins: 2.2, good: "Fast, 10 rockets, nozzle turn (E)", tank: 290, cruise: 150, fast: 238, slow: 92, lift: 76, push: 0.72, turn: 0.86, lag: 0.82, rockets: 10, flares: 4, lock: 0.7, cone: 0.03, pump: 0.78, nozzle: true, back: true, stations: [ "Left engine", "Right engine", "Side panel", "Wheel", "Air intake", "Nose probe" ] },
	hawk: { id: "hawk", name: "Hawk", text: "trainer, two seats", size: [ 12.4, 9.9, 4 ], good: "Slow and gentle", tank: 230, cruise: 122, fast: 160, slow: 82, lift: 54, push: 0.8, turn: 0.95, lag: 0.95, rockets: 2, flares: 2, lock: 1, cone: 0, pump: 1.1, stations: [ "Oil", "Side panel", "Wheel", "Air intake", "Nose probe" ] },
	rafale: { id: "rafale", name: "Rafale", text: "medium jet, two engines", size: [ 15.3, 10.9, 5.3 ], good: "Quick and agile, 8 rockets", tank: 245, cruise: 144, fast: 220, slow: 90, lift: 68, push: 0.88, turn: 0.95, lag: 0.95, rockets: 8, flares: 4, lock: 0.85, cone: 0.01, pump: 0.9, stations: [ "Left engine", "Right engine", "Side panel", "Wheel", "Air intake", "Nose probe" ] },
	mig21: { id: "mig21", name: "MiG-21", text: "old jet, one engine", size: [ 15.8, 7.2, 4.1 ], good: "Fast landing, small tank, 5 rockets", tank: 170, cruise: 145, fast: 215, slow: 100, land: 14, lift: 80, push: 0.86, turn: 0.82, lag: 0.9, rockets: 5, flares: 2, lock: 1.1, cone: 0, pump: 1.25, stations: [ "Oil", "Side panel", "Wheel", "Air intake", "Nose probe" ] }
};
// The jets of quick play. The Hawk is only for the lessons.
export const QUICK = [ "tejas", "su30", "rafale", "mig21" ];
// Names from older versions, in saved games and links.
const OLD = { cheel: "tejas", garuda: "su30" };
export const jetId = id => Object.hasOwn(JETS, id) ? id : Object.hasOwn(OLD, id) ? OLD[id] : "tejas";
export const CREW = {
	wso: { name: "Ira Menon", job: "Weapons officer" },
	ops: { name: "Meera Sethi", job: "Operations officer" },
	fuel: { name: "Balbir Gill", job: "Fuel truck driver" },
	engine: { name: "Iqbal Ansari", job: "Engine technician" },
	marshal: { name: "Disco Thapa", job: "Marshaller" },
	tower: { name: "Lobo", job: "Tower" }
};
// Each day asks for a different pilot.
export const DAYS = [
	{ id: "wind", need: "steady", text: "Strong wind in the valley" },
	{ id: "quick", need: "sharp", text: "The drones are quick today" },
	{ id: "missile", need: "turns", text: "The drones carry fast missiles" }
];
export const FAULTS = [
	{ id: "oil", at: 0, lamp: "OIL", fix: "Oil was low. One litre, and one for luck.", miss: "The oil was low, so the engine ran hot and slow." },
	{ id: "cover", at: 4, lamp: "SPEED", fix: "Cover still on the nose! It even says REMOVE.", miss: "A cover stayed on the nose, so the speed dial was blind." },
	{ id: "tool", at: 3, lamp: "ENGINE", fix: "My spanner! I looked for it all week.", miss: "A spanner sat in the air intake, so the engine coughed." },
	{ id: "tyre", at: 2, lamp: "TYRE", fix: "Tyre was flat, like my first roti.", miss: "A soft tyre made take-off slow and landing wobbly." },
	{ id: "panel", at: 1, lamp: "PANEL", fix: "Panel shut. It was waving at everybody.", miss: "A loose panel shook the jet and pulled it to one side." }
];
export const SAY = {
	alarm: [ [ "ops", "Drones in our valley! Chai down, everybody up!" ], [ "ops", "Drones again. Uninvited, like my cousins. Move!" ] ],
	ops: [ [ "ops", "Who flies? Quick, before they all volunteer." ], [ "ops", "I need one pilot. Awake, if possible." ] ],
	tired: [ [ "pilot", "Not sleeping, ma'am. Resting my eyes, tactically." ], [ "pilot", "Night duty, ma'am. But chai is also a fuel." ] ],
	fresh: [ [ "pilot", "Yes ma'am! Boots on, hair combed, let's go!" ], [ "pilot", "Finally! I was losing at ludo anyway." ] ],
	fuel: [ [ "fuel", "Tanker express! Mind the baggage train." ], [ "fuel", "One full plate of fuel, coming up!" ] ],
	bump1: [ [ "fuel", "Oho! Small kiss. No scratch, no paperwork." ], [ "fuel", "Sorry, sorry! Brakes were sleeping." ] ],
	fill: [ [ "fuel", "Say when! Up to the green line is one mission." ], [ "fuel", "Say when. Not like at weddings, please." ] ],
	more: [ [ "fuel", "That is a snack, not a meal. More!" ] ],
	light: [ [ "engine", "So little? You are feeding a bird, not a jet." ], [ "pilot", "Light tank, light heart. Let's be quick." ] ],
	right: [ [ "engine", "Perfect plate, Balbir ji. Not one drop extra." ], [ "fuel", "Exactly full. My mother would say: eat more." ] ],
	heavy: [ [ "engine", "Arre, it is a jet, not a water tanker!" ], [ "pilot", "Heavy like Sunday lunch, but we go far." ] ],
	spill: [ [ "engine", "Balbir ji, the ground does not fly!" ], [ "fuel", "...The grass was also thirsty." ] ],
	engine: [ [ "engine", "Something is wrong. I smell it. Or that is lunch." ], [ "engine", "She is hiding something from me. Let me look." ] ],
	wrong: [ [ "engine", "No, no. That is how it should look." ], [ "engine", "This is fine. Older than me, but fine." ] ],
	missed: [ [ "engine", "No more time! It is probably nothing. Probably." ], [ "engine", "Go, go! I will worry from here." ] ],
	marshal: [ [ "marshal", "Watch the hands. Ignore the hips." ], [ "marshal", "Four signals. Practised at three weddings." ] ],
	great: [ [ "marshal", "Aha! That was art." ], [ "pilot", "Clear as a bell, Disco!" ] ],
	oops: [ [ "pilot", "Disco, was that a signal or a mosquito?" ], [ "pilot", "Left? Right? Wedding?" ] ],
	tower: [ [ "tower", "Tower here. Show me your lists, children." ], [ "tower", "Checking. Nobody flies before my tick marks." ] ],
	early: [ [ "tower", "Patience! The light is red. Red like chutney." ] ],
	clear: [ [ "tower", "Clear for take-off! Bring back my sky." ], [ "tower", "Clear for take-off! And wear a sweater." ] ],
	clearBut: [ [ "tower", "Engine has a question mark. Go, but watch the lamps." ] ],
	up: [ [ "pilot", "Wheels up! Good morning, mountains." ] ],
	low: [ [ "tower", "Stay low. Lower means more points." ] ],
	bridge: [ [ "pilot", "Under the bridge! Nobody tell the tower." ], [ "tower", "I saw that. Do it again on the way back." ] ],
	steady: [ [ "tower", "Drone ahead! Point your nose at it." ], [ "tower", "One drone, flying straight. Politely remove it." ] ],
	weaver: [ [ "tower", "This one zigzags. Fire as soon as you lock!" ] ],
	diver: [ [ "tower", "This one hides behind rocks. Wait for it." ] ],
	rock: [ [ "pilot", "The rock ate my rocket!" ] ],
	wind: [ [ "tower", "Wind is jumping. Wait for a quiet moment?" ] ],
	cloud: [ [ "tower", "Cloud in the valley mouth. Wait for the gap?" ] ],
	plane: [ [ "tower", "Transport plane coming in. Go now, or wait?" ] ],
	busy: [ [ "tower", "No! One runway, one plane." ] ],
	risky: [ [ "tower", "Now? ...Now. Hold on tight!" ] ],
	seat: [ [ "wso", "Back seat ready. I see everything. Also your snacks." ], [ "wso", "Two engines, two people. One of us is always right." ] ],
	seeL: [ [ "wso", "Drone, left! Come left." ], [ "wso", "Ten o'clock. The other left. Good." ] ], seeR: [ [ "wso", "Drone, right! Come right." ], [ "wso", "Two o'clock, and it looks nervous." ] ], seeC: [ [ "wso", "Straight ahead. I am helping the lock." ] ],
	hidden: [ [ "wso", "Behind the rocks. Stay in the middle." ] ], locked: [ [ "wso", "Locked! Fire, fire!" ], [ "wso", "Got it. Now, please!" ] ], six: [ [ "wso", "Missile, six o'clock! Turn!" ] ], near: [ [ "wso", "Now! Flares, flares!" ] ],
	nozzle: [ [ "wso", "Oof! My lunch turned later than we did." ], [ "wso", "Warn me before you do that!" ] ],
	hit: [ [ "pilot", "One less mosquito!" ], [ "pilot", "Got it! Straight in the pocket." ], [ "tower", "Beautiful! The canteen is clapping." ] ],
	fled: [ [ "tower", "It ran away. Coward with batteries." ] ],
	missile: [ [ "tower", "Missile behind you! Turn hard, then flares!" ] ],
	safe: [ [ "pilot", "It liked the flares more than me. Good!" ], [ "tower", "Diwali came early! Well done!" ] ],
	back: [ [ "pilot", "It is coming back! Turn, turn!" ] ],
	crash: [ [ "engine", "I JUST cleaned that jet!" ], [ "tower", "We do not talk about this one. Again!" ], [ "pilot", "The mountain moved. I swear." ] ],
	home: [ [ "tower", "Come home. Through the gates, and slowly." ], [ "marshal", "I see you! Waving both hands!" ] ],
	dry: [ [ "pilot", "Fuel is nearly gone. Balbir ji, we will talk." ] ],
	around: [ [ "tower", "Too long! Go round and try again." ] ],
	eject: [ [ "pilot", "I am out! Parachute fine. Send chai." ] ],
	butter: [ [ "tower", "Did you land? My tea did not even move." ] ],
	okland: [ [ "tower", "Good landing. Welcome home!" ] ],
	grass: [ [ "tower", "The runway is the grey part." ] ],
	bump: [ [ "engine", "That was a landing? I felt it in my teeth." ] ]
};
