# Bitcoin Sandcastle: what it is and how it works

This describes the whole game in plain words: first what is live today, then what is planned. If the code and this page disagree, one of them has a bug. `tests/spec.test.mjs` checks the numbers that matter most.

- Play: https://bitcoinsandcastle.benchodroff.com/
- Castle files for other tools: [CASTLE-FORMAT.md](CASTLE-FORMAT.md)
- Running and changing the code: [README.md](README.md)

## Contents

1. [The idea](#1-the-idea)
2. [The two beaches](#2-the-two-beaches)
3. [The plots](#3-the-plots)
4. [Building](#4-building)
5. [How sand behaves](#5-how-sand-behaves)
6. [Water and the tide](#6-water-and-the-tide)
7. [Visitors on the Path](#7-visitors-on-the-path)
8. [Names, Polaroids and files](#8-names-polaroids-and-files)
9. [Walking the beach](#9-walking-the-beach)
10. [Scuba](#10-scuba)
11. [Surfing](#11-surfing)
12. [The living beach](#12-the-living-beach)
13. [Saving, and never losing a castle](#13-saving-and-never-losing-a-castle)
14. [Planned](#14-planned)
15. [Open questions](#15-open-questions)
16. [Rules for changing the game](#16-rules-for-changing-the-game)

---

# Live today

## 1. The idea

A beach on your phone, where you build sandcastles out of grains of sand that behave like sand. The sun, the moon and the tide are the real ones. Where you build decides how long a castle lasts.

It runs in the browser with nothing to install, and can be added to the Home Screen. It is best with the phone sideways. An upright phone shows a taller beach to swipe along.

Everybody shares the free plots: what is built on the Path and the Surf is seen by all. Nothing takes or sends money yet.

## 2. The two beaches

| | Mamsha | Playa El Zonte |
|---|---|---|
| Where | Abu Dhabi, UAE | El Salvador (Bitcoin Beach) |
| Shown | By day in the UAE | After dark in the UAE |
| Sand | Pale | Black, volcanic |
| On the horizon | The Guggenheim, in the distance on the left | Rocky headlands with thick green on top, left and right |
| Radio | Oud and hand drum | Marimba, bass and guiro |

**When it changes.** The sign spins when the sun at Mamsha is 6° below the horizon, evening and morning. So the whole evening and dawn at Mamsha are always seen. The change takes 32 seconds: the old beach runs on into full dark, the sign spins, and the new beach runs from its own night up to its present moment. The light never jumps.

**The sign.** Tapping it shows the local times, a live countdown to the next change, the next high or low tide, sunrise and sunset at the beach being shown, and the phase of the moon. It can also show the other beach for a look.

**One set of plots.** Both beaches show the same plots and the same castles. Only the scenery, light and sand colour change.

**Sun and moon** are calculated for each beach, and stand where they really are. The whole length of the beach takes in half the horizon, 180 degrees, with straight out to sea in the middle. So the sun keeps its place in the sky as you look along the beach, and when it is behind the beach you do not see it, only its light.

- **Mamsha** looks almost due north (355°). The sun is behind you for most of the day, and castles throw their shadows towards the sea. In summer it rises over the sea to the right and sets over the sea to the left. From autumn to spring it rises and sets behind you, and only its glow is seen.
- **El Zonte** looks due south (180°). In winter the sun rises over the sea to the left, stands over the water at noon, and sets over the sea to the right, so shadows fall towards you. Around midsummer it passes to the north, behind you.

**Shadows** fall away from where the sun really is, or the moon when it is up at night. Only the length is kept within bounds.

**The stars** are the real ones, about 2,500 of them, for the place, the date and the minute, with their true brightness and colour. The brightest come out first after sunset. From Mamsha you look at the Pole Star, with the Plough and Cassiopeia turning around it; from El Zonte at Canopus, the Southern Cross and, in winter, Orion climbing on the left. Every constellation stands in its true direction and turned the right way up. Because half the horizon has to fit into a strip of sky, the gaps between them are wider than in life, but each keeps its true shape. The planets are not shown.

## 3. The plots

The beach is 1,800 units wide; a phone shows part of it. From the sea to the front:

| Name | In the code | How many | Sand | Lasts | Price (planned) |
|---|---|---|---|---|---|
| **Surf** | `wet` | 15 | Wet | Until the waves take it, once finished | Free |
| **Beach** | `semi` | 15 | Half wet | Until high tide | From 1 sat |
| **Path** | `path` | 14 | Damp | 30 minutes after it is finished | Free |
| **Villa** | `powder` | 23 | Dry powder | For as long as you own it | One free, then the highest bid |

A plot is called by its name and number, such as "Villa #5". Every plot can be built on without paying, and everybody sees every castle, on every phone and in every browser. The first to build on an empty plot has it, and only the browser that built a castle, or the account, can change it. Building on an empty Villa needs a sign-in.

**Tapping a castle** on the beach goes straight up to it, filling the screen, with its name, how long it will stand, and a camera button for a Polaroid. In Play every castle is seen from the same distance, so that grains look the same size; a very big one from further back. Zoom, the countdown and the camera are along the bottom. Tapping an empty plot shows what it is, with Build and, where it will cost something, a button to pay.

**The pay buttons** are on Villas (Bid), Beach plots (Rent) and the "Rent Me" board.

**Villas** belong to somebody. (`server/villas.js`)

- **One free Villa for each player** who is signed in: build on an empty one. Another empty one costs 100 sats or more. Whoever had Villas before bidding opened keeps them all.
- **Anybody can bid** for a Villa that somebody owns. A bid is at least 10% above what was last paid for it, and never under 100 sats. It is paid at once. A Villa gets one bid a day at most.
- **The owner has 24 hours** to match it by paying the difference. Then they keep the Villa, and the bidder gets every sat back. The last 15 minutes are too late, because a payment takes time.
- **If they do not,** the Villa goes to the bidder. The castle leaves the beach, and its builder's phone keeps a copy. An owner who loses a Villa gets nothing back.
- **Sats that come back** wait on the Villa's card, without a limit in time, and are taken with a wallet. This needs BTCPay's payout key, so bids for Villas with an owner open when that key is set. A payment that comes too late, or after something changed, goes back in the same way.
- **Alerts.** When the game opens, a Villa with a bid shows its card first. An owner who signs in by email can also ask for an email. That address is kept for this alone, and only until they stop it.
- **A free Villa that is cleared** is free for others again. One that was paid for stays with its owner.
- Bids that are undecided or go back are not income: nothing of them goes into the pool of hidden sats or the treasury.

**Renting a Beach plot** works once the owner's BTCPay Server is connected (see [server/BTCPAY.md](server/BTCPAY.md)). Until then it says "Not open yet", and nothing is charged.

1. Tap an empty Beach plot, then the key. The sheet shows the price.
2. Pay the Lightning invoice: open your wallet, copy it, or scan the QR code. It is good for 5 minutes, and the plot is held for you meanwhile.
3. Once BTCPay says it is paid, the plot is yours until the sea next takes it. Everybody sees what you build, and only you can change it.

- **The price** is 1 sat while fewer than half of the 15 plots are rented. Then it doubles with each one more, up to 256 sats for the last.
- **Not before high tide:** a plot cannot be rented in the last half hour before the water comes, or while it is there.
- **Renting keeps the plot for you alone.** Without it, anybody may build on an empty Beach plot. A plot where somebody else has a castle cannot be rented.
- **If the game is closed while you pay,** the plot is yours when you open it again.
- **If BTCPay is down,** the lifeguard is off duty, and nothing is charged. (`server/guard.js`, `js/scene/storm.js`)
  - The sky goes dark, it rains, the sea is rough, boats and birds go home, and a red flag and a board stand beside the beach sign. Tapping the board says what is open.
  - It is only a picture. The tide, the castles, walking and surfing stay as they are.
  - Bids for Villas wait, and get the lost time back, because the owner could not have answered.
  - The server looks every 3 minutes while somebody plays, and at once when an invoice fails. Two looks in a row must fail. It looks every minute until BTCPay is back, and the weather clears.
- **Your rent belongs to this phone.** Another phone cannot use it, even with the same account.
- **The server decides** the price, makes the invoice, and asks BTCPay itself whether it is paid. The phone never does. If a payment ever arrives when somebody else already has the plot, it is written down as owed, for the owner to pay back by hand.

**The board.** One board stands on both beaches, and anybody can rent it: **30,000 sats** for 30 days, which is 1,000 a day.

- **You sign in first,** by email or Nostr. That is how you change and renew it later, in any browser.
- **It shows** your picture (1200 × 600; the game cuts any picture to shape), and, when tapped, a name and a link.
- **You can change it** 4 times in each month. The first picture does not count.
- **Renewing** is open to you in the last 7 days, and adds a month to the end. Until then nobody else can rent it.
- **It goes up at once.** Nobody looks at it first. The owner of the beach gets an email with a link, and can take it down. The sheet for renting says that there is no refund then.

**The owner of the beach** is whoever signs in with the email address kept in Cloudflare as `OWNER_MAIL`. (`server/sales.js`, `js/ui/boss.js`)

- **An email for every payment:** a Beach plot, the board, a Villa, a bid, and what became of the bid. Also when the board shows a new picture, name or link. After 10 emails in a day the rest come together, every two hours, so that players still get their codes for signing in.
- **Each email has a link** that opens the game right there: `?see=ad`, `?see=powder:5` or `?see=semi:3` at the end of the address. Such links work for everybody.
- **Take down** is on the card of everything that belongs to somebody else. Only this owner sees it, and the server checks. It takes the castle or the picture away and leaves the place to whoever has it, or takes the place back as well. No sats go back. A Villa with a bid on it goes to the bidder.
- For this owner, tapping somebody else's castle opens its card first.

**Free plots: Path and Surf.** Nobody has to sign in there, so nobody can prove a castle is theirs.

- The green tick is always the same. When there is sand on the plot, it first asks: "Finish this castle? Once it is finished, nobody can change it any more, not even you."
- A finished castle cannot be changed, renamed or replaced by anyone, including its builder. Anyone may look at it.
- Until it is finished, the builder can close the game and carry on later on the same phone.
- Whoever puts down the first sand has the plot. Others can watch the castle grow, a few seconds behind, but not touch it.
- While it is quiet, one person may hold several plots. Once half the plots of a kind are taken, it is one each. A whole network, such as a home, may then have up to 5.

**Playing together.** One server keeps the castles on the free plots for everyone (`server/`). Tapping the beach sign shows how many people are here. You need no account to build: the phone holds a random key that proves an unfinished castle is its own. If the server cannot be reached, building goes on, and what was built goes up when it is back.

## 4. Building

Cards, messages and buttons say what they mean in short, plain words, with a small picture beside them. A picture stands alone only where everybody knows it, such as + and −, or the camera.

**Starting.** Every time the game opens it shows **Start**, **Sign in or register** and **Install**. Start also turns the music on, if it was on before.

**Installing.** The loading screen has an Install button, and so does the card of the beach sign. On Android it opens the browser's own install window, which needs one yes; if the browser is not ready yet, the window comes up on the next tap once it is. No page may install itself on an iPhone, so there it shows the steps: Share, Add to Home Screen, Add. The button is gone when the game runs from the home screen.

**New versions** load by themselves, within about a quarter of an hour, but only while nobody is building, walking, diving, surfing or reading a card.

Tap a plot, then Build. **Build** has the tools. **Play** shows the castle on the beach with nothing to change. There, drag with one finger or twist with two to walk around it: along the shore to either side, and behind it to an endless beach under a cliff, of pale sand at Mamsha and of dark earth with green on top at El Zonte. The sun, the shadows, the stars and the sea all turn with you. Behind a Surf or Beach castle the water is on your side, and comes in past you towards it; from a Villa, the sea is then behind you. Fit goes back to the front.

**The grid.** A plot is 48 by 48 cells and 56 cells high, on 8 layers of beach you can dig into. Each cell holds one grain or nothing. A painted layer is two cells thick, so there are 28 layers, numbered from 1 at the bottom. The chosen layer is also the height sand is dropped from.

**The sand.** Colour: yellow, white, red or black. Grain: fine or coarse. Wetness: dry, quarter, half, three-quarters or soaked.

| Tool | What it does |
|---|---|
| Sand | Paints one layer. Over sand that is already there, it changes it to the sand in hand |
| Bucket | Turns out a Castle, Round or Square bucket |
| Stencil | Wall, Gate, Stairs, Block, Cone, the letters A to Z and the digits 0 to 9. Turns in eighths, lies flat or stands |
| Drip | Pours wet sand on one spot for as long as you hold, and grows a spire |
| Shovel | Digs from the top down, to just below the water |
| Knife | Scoops from the side, for doors, windows and tunnels |
| Pat | Flattens and packs. Breaks a thin roof |
| Water | Pours for as long as you hold. Runs downhill, makes puddles, sinks in |
| Shape | Ball, dome, ring or cylinder, up to 41 grains wide, solid or hollow. Rings and cylinders stand up or lie flat |
| Tube | Follows your finger through the air, for arches, tails and tentacles, or lies along the layer |
| Paint | Changes the colour of what you touch. Adds no sand, and nothing comes loose |
| Copy | Drag a box around a piece to pick it up. Then copy or move it, and turn it |
| Look | Tells you about one grain: colour, wetness, grain, packing, layer, load, and whether it is cracking |

Bucket, Stencil, Sand and the others that have a size come in S, M and L. Holding a bucket, stencil, shape or piece in place shows where it will land; it is set down when you let go.

**Close up, everything gets finer.** Zoom in, and every brush covers fewer grains, down to a single grain. Layers are then one grain high, with half steps in between. A label says how wide the brush is.

**Helpers** beside the tools:

- **Hollow** takes out the inside of everything thick. A shell two grains thick stays, with walls across it, so that big things weigh less.
- **Hold still** stops falling and flowing while you build. When you let go, or go to Play or leave, the rules are back, and what cannot stand comes down. Undo brings it back.
- **Mirror** repeats what you do on the other side, or on all four.
- **Strength** colours the sand by how near it is to breaking: green, yellow, red.

**Moving around.** Buttons or a two-finger twist turn the castle in quarters, and the sides are marked Front, Right, Back and Left. Two fingers or − and + zoom. Fit shows the whole castle. Undo goes back up to 15 steps.

**How it looks.** From a distance the sand is one smooth, sunlit surface with shadows. Zoom in and the single grains appear, always small.

## 5. How sand behaves

The sand moves in steps of a tenth of a second. The full rules are in `js/build/sand.js` and `js/build/loads.js`; this is what they add up to.

- **Grip.** Half wet sand (0.5) holds best. Dry sand has no grip and runs into a low heap. Quarter wet stands, but cracks under a heavy load. Soaked sand runs. Coarse grains grip less but carry more.
- **Packing.** Sand is loose, firm (from a bucket or stencil), hard (patted) or dripped. Harder sand grips and carries more. Dripped spires are delicate: when one breaks, everything above it topples.
- **Load.** Every grain's weight goes down, and sideways through an overhang to whatever holds it up. So a wide slab puts all its weight on a narrow neck. Each grain can carry only so much. With too much, it cracks, then gives way at an open side and weakens its neighbours. Cracks can be seen before a wall goes.
- **Overhangs.** How far sand can stick out depends on its grip and how thick it is there: twice as thick reaches about 1.4 times as far, and never more than 8 cells. An arch held at both ends reaches about two and a half times as far. Slender shapes from a stencil, such as the bar of a letter or the top of a gate, always hold when they are half wet.
- **Breaking.** An overhang that is too long cracks at its root, and about half a second later it goes. Half wet sand snaps into chunks that tumble outwards. The drier it is, the smaller the pieces, down to sand that simply crumbles into a heap.
- **At rest, it stays.** Once sand has stopped moving it stays exactly as it is, however close to its limit. Opening a castle, in Build or Play, never brings any of it down. Sand is only let go where something changes for it: it loses its support, has to carry clearly more, is soaked, or has the sea at its foot. So a finished Villa castle never wears away.
- **Needles** one or two grains wide do not stand, unless they were dripped.
- **Wetness spreads.** Water above half wet trickles down and out, so soaked sand laid on dry sand evens out, and may wash some of the dry sand away. Sand close to the water table draws water up.
- **Digging** reaches water sooner near the sea: the water table is higher on the Surf than on the Villas.

## 6. Water and the tide

**The tide is real.** It is calculated from harmonic constants fitted to published tables for Abu Dhabi and La Libertad, and scaled so that each beach uses its own full range. For an hour either side of a change of beach, the two tides ease into each other. It is for play only, never for navigation or swimming.

**One waterline.** The water's edge crosses a castle at the same place on the beach, in Build and in Play.

**What water does.** Water at the foot of a castle takes away its hold. The side facing the sea goes first: it cracks, a piece breaks loose, and it runs down into a wet slope. Towers sink into a mound, and waves carry the mound away. With the tide halfway across the plot, a medium bucket loses about half its height in under a minute.

**On the Surf the sea waits while you build.** No wave touches the castle until you finish it. If you go away without finishing, they come 30 minutes after your last change. A finished castle can be watched for at least 5 minutes, also at high tide. Beach plots are different: they are yours until high tide, and the waves come when they come. (`js/build/flood.js`)

**On the beach map** the waves work too. Every Surf and Beach castle they reach wears down there just as it does in Play, seen or unseen, and opens as worn as it looked. Nothing waits for you: when the phone has slept, or something else was open, every wave a castle missed is made up for within seconds, each at the height the sea had at the time. What was built is never written over by this: the worn castle is kept beside it on the phone, so two players may see slightly different ruins. When the tide has gone right over a plot, the castle is gone.

The Path and the Villas are never reached by the tide.

**One wave at a time.** Each wave runs up the whole beach and slides back, and touches the castle where it reaches it.

## 7. Visitors on the Path

- Half an hour after a Path castle is finished, someone comes along. If it was never finished, the half hour runs from the last change.
- **By day** it is a kid with a bucket. **By night**, a cat or a dog. Day and night are those of the beach being shown.
- They walk in from the nearer end of the beach, trample the castle in a little under three seconds, and walk on.
- The heap stays for a minute after they arrive. Then the plot is clear and free.
- It all follows from the time alone, so nothing needs to be running for it to happen, and every phone will see the same visit.

## 8. Names, Polaroids and files

Tap the castle's name at the top, or **More** in Build.

- **Name.** Letters and digits of any language, with spaces, up to 20 characters. The whole name shows on the button: long ones in smaller letters. Anything else is left out. It is shown when someone taps the plot. A finished castle's name cannot be changed.
- **Polaroid** (the camera button). A picture of the castle as it stands, at this moment's light and tide, in a white frame with its name, the beach and the date. A PNG, 1160 × 1400, to download, or to share where the phone allows it. Polaroids are made on the phone and not sent anywhere.
- **Export** writes the castle to a file. **Import** puts a castle from a file on the open plot, in place of what is there. It asks first if you have built something, and Undo brings that back.
- **Other tools** may make castle files. The format is published in [CASTLE-FORMAT.md](CASTLE-FORMAT.md), with a schema, an example and a checker. A file that breaks any rule is refused with the reason, and nothing changes. An accepted castle still has to stand up: the sand obeys the same physics.

## 9. Walking the beach

Tap the bucket and metal detector on the beach. You see the sand from above, with yourself in the middle.

- **Moving.** Hold a finger where you want to go, or tap a spot. Tap something to walk over and pick it up. Tap several things and they are picked up one after the other, in that order, with a number on each. A tap on the sand calls it off. With the metal detector in hand, it is the head of the detector that goes to the spot you tap, or follows your finger. Arrow keys work too. By night you carry a torch. Your footprints stay until a wave washes over them.
- **On the sand** lie 84 things at a time, most of the shells near the water's edge.
- **Under the sand** lie 34 more. Take the metal detector: it beeps faster and higher, and its rings grow, the closer it is. Press Dig when it is right on top.
- **Critters** are seen, not taken. They run off when you come close.
- **Rubbish** counts as cleaned up.
- **Every hour** the beach is laid out afresh, the same for everybody at that beach. What you have already picked up does not come back until then.
- **Some things are far rarer.** Of 118 things on a beach in an hour, 80% are common, 17% uncommon, 2.5% rare and 0.3% very rare. That is about three rare ones an hour on each beach, and a very rare one every three hours or so.
- **Finds** shows everything you have found, the rarest first in each group, and when new things wash up.
- **Keeping them.** At the foot of Finds you can sign in, with an email address and the six-digit code sent to it, or with a Nostr key in a browser that has one (NIP-07). Your finds are then kept on the server and are there on any phone you sign in with. Until then they are only on the phone. What you found before is brought along. The server checks that each new find really lay there that hour, and counts it once. You can sign out, or delete the account and everything in it.

| Group | What there is |
|---|---|
| Shells | Common: scallop, cockle, auger. Uncommon: cowrie. Very rare: pearl |
| From the sea | Common: driftwood, smooth stone. Uncommon: sand dollar, gull feather, green sea glass. Rare: starfish, blue sea glass, shark tooth. Very rare: red sea glass, a message in a bottle |
| Critters | Common: hermit crab. Uncommon: ghost crab. Very rare, and only at El Zonte: a baby sea turtle on its way to the sea |
| Rubbish | Common: soda can, plastic bottle, bottle cap, can ring. Uncommon: plastic bag |
| Buried | Common: old coin. Uncommon: silver coin, rusty key. Rare: lost ring. Very rare: gold coin |

**Hidden sats.** Real bitcoin to find with the metal detector. They are built, and lie on the beach only once the owner has added the keys for it (`server/HIDDEN-SATS.md`).

- **2% of all sats the game receives** goes into a pool for this, and the owner can add some. The pool never gives more than it has. With an empty pool there is nothing to find.
- **Spread out.** Once an hour the server may bury some, at random places on both beaches, in random amounts. On average about a fourteenth of the pool goes out each day, in roughly six finds a day when there is enough, and fewer, smaller ones when there is not. (`js/comb/pool.js`)
- **Only the server knows** where they are. A phone that is signed in tells it where its detector is, and hears how loud it should be, never a place. A detector that moves faster than a person walks hears nothing for 20 seconds. (`server/hoard.js`)
- **Sign in first.** Without an account the detector finds everything else, but not these.
- **A person must be there.** After digging, Cloudflare Turnstile checks that you are one, and the server asks Cloudflare whether that is true.
- **Paid by Lightning.** You get a link and a QR code that let any wallet with LNURL-withdraw take exactly those sats, once. A find waits for 24 hours under Finds, and then goes back into the pool.
- **Limits:** 3 finds a day for one player, and 6 for one network. Walking is always free, and paying for anything never improves the chances.


**Selling finds.** In Finds, players who are signed in can sell what they picked up. It opens with the same keys as hidden sats.

| Find | Points |
|---|---|
| Common | 1 |
| Common rubbish | 3 |
| Uncommon, also a plastic bag | 5 |
| Rare | 40 |
| Very rare | 300 |

- **10% of all sats the game receives** goes into a treasury, apart from the 2% that is hidden. The owner can add some.
- **Shared out by points.** Each week gives out a quarter of the treasury. On Monday at 00:00 UTC it is divided by the points of everybody who sold something. One player gets 20% of them at most. So it never runs dry, and nobody knows the exact price before. If there was nothing to give, the points count for the next week.
- **What can be sold:** finds from the beach that the server has checked, picked up while signed in: 40 finds an hour and 150 a day at most. Critters are only seen, not taken, so they cannot be sold. Sold finds leave the bag. "Keep one of each" leaves the collection whole.
- **Payout:** from **100 sats**, once a week for each player, after the captcha, by Lightning. Smaller amounts stay in the purse. One network gets 3 payouts a week. What nobody takes within a day goes back into the purse. (`server/market.js`, `js/comb/worth.js`)

## 10. Scuba

**Put away for now** (25 December 2026). The dive flag is not on the beach, so nobody can start a dive. Everything below still works in the code, and comes back by taking `dive` off the list `AWAY` in `js/scene/props.js`. Finds, photos and totals from earlier dives are kept.

Lost fishing gear traps animals for years. Divers find it, cut it loose without hurting what is caught, and float it to the surface before their air runs out.

Tap the dive flag, and you are in the water. Diving is free, and always will be. At night it is closed. The dive ends when you surface, or when the air runs out: then you rise safely, but gear that has not gone up yet stays behind.

**Air** lasts **4 minutes** at rest or swimming gently, and goes twice as fast at full speed. The farther away you hold your finger, the faster you swim. A sting, or the squid, makes you lose 10%. There is a warning at 25% and at 10%.

**One dive**

1. Look for gear. There are 16 pieces on every dive, and every dive is new. Bubbles give them away.
2. Swim up to one and tap the knife. The gear fills the view.
3. Trace each marked line slowly, from the knife to the dot. The gear moves with the sea, and the animal pulls.
4. The animal swims free. Tap the balloon to send the gear up.
5. Pick up what lay underneath, if anything.

**Slips.** Too fast, or off the line, and the knife slips: the animal is hurt. No blood is ever shown, and nothing dies. After 3 slips on one piece you are tangled for 5 seconds.

| Gear | Beach | Cuts | Weight |
|---|---|---|---|
| Gargoor trap | Mamsha | 4 | 15 kg |
| Drifting net | El Zonte | 6 | 20 kg |
| Fishing line | Both | 2 | 1 kg |
| Rope | Both | 3 | 5 kg |

| | Mamsha | El Zonte |
|---|---|---|
| The sea | Sand, a low patch reef and an old pearling dhow, in greenish-blue water, down to 16 m | Dark rock and sand, in murky water, down to 41 m. The surge pushes you to and fro |
| Trapped | Hamour, yellowbar angelfish | Snapper, guineafowl puffer, spiny lobster |
| Hazards | Stingray, stonefish | Stingray, scorpionfish |
| Rare | Hawksbill turtle, dugong, lionfish | Olive ridley turtle, sometimes caught in a net |
| Also there | Sergeant major, parrotfish, clownfish, cuttlefish, octopus, seahorse, sea snake | Sergeant major, parrotfish, king angelfish, Moorish idol, green moray, octopus, seahorse, spotted eagle ray |

**Wildlife.** Every animal really lives at its beach. A rare one is there on 30% of dives, and only ever one. No animal is a target. Lionfish belong in the Gulf: photograph them, never spear them.

**Score.** 10 points for each kilogram raised, 50 for an animal freed unhurt, 50 off for an animal hurt, and 25 for each species you photograph for the first time.

**Photo logbook.** Hold a finger on an animal for a second to photograph it. Keep still, or you swim on. There is a page for each beach, with 14 species, and shapes for those still missing. It is kept in your account if you have one, and otherwise on the phone. Animals seen in the first version of diving are in it too.

**Finds.** There is a 10% chance that something lies under a piece of gear: sea glass, pennies and silver coins, a gold coin, scallop, cockle and cowrie shells, emerald, amethyst, or very rarely a gold bar.

The first version of diving had other things to find, which nobody loses: oyster, lost diving mask, fishing weight, old fishing net, clay jar, ship's lantern, pearl diver's nose clip, jade bead, brass compass, whale shark, scalloped hammerhead, giant manta ray. A turtle set free and the giant squid, driven off, still count.

**The reef belongs to everybody.** Each beach counts all the gear that everybody has ever raised there, and says so at the end of a dive. At 250, 1,000, 4,000 and 15,000 kg the reef gets better: more fish and clearer water, in 5 levels. They never go down.

**The giant squid** is in the deepest part of either sea, on 3% of dives. Come close, and it **watches** you. Stay, and it **hunts**. You swim faster than it does. If it catches you, it **holds on**: five cuts set you free. After 9 seconds it lets go by itself. The knife drives it off in a cloud of ink, and it stays away for 80 seconds. It is never killed.

**Other divers.** Whoever is diving off the same beach at the same moment swims faintly in the background, each in a colour of their own, and their balloons go up too. Up to 10 see each other; more than that are split into groups. Nobody can help or hinder: everybody has their own gear to clear. Nobody is told who the others are.

**Nobody can cheat the reef.** The server makes up each dive, so it knows what was there and when it began. It checks every result, turns away what cannot be true, and works out the kilograms itself. Without a connection you can still dive, but that gear does not count for the reef.

## 11. Surfing

Tap the surfboards. A short screen shows how to ride, and nothing starts until you press **Start surfing**. Surfing is free, and always will be. You have **1 minute of surfing** and **3 wipeouts** to get the highest score you can.

- **One finger.** Hold to drop down the wave, which gives speed. Let go to climb. Hit the top fast enough and you fly. Hold in the air to spin, and let go to level out. The space bar and the down arrow work too. A finger on the screen shows beginners when to press.
- **The curl** breaks along the wave behind you. Stay ahead of it. If you stay at the bottom, or stall at the top, it catches you. Close in front of it is the **tube**. Time in the tube counts only if you come out of it standing.
- **A wave** lasts 24 seconds. Then it dies down and the next one rises. They come in sets of 6, each a little bigger and a little faster than the last, and then the set starts again.
- **Surfing together.** Up to 10 surfers share each beach. Everybody has the same wave at the same moment, by the server's clock, and sees the others ride it. Each has a board and shirt in another colour. The colours are at the top, each with its points so far, best first; an arrow at the edge shows who is out of sight. Tap 🤙 to greet. Nobody can push or block anybody.
- **When a beach is full**, or there is no connection, you surf the same waves alone.
- **Points:** 10 a second for staying up, 40 a second more in the tube, 25 for a good jump, 150 for a spin, and more for two or three in one jump.
- **Bonus:** tap a cloud to make it go poof, or a boat to turn it around, for 20 points each. Such a tap does not steer. A cloud comes back after 20 seconds.
- **Falling** costs time, not points. You are back on the wave two seconds later, and the score goes on from where it was. Your **high score** and your **longest ride** are both kept on the phone, and shown before and after you surf. Beating either is announced.
- **High scores.** One board for everybody shows the 10 best scores, and where you stand. Only points count there, not the length of a ride. Choose any name of up to 16 letters and digits; without a name you are not on it, and clearing the name takes you off. No account is needed. Sign in by email or with Nostr, and your name gets a green tick and nobody else can use it. The server counts the points itself: the phone sends when the finger was down, and the server rides the same minute again (`js/surf/tape.js`). A ride without a connection is kept on the phone, but is not on the board. At most 60 bonus taps count in a minute.
- **Two different seas.** The waves off Mamsha are small and gentle. Those of El Zonte are bigger and faster.
- **After dark** there is no surfing.

## 12. The living beach

- **At sea and in the air:** gulls, clouds, sailboats, windsurfers, surfers and jet skis, and now and then an advertising plane. Dhows only at Mamsha, and small fishing boats only at El Zonte.
- **Wild animals** are special. There is never more than one kind at a time, and 4 to 9 minutes of empty sea between them. They come by day, where you are looking, and only those that live there:
  - **Mamsha:** humpback dolphins, flamingos, hawksbill turtles, dugongs and, seldom, a shark.
  - **El Zonte:** bottlenose dolphins, brown pelicans, olive ridley turtles, humpback whales from November to March, seldom a shark and, very rarely, a giant squid.
- **At night** there is no sailing, surfing, gulls or clouds. At El Zonte the waves glow with plankton.
- **On the sand:** crabs, a kid with a kite by day, and footprints along the Path.
- **Tap them.** A surfer takes you surfing. A gull dives, and comes up with a fish. A cloud goes poof. A sailboat, a windsurfer, a dhow or a fishing boat turns around. A crab runs off and digs itself in. A palm drops a coconut.
- **The radio** plays original music, made live by the browser with no recordings: one tune for each beach, and a surf band for surfing. It starts with the first touch. Tapping it turns it off, and the game remembers. On an iPhone set to silent it stays quiet, until the radio itself is tapped. If the phone has cut the sound off, for a call or a locked screen, the next touch brings it back.
- **The bucket and metal detector** start a walk. **The surfboards** start a surf. **The "Rent Me" board** opens a card about what is coming.
- **Shadows.** Castles, signs, palms, the radio and the gear all have their shadow from the same sun or moon, lying on the sand. Where a castle's shadow meets something upright, such as the surfboards, it climbs up it. (`js/scene/shade.js`)
- Signs and gear stand in the gaps, so that nothing covers a plot. The bucket and metal detector are by the palms at the left end, the surfboards by those at the right end.

## 12b. Signing in

You can play everything without an account. Only renting the board needs one.

**Inside another app.** Primal on an iPhone opens links on top of itself, and cannot show its approval over them. So if nothing happens after "Open signer app", the sheet says so, and offers the address of the game, and email for somebody new.

**Rules and privacy** are on a page of their own, `rules.html`. The start screen, the card of the beach sign and the sheet for paying link to it. The start screen also links to the source on GitHub, where anybody can report an issue. It says what is stored, so change it whenever that changes.

- **One account for the whole game.** Castles, finds, scores and the board all use the same sign-in sheet (`js/ui/signin.js`), and you sign in once. The browser remembers it for 180 days after your last visit.
- **By email:** you get a code of six digits that works once, for ten minutes. No password, and no address is stored. This works once the owner has set up Resend (`server/SETUP.md`).
- **With Nostr:** your signer signs a challenge. If the browser has a signer (NIP-07), it is used. If not, the game shows a link, a QR code, and a field for a bunker link, for a signer app on this phone or another one (Nostr Connect, NIP-46). Your key never leaves the app.
- **What you made before signing in** in this browser goes to the account.

## 13. Saving, and never losing a castle

Every castle is kept on the server, and your own in the browser that built them too. They stand until the tide, a visitor or their builder takes them. If you sign in, your castles belong to your account, and you can go on building in any browser where you sign in. If you do not, only this browser can change them, and once its data is cleared nobody can. Export keeps a copy.

**Nobody may lose a castle to a new version of the game.** So:

- Every new version opens the castles and castle files of every version before it. Samples of each are kept in `tests/saves` and `tests/castles`, and publishing stops if one no longer opens whole.
- When an old castle is upgraded, its original is kept beside it.
- A castle that this version cannot read is left alone, never overwritten.
- If somebody else had the plot first, or the castle was taken down, yours is kept on the phone. **My kept castle**, under More, puts it on another plot.
- The server also keeps the last 1,000 castles that are over.
- Once a day everything is copied to a second database, and kept for 30 days. The whole beach can also be taken back to any moment of the last 30 days (`server/README.md`, "If something is lost").

A castle is only lost in the ways the game means it to be: the tide, a visitor on the Path, Clear or Import by its builder, and later, losing a Villa to a higher bid.

---

# Planned

## 14. Planned

None of this is built yet. Details may change.

**Signing in and paying.** With a Bitcoin Lightning wallet; players without one are shown one to try. Paying is built, signing in with a wallet is not.

**Villas:** alerts over Nostr, for owners who sign in that way.

**Surfing and diving stay free.** Hidden sats may one day also lie under lost fishing gear. They come from the same 2% pool as those on the beach, never on top of it, and the server decides where and how much.

## 15. Open questions

- How are castle names checked, now that strangers can see them? Today they are letters and digits only, and the owner of the beach can take a castle down or remove its name (`server/README.md`).
- May anyone export a castle that somebody else built? Today they cannot; they can take a Polaroid.
- Prize rules differ from country to country. Where may hidden sats be given away, and from what age? To be checked before the keys for hidden sats are added.

## 16. Rules for changing the game

**Testing.** Add `?test` to the address to see the testing buttons: moving the clock, "Test high tide", "Test visitor", calling animals, and burying pretend sats. Players never see them. The pretend sats show the real captcha, with Cloudflare's key for testing. A test never costs a castle: "Stop" brings it back.

- Change this page together with the game. Move things from Planned to Live when they are published.
- Never break a saved castle or a castle file (section 13 and CASTLE-FORMAT.md).
- Never renumber plots: a castle is saved under its plot's name and number.
- Keep the wording in the game short and plain.
- Keep every module under 32 KB, with no build step.
