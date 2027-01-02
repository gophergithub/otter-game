# Otter Adventure

A small browser game about a sea otter. Plain HTML, CSS and JavaScript with no build step.
Made to play on an iPad (landscape) and in desktop Chrome for testing.

## Play

Open the GitHub Pages URL, or serve this folder locally:

    python3 -m http.server 8000

On iPad: open the URL in Safari, then Share > Add to Home Screen.
Progress will be saved on-device with localStorage .

## Controls

| Action | Xbox controller | Keyboard | Mouse |
|---|---|---|---|
| Swim | Left stick or d-pad | WASD or arrow keys | Hold left button (swims toward the cursor) |
| Boost | RT, LT, B or bumpers | Space or Shift | |
| Crack a shell / confirm | A | E or Enter | Right click (left click also taps during the crack game) |
| Throw a snack at a shark or angler (or nap when at a raft) | X | Q or R | |
| Music on / off | | M | |
| Pause | Start | Esc or P | |
| Controls page | Y | H or F1 | |
| Fullscreen | Back | F | |
| Camera look-ahead | Right stick | | |

Touch controls (floating stick and two buttons) appear after the first touch on a tablet.

## How to play

Swim down and bump into clams, urchins and crabs to put them in your pouch (3 slots). Crabs scuttle away.
Swim to the surface with food, press the action button to roll onto your back, then press it again when the
shrinking ring meets the target ring. A full belly makes you faster and sparkly, and cracking shells earns shiny shells.
Your breath bubbles run down while underwater. Run out and you float back up, no harm done.

## Biomes and upgrades
The sea is seven zones going right, each deeper than the last: Sunny Shallows, Kelp Forest, Coral Reef, Shipwreck Bay, Deep Blue, Sunken Ruins and Frosty Bay. Each one also has a **trench** that plunges far below its seabed, with treasure at the bottom. How deep you can dive depends on your **Deep Breath** level (1 to 5), so new places open as you upgrade.

Swim to any raft and press the action button to spend shells on Deep Breath, Fast Paws, Big Pouch, Lucky Paws (easier shell cracking) and **Crab Net** (easier to catch shy crabs and lobsters). Upgrades save on the device.

On-screen button hints follow whatever you last used (Xbox pad, keyboard or mouse). The bottom-left strip shows the basics and the controls page has the rest.

## Food values
Clams are cheap snacks. Urchins, crabs, pearl oysters and lobsters take more hits to crack but pay more shells and fill your belly more. **Crabs and lobsters are shy**: they scuttle away when they notice you. Swim slowly to sneak up on them, and buy the Crab Net to make them easier to catch.

## Air bubbles
Big glowing bubbles float in the water. Swim into one when your breath is low to breathe in (they come back after a while). There are columns of them in every trench and one in the middle of each cave.

## Rafts: shop, travel and the upgrade tree (v0.9)
Every raft has tabs you switch with left / right: **Swim** (Deep Breath, Fast Paws, Big Lungs, Thick Fur), **Food** (Big Pouch, Lucky Paws, Crab Net, Sharp Nose, Mighty Toss), **Travel**, and at the Home Raft also **Home**. Some upgrades need another first (for example Crab Net needs Lucky Paws 2).
- **Travel:** every raft you have swum to can be jumped to from any other raft, free.
- **Sharp Nose:** little arrows at the screen edge point at food just out of sight.
- **Clams** now grow in beds with long empty stretches between, and everything respawns more slowly.
- **Treasure resets:** opened chests refill an hour later and sparkle sand and ring rallies after half an hour (real clock, even if you close the game).

## The Home Raft
The raft on the far left is home. Baby otters only move in there (+5 shells each), so you gather them from across the sea and bring them back; the other rafts are shops and rest stops.

- **Nap** (Q / X at any raft): roll onto your back and rest. Refills your breath and part of your belly. The **Cozy Bed** upgrade makes naps quicker and more filling.
- **Home menu** (action button at the Home Raft, then left/right for the Home page): **Feed the pups** uses your cheapest snack and makes every pup at home happy. Happy pups dig up shells, which pile up on the raft and are collected when you arrive. Pups get hungry again after a few minutes.
- **Pup Toys** makes happy pups dig faster. **Big Raft** adds deck, a hut, then lanterns and bunting, and a bigger shell pile.

## Friends, currents and other fun (v0.8)
- **Otter pals:** 14 friendly otters in scarves swim and float around the sea (two per biome). Swim up and press the action button to say hi. The first hello makes a friend and gives a gift of shells. Friends wear a little heart, and you can say hi again every minute or so for a few shells. Meeting 4, 8 and all 14 pals gives bonus shells.
- **Swift streams:** look for arrows in the water. Swim with them for a free boost (or against them for a workout). **Bubble geysers** in the trenches carry you up.
- **Ring rally:** glowing rings hang in the water in some spots. Swim through the first one, then the rest in order before the timer runs out for a shell prize.
- **Sparkle sand:** sandy patches that twinkle. Press the action button on one to dig for shells (sometimes a big pearl).
- **Two new places:** **Sunken Ruins** (columns, arches, otter statues with treasure, octopuses) and **Frosty Bay** (icebergs, seals, penguins, narwhals, ice grotto). Dolphins leap at the surface all along the coast.

## The Otter Lodge (v0.10)
A home on the seabed just right of the Home Raft (inside an air bubble, so your breath refills). It starts as a **pocket of kelp** and grows as you bring back **building materials**, one kind per zone: driftwood, kelp rope, coral, ship planks, glow pearls, temple stone and ice crystals. Glowing pickups sit on the seabed (and in caves and trench bottoms, which give more). They come back after about 20 minutes. Press A at the lodge (or open the **Lodge** tab at the Home Raft) to build:
- **Home Den** 1 to 4: kelp pocket, wooden walls, roof, Grand Lodge.
- **Pup Beds**: the pups sleep there, and the pups dig up shells faster.
- **Pantry**: store snacks (3 / 6 / 9). A stocks or takes them.
- **Map Table**: shows treasure and lost pups on the minimap, later pals and ring rallies.
- **Warm Lantern**: a nap in the lodge (X) makes you faster and less hungry for 4 minutes.

## Rare materials, dangers and sky (v0.11)
- **Rarity:** Driftwood and kelp rope are picked up by touch. From the Coral Reef down, materials are **rare veins** you chisel out: press A next to a sparkling vein, then press A again whenever the swinging marker is in the green (no misses = a bonus piece). Deeper veins need more hits, a narrower green zone and more air. They come back after about 40 minutes, and the best ones sit next to volcanoes. Lodge pieces and every otter upgrade past the first levels now cost materials as well as shells.
- **Hurt meter:** volcanoes erupt on a timer (look for the red "!" warning), jelly blooms sting in the deep, and sharks, eels and puffers bite. Getting hurt never ends the game: you swim slower and get hungrier until you nap at the raft or the lodge.
- **Deep water:** pressure makes your breath run down faster the deeper the zone, and Frosty Bay is cold (Thick Fur helps).
- **Weather:** every zone has its own weather that changes every few minutes: rain (the pups dig faster), storms (surface current and lightning), fog, snow and blizzards.
- **Leap:** boost straight up through the surface to jump out like a dolphin and see the sun and clouds.
- **Shore islets:** one in each zone. Swim onto it and walk around to find shells and washed-up materials (they come back after 30 minutes). You can crack shells there too.

## Sound and music
Each biome has its own soft, happy tune (different key, speed and instrument) and they crossfade as you swim. The music gets more muffled the deeper you dive. There are faint swimming sounds, baby otter squeaks, and whale song far away in the deep. Press M to turn the music off.

## Baby otters, sharks and anglerfish
Seven baby otters are hiding around the sea (look for the ? bubbles): one at the far end of each cave and two at the bottom of trenches. Swim into one and it follows you; bring it back to any raft for 5 shells. Progress saves.

Sharks patrol the Kelp Forest, Coral Reef and Shipwreck Bay, and anglerfish lurk in the Deep Blue. If one spots you it chases. **Hide in tall kelp or a cave**, or **throw a snack** (Q / X): it costs you your cheapest snack, but the predator swims away for a while. Aim-assist helps you hit. If one catches you, you drop up to 2 snacks. Nobody gets hurt.

## Caves and treasure
Five caves, each with a different way to get through: the Tide Tunnel has one slow puffer fish, the Kelp and Crystal caves have moray eels on a fixed rhythm (eyes peek out, shake and glow yellow as a warning, then a quick lunge), the Ship Hold has three puffers bobbing up and down on different beats, and the Glow Cavern has three fast eels. Learn the pattern and swim past. A bump only costs you a snack. The tunnels roll up and down, and each holds a baby otter and pearl oysters.

Treasure chests sit at the bottom of every trench and in the shipwrecks. They save as opened.

## Layout

- `js/input.js` gamepad, keyboard, mouse and touch input
- `js/audio.js` synthesized sound effects (no audio files)
- `js/art.js` the layered ocean: sky, gradients, light rays, caustics, kelp, seabed
- `js/fauna.js` sea creatures, chests, air bubbles and sea-floor props
- `js/sprites.js` the otter, food, stone and button glyphs, drawn as vector shapes
- `js/hud.js` meters, pouch, prompts, timing ring, title and pause screens
- `js/main.js` game loop, movement, food and breath, cracking, saving
- The view is 16:9, rendered up to 1920x1080 and scaled to the window. Saves go to localStorage.

## Releases

Bump the version string in `index.html` (script and css `?v=` values, and the `#ver` label)
and in `js/main.js` so the iPad Home Screen app picks up new files.

## Lodge interiors, eggs and the Aquarium (v0.12)
- **Go inside.** Swim up to the Otter Lodge door (or the Aquarium dome next to it) and press A. Each is its own room you can swim around, Zelda-style. The lodge has a workbench (build menu), pantry, hearth (rest), map table, and a nursery where you can hand-feed your pups.
- **Food matters.** Stocked Pantry snacks now feed hungry pups by themselves, and happy pups occasionally bring back building materials. Snacks you carry can be fed to pups or to Aquarium creatures.
- **Eggs.** 22 hidden nests hold 11 creature species, and only some nests have an egg at any time. Nests refresh in 40 minute windows, and deeper creatures are rarer. Carry up to 3 eggs.
- **Aquarium.** Build it at the lodge, set eggs in the incubator nests, and raise the hatchlings. Fed adults produce rare materials. Release a creature if you want room for another.
- **Upgrades that help outside.** Den 3 and 4 add pouch slots. The Workshop widens the chisel zone and makes kelp salves that heal you automatically. Beds speed digging, and the Map Table shows egg nests you have found.

## Moves, air tricks and Style (v0.13)
- **New buttons (pad / keyboard):** LT / C = Sonar ping (shows food, ore veins, chests, dig spots, and nearby eggs). LB / Z = Dash (brief speed burst, safe from hits). RB / X = Bubble shield (soaks up one hit, costs a little breath).
- **Pump launch:** hold boost near the surface and mash A to charge, then swim up through the surface for a much higher leap (up to about 2x the old height).
- **Air tricks:** in the air A = Barrel Roll, X = Double Spin, LB = Backflip, RB = Frontflip, LT = Superman. Mix different tricks for a combo multiplier, fly through the gold rings, and land to bank Style points.
- **Style decor:** spend Style on the new Style page (raft menu and lodge bench). Each piece shows up in the lodge and gives a perk: more Style, faster dash, faster sonar, shell rewards for big combos, a bubble launchpad beside the raft, and party lights that double pup material finds.
- The sky now extends high above the waves.

## The Abyss and Mastery (v0.14)
- **Deep Breath 6, 7 and 8** cost 420, 1000 and 1800 shells plus materials. They open three Abyss shafts under the deepest trenches (Abyss I in Deep Blue, II in the Ruins, III in Frosty Bay). The world is now much taller.
- **The Abyss** is dark: only your lantern lights the way (Lantern upgrades and the nap buff widen it). Pressure drains your breath faster the deeper you go, anglerfish lunge at you, steam vents blast up from the floor, and there are big treasure chests at the bottom.
- **Void Crystal** is a new material that only grows in the Abyss. Chisel it, then spend it on Deep Breath 7 and 8 and on the best Mastery upgrades.
- **Mastery page** (raft menu): Sprint Tail (dash), Echo Tuning (sonar), Pump Muscles (super launch), Rock Paws (chisel), Pressure Fur (less abyss pressure) and Treasure Sense (richer chests). Each needs an older upgrade first.
- **Three new abyss creatures** for the Aquarium: Anglerfish, Vampire Squid and Ghost Dragonfish. They are very rare and make Void Crystal.

## v0.15 - Explorable structures
Seven generated mazes now sit in the seabed, one per biome and bigger and trickier the deeper you go: Tidepool Grotto, Kelp Hollow,
Coral Labyrinth, The Galleon (a shipwreck with a mast), Crystal Warren, Sunken Temple and Ice Palace. Swim in through the opening at the
top, find the levers (A) that open the golden gates, grab the big air bubbles, stay away from the stinging anemones, and
look for the chests and chisel veins in the dead ends. The big chest is always at the far end. Lever, gate and discovery state is saved (`st`).
Code: `js/struct.js`; the flattened building sites are `SITES` in `js/art.js`.

## v0.16 - Driftwood lodge, crafting, tougher upgrades
- The lodge interior is now driftwood boards, rope lashings, seaweed garlands and shells (bleached whale-rib arches with glowing pearls at the top den level), not bricks.
- New **Craft** tab (lodge menu and Home Raft): **Glowlight Jelly** (a tamed jelly that follows you; lights the Abyss and the dark Warren, Temple and Ice Palace) and **Thermal Charm** (less damage from steam vents, volcanoes and lava).
- Warren, Temple and Ice Palace are dark inside (darker with depth); light radius comes from the jelly, the Warm Lantern and the nap buff.
- Costs climb more steeply: upgrade, Home Raft and lodge-piece prices (shells and materials) roughly doubled at higher levels, common materials are scarcer, food respawns slower, material bag cap is 24.
- Replenishing: plain materials regrow after 35 min, chisel veins after 60 min, chests after 1 hour, food and air bubbles in a few minutes.

## v0.17 - Marina and the family
- **Find her:** a shy girl otter (Marina) lives in the big cave in Shipwreck Bay. Talk to her (A), bring her 3 tasty snacks (urchin or better), then 2 Glow Pearls for a necklace, and have a Home Den built. Then the wedding happens and she moves into the lodge (and swims around it outside).
- **Happiness:** fades slowly in real time (even while you are away, never below 15%). Give her snacks (better snacks, more happiness) or a cuddle. Happy (50%+): pups dig faster; very happy (75%+): she restocks the pantry.
- **Family tab** (lodge menu and Home Raft): **Kelp Garden** (she grows materials; harvest it in the lodge), **Pearl Vanity** (slower happiness loss, gifts count more), **Family Nook** (up to 3 kids who swim around with her and find shells).
- Code: `js/family.js`; save key `fm`. Her name is `F.NAME` in that file.

## v0.17.1
- Refill timers now count minutes of actual play (lodge and raft menus count, being away does not): chests 30 min, plain materials 40 min, veins 75 min.
- **Materials legend:** press L (keyboard) or D-pad up (Xbox pad) to see where each material is found, with a world strip showing every vein or pickup (bright = ready, dim = taken) and where you are.

## v0.18 - Aquarium
- Aquarium now has 6 levels: room for 4 / 7 / 10 / 14 / 18 creatures and 2-6 nests; the tank gets physically wider with each level.
- Bigger aquariums make more resources: each creature's gift is +25% per level above the first, gifts arrive up to 8% faster per level, and from level 3 a **reef bed** grows extra materials (of the kinds your grown-up creatures make).
- **Collect all** and **Feed all** signs on the tank floor handle everything in one press. A status strip shows tank, nests, eggs and ready gifts, and the creature you are next to gets a highlight ring with its name and timer. Creatures slow down when you swim near them.

## v0.19 - Biome zones
Five enterable places, each with a minigame, a prize chest (refills every 20 minutes of play; practice is always free) and a permanent perk for winning Gold:
- **Kelp Mill** (Kelp Forest): Kelp Harvest - cut glowing kelp, dodge urchins. Perk: +1 kelp salve.
- **Reef Stage** (Coral Reef): Reef Rhythm - swim in the direction of the falling pearls. Perk: +25% Style.
- **Captain's Vault** (Shipwreck Bay): Safecracker - stop the needle on the green. Perk: chests give +25% shells.
- **Glyph Chamber** (Sunken Ruins): Glyph Echo - repeat the glyph sequence. Perk: longer sonar.
- **Ice Hut** (Frosty Bay): Snowball Gallery - hit penguins, spare the pup. Perk: belly drains 12% slower.
Press A at a door to go in, X to leave. Code: js/zones.js.

## v0.20 - Land
- Climb onto any shore islet and press A at the little sign to walk inland. Seven islands, one per biome, each with its own look (palms, kelp woods, blossoms, driftwood pines, glowing mushrooms, old stones, frosty pines).
- Shake trees for **Timber**, tap golden resin trees three times for **Amber**, dig **Moss** from mossy rocks, forage berries (fills your belly), pet the critters for the odd shell, and find the chest at the far end. Everything regrows after a while of play.
- New Craft pieces: **Amber Lantern** (wider glow in the dark) and **Mossy Bedding** (pups get happier from snacks).
- The Timber/Amber/Moss counts show with your other materials. Press X to hop back to the beach. Code: js/land.js.

## v0.21 - Charged sonar and Mega Ping
- Sonar: tap (LT / C) for the quick ping. Hold it to charge a bigger, longer-lasting ping; a ring shows the charge.
- Fully charged (about 1.5 s) and recharged = **Mega Ping**: a huge golden wave that scares every shark and anglerfish within a very long way and makes you briefly safe. It recharges after 5 minutes of play. A gold pip next to the other cooldowns shows when it is ready.

## v0.22 - Zone quests and tools
Each zone keeper has three quests (press left/right in the zone lobby to read them): win a medal, hand in materials (press B / Space), then win Gold for a **tool**:
- **Kelp Shears** (Kelp Mill): plain materials give +1 each.
- **Rhythm Fins** (Reef Stage): dash recharges 25% faster.
- **Captain's Spyglass** (Captain's Vault): sonar finds treasure chests twice as far.
- **Rune Lantern** (Glyph Chamber): your glow reaches much farther.
- **Ice Pick** (Ice Hut): chiselled veins give +1 material.

## v0.23 - Expert tech tab
A new **Expert** page at the Home Raft holds the deepest upgrades, each gated behind Mastery levels:
- **Resonance** (needs Echo Tuning 3): Mega Ping recharges 12% faster and reaches 120 farther per level.
- **Gourmet Tongue** (Crab Net 3): snacks fill the belly 15% more per level.
- **Torpedo Tail** (Sprint Tail 3): longer, faster dashes with more protection.
- **Bubble Aegis** (Sprint Tail 2): bubble shield lasts longer and recharges faster.
- **Showboat** (Pump Muscles 3): air tricks earn 15% more Style per level.
- **Salvage Paws** (Rock Paws 3): veins sometimes give an extra crystal.

## v0.24 - Resource bar
Materials now show in two tidy rows (up to six per row) on a soft panel instead of one cramped line.

## v0.25 - Slide Mountain (above the Tide Tunnel)
A new islet with a snowy peak sits on top of the Tide Tunnel cave, near the start. Walk up, press A at the sign and slide down a long ramp in quasi-3D: steer with the stick, press A to hop bumpers and gaps, hold Boost to go faster, grab coins and blue stars, and stay on the ramp! Bends push you outward and some stretches have half the ramp missing. Bronze/Silver/Gold by coins collected; a prize (shells plus Timber, Amber, Moss or Pearl) can be won every 15 minutes of play, practice is always free.

## v0.26 - Deep Forest (above the Hidden Cave)
A second new islet with dark pines sits on top of the Hidden Cave. The Deep Forest is a top-down, Zelda-style adventure: pull the Forest Sword from the old stump, slash with A, roll with Boost (you cannot be hit mid-roll) and leave with X. Foxes chase, boars telegraph a charge and get dizzy if they hit a tree, wolves crouch and lunge. Clear each camp (Fox Hollow, Boar Bend, Wolf Rock) for a chest of shells and existing materials (Timber, Moss, Amber, Stone, Pearl, Plank), then face the Alpha Wolf in his den for Pearl, Ice and Stone and the Wolf Fang (your sword hits twice as hard). Bushes can be cut for shells and berries, berries heal. Camps are quiet for 12-20 minutes of play after you open their chest, and being knocked out just sends you back to the forest edge.

## v0.26.1 - Doors on the caves
The separate islets are gone. The Slide Mountain and Deep Forest doors now stand on top of the Tide Tunnel and Hidden Cave rock, so you swim up to the sign and press A.

## v0.27 - Bigger slide, forest respawns, smaller resources
- **Slide Mountain** now has real vertical terrain: steep pink drops that make you fly, gentle climbs that slow you down, rolling hills, launch ramps that fling you over gaps in the ramp, and three full **loops** where the whole world rolls a turn around you. A speed meter and more speed lines show how fast you are going.
- **Deep Forest**: predators come back. Each camp refills one missing animal about every 70 seconds while you are away (the Alpha Wolf takes 4 minutes), and cut bushes grow back. The camp chests still have their own cooldown, so chest rewards cannot be farmed.
- **Resources**: icons are smaller, have no dark panel behind them and sit closer to the right edge.
