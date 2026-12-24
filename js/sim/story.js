// People, faults, days and the things they say. Everybody here is invented.
export const PILOTS = [
	{ id: "arjun", name: "Arjun Rawat", call: "Thermos", gift: "steady", good: "Steady hands", hint: "wind cannot shake him" },
	{ id: "kavya", name: "Kavya Nair", call: "Carrom", gift: "sharp", good: "Sharp shot", hint: "locks on twice as fast" },
	{ id: "tenzin", name: "Tenzin Dorje", call: "Jalebi", gift: "turns", good: "Fast turns", hint: "round and round, like his name" }
];
export const CREW = {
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
export const STATIONS = [ "Oil", "Side panel", "Wheel", "Air intake", "Nose probe" ];
export const FAULTS = [
	{ id: "oil", at: 0, lamp: "OIL", fix: "Oil was low. One litre, and one for luck.", miss: "The oil was low, so the engine ran hot and slow." },
	{ id: "cover", at: 4, lamp: "SPEED", fix: "Cover still on the nose! It even says REMOVE.", miss: "A cover stayed on the nose, so the speed dial was blind." },
	{ id: "tool", at: 3, lamp: "ENGINE", fix: "My spanner! I looked for it all week.", miss: "A spanner sat in the air intake, so the engine coughed." },
	{ id: "tyre", at: 2, lamp: "TYRE", fix: "Tyre was flat, like my first roti.", miss: "A soft tyre made take-off slow and landing wobbly." },
	{ id: "panel", at: 1, lamp: "PANEL", fix: "Panel shut. It was waving at everybody.", miss: "A loose panel shook the jet and pulled it to one side." }
];
export const SAY = {
	alarm: [ [ "ops", "Three unknown drones in our valley! Chai down, everybody up!" ], [ "ops", "Drones over the river again. Uninvited, like my cousins. Move!" ] ],
	ops: [ [ "ops", "Who flies? Quick, before they all volunteer." ], [ "ops", "I need one pilot. Awake, if possible." ] ],
	tired: [ [ "pilot", "Not sleeping, ma'am. Resting my eyes, tactically." ], [ "pilot", "Night duty, ma'am. But chai is also a fuel." ] ],
	fresh: [ [ "pilot", "Yes ma'am! Boots on, hair combed, let's go!" ], [ "pilot", "Finally! I was losing at ludo anyway." ] ],
	fuel: [ [ "fuel", "Balbir's tanker express, coming! Mind the yak, he outranks us." ], [ "fuel", "One full plate of fuel, coming hot. Well, not hot. Please, not hot." ] ],
	yak: [ [ "fuel", "Sorry sir! ...He is not even looking at me." ], [ "fuel", "Oho! Move, Group Captain Yak!" ] ],
	fill: [ [ "fuel", "Say when! Up to the green line is one mission." ], [ "fuel", "Say when. Not like at weddings, please." ] ],
	more: [ [ "fuel", "That is a snack, not a meal. More!" ] ],
	light: [ [ "engine", "So little? You are feeding a bird, not a jet." ], [ "pilot", "Light tank, light heart. Let's be quick." ] ],
	right: [ [ "engine", "Perfect plate, Balbir ji. Not one drop extra." ], [ "fuel", "Exactly full. My mother would say: eat more." ] ],
	heavy: [ [ "engine", "Arre, it is a jet, not a water tanker!" ], [ "pilot", "Heavy like Sunday lunch, but we go far." ] ],
	spill: [ [ "engine", "Balbir ji, the ground does not fly!" ], [ "fuel", "...The grass was also thirsty." ] ],
	engine: [ [ "engine", "One thing is wrong. I can smell it. Or that is lunch." ], [ "engine", "She is hiding something from me. Let me look." ] ],
	wrong: [ [ "engine", "No, no. That is how it should look." ], [ "engine", "This is fine. Older than me, but fine." ] ],
	missed: [ [ "engine", "No more time! It is probably nothing. Probably." ], [ "engine", "Go, go! I will worry from here." ] ],
	marshal: [ [ "marshal", "Eyes on me, Captain. Watch the hands, ignore the hips." ], [ "marshal", "Four signals. I have practised at three weddings." ] ],
	great: [ [ "marshal", "Aha! That was art." ], [ "pilot", "Clear as a bell, Disco!" ] ],
	oops: [ [ "pilot", "Disco, was that a signal or a mosquito?" ], [ "pilot", "Left? Right? Wedding?" ] ],
	tower: [ [ "tower", "Tower here. Let me see your lists, children." ], [ "tower", "Checking. Nobody flies before my tick marks." ] ],
	early: [ [ "tower", "Patience! The light is red. Red like chutney." ] ],
	clear: [ [ "tower", "All done. Clear for take-off! Bring back my sky." ], [ "tower", "Clear for take-off! And wear a sweater." ] ],
	clearBut: [ [ "tower", "One question mark on the engine list. Clear, but watch your lamps." ] ],
	up: [ [ "pilot", "Wheels up! Good morning, mountains." ] ],
	low: [ [ "tower", "Stay low, they cannot see you. Lower is better points." ] ],
	bridge: [ [ "pilot", "Under the bridge! Nobody tell the tower." ], [ "tower", "I saw that. Do it again on the way back." ] ],
	drone: [ [ "tower", "Drone ahead! Point your nose at it." ], [ "tower", "Next one, straight ahead. Politely remove it." ] ],
	hit: [ [ "pilot", "One less mosquito!" ], [ "pilot", "Got it! Straight in the pocket." ], [ "tower", "Beautiful! The canteen is clapping." ] ],
	fled: [ [ "tower", "It ran away. Coward with batteries." ] ],
	missile: [ [ "tower", "Missile behind you! Turn hard, then flares!" ] ],
	safe: [ [ "pilot", "It liked the flares more than me. Fine by me." ], [ "tower", "Diwali came early! Well done!" ] ],
	back: [ [ "pilot", "It is coming back! Turn, turn!" ] ],
	crash: [ [ "engine", "I JUST cleaned that jet!" ], [ "tower", "We do not talk about this one. Again!" ], [ "pilot", "The mountain moved. I swear." ] ],
	home: [ [ "tower", "Come home. Fly through the gates, slow down." ], [ "marshal", "I see you! Waving both hands!" ] ],
	dry: [ [ "pilot", "Fuel is nearly gone. Balbir ji, we will talk." ] ],
	around: [ [ "tower", "Too long! Go round and try again." ] ],
	eject: [ [ "pilot", "I am out! Parachute is fine. Send chai to the river." ] ],
	butter: [ [ "tower", "Did you land? My tea did not even move." ] ],
	okland: [ [ "tower", "Good landing. Welcome home!" ] ],
	grass: [ [ "tower", "The runway is the grey part. The yak is upset." ] ],
	bump: [ [ "engine", "That was a landing? I felt it in my teeth." ] ]
};
