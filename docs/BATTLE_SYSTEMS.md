# How battles work in Fabien (for Suleiman)

Written 13 Nov from the game's real data files, so every number here is what the game uses today. All numbers are first guesses for playtesting, so tell us what feels wrong. Names: Sudeen is the Guardian, Gaha the Spearman, Layra the Sage, Rabdul the Twin Spear, Tayo the Bruiser, the Bull Commander the Warlord, and the Archer is the Ranger.

## 1. Turn order and speed

- Every fighter has a **speed** number and a hidden **charge meter** that starts at 0.
- Time ticks forward. Each tick, every fighter's meter goes up by its speed. The first one to reach 100 takes a turn, then pays 100 and starts charging again.
- So speed 12 acts more often than speed 6. Nothing else decides turn order. If two are ready together, the one with the fuller meter goes first.
- The turn list on screen is a preview of this, played on copies.
- **Slow** hurts twice: it knocks 50 off the meter (the next turn comes later) and takes 4 speed for 2 turns.
- **Stun** makes the victim lose its next turn.
- **A turn is one action and up to your Move in steps, in any order** (as in Final Fantasy Tactics, and a little freer). You can walk then act, act then walk, or walk a bit, act, and walk the rest. The action is one of: attack, a skill, an item, dig up a buried item, start a clash. You can undo a walk until you act.
  - Exceptions: taking aim with Poison Arrow, Meditate and being Stunned use the whole turn. A fighter in a clash cannot walk.
  - **Enemies play by the same rule** (13 Nov): the Archer shoots and then backs off to the end of her reach, keeping a shot; a close fighter that acted from a distance (Shield Toss, Element Blast, Enchant) walks up afterwards. Nobody walks out of a fight they are standing in, and an enemy fooled by Layra's decoy does not walk on.
  - Default, Suleiman can change.

| Fighter | Speed | Move (tiles) |
|---|---|---|
| Scout class | 12 | 4 |
| Archer | 11 | 3 |
| Gaha | 11 | 4 |
| Layra | 10 | 3 |
| Sudeen | 9 | 3 |
| Tayo | 9 | 3 |
| Rabdul | 9 | 3 |
| Bull Commander | 8 | 3 |

## 2. Moving, height and terrain

- One step is one tile, up, down, left or right. No diagonals. You cannot walk through other units.
- **Climbing:** you can step up at most **1 level** at a time. Stepping down is always fine. A 2-level wall stops you. (Layra under Swiftness ignores this and flies over people.)
- The Hidden Cavern is a 9 by 9 board. Heights: 0 water, 1 low, 2 mid, 3 high. The platform in the middle is level 2, ringed by water at level 0. You cannot climb from water straight onto the platform (2 levels), so you use the four wooden bridges.
- **Shallow water:** you can wade through it. Standing in it makes you **Drenched**, and you stay Drenched for 2 of your own turns after you leave. Drenched units take **1.5 times lightning damage** and **half fire damage**. Water puts out a burn, and fire cannot light a Drenched unit.
- **Sand, rubble, floor, sigil stone and bridges** are the same to walk on. They only change the look.
- **Buried items:** pots and bone piles block their tile until a unit next to one spends its action digging up the item.
- **Rock spikes** (Tayo's Earth Drive) are walls for 2 turns of his: nobody walks through, and they stop arrows and thrown weapons.
- **Height and shooting:**
  - Ranged attacks gain or lose **10 accuracy per level** of height (better from above, worse uphill).
  - Arrows and thrown weapons fly from chest height to chest height (1.5 levels up). A block in the way that reaches that line stops the shot. In practice a block 2 levels higher than both fighters hides the target, and 1 level does not.
  - Magic and piercing skills are never stopped.
  - Spear Throw and Herbs reach **1 tile further per level** you stand above the target.
- **Falls:** a unit pushed down a drop takes **4 damage per level** it falls.

## 3. Attacks, hit chance and damage

- **Hit chance** = attacker's accuracy minus defender's evade, but never below 5 percent or above 95 percent. Nothing is certain and nothing is hopeless.
- It goes up by 10 against someone **Distracted** (busy in a clash with somebody else; they also take 2 extra damage from every hit, 1.77), and with Off-Balance's evade drop (see statuses).
- It goes down by 25 for lightning cast point blank (next to the caster), and by 45 if the attacker is **Blinded**.
- A Stunned target cannot dodge at all (evade counts as 0).
- **Damage** = attack minus defense, at least 1. Magic uses magic attack minus magic defense. Buffs add to these numbers (Fury +2 attack, Stone +2 defense).
- A Stunned target takes **+3** (a flank hit). A Disoriented target takes **+3 from any magic**. An Enchanted weapon adds its bonus on top.
- **The Archer** shoots up to 5 tiles but cannot draw her bow next to a foe. She can switch weapon for free once a turn: the bow (reach 2 to 5) or the dagger (only the tile next to her, 2 less attack).
- **Spears** (Gaha) hit 2 tiles away in a straight line. **Layra's lightning** reaches 4 tiles and jumps to a second enemy within 2 tiles for half damage.

| Fighter | Health | Attack | Defense | Magic atk | Magic def | Accuracy | Evade | Reach |
|---|---|---|---|---|---|---|---|---|
| Sudeen | 48 | 6 | 4 | 1 | 2 | 85 | 10 | 1 |
| Gaha | 36 | 8 | 2 | 1 | 2 | 88 | 16 | 2 |
| Layra | 28 | 3 | 1 | 7 | 5 | 85 | 12 | 4 (MP 12) |
| Rabdul | 34 | 7 | 3 | 1 | 2 | 88 | 14 | 1 (MP 9) |
| Tayo | 53 | 7 | 4 | 1 | 2 | 85 | 10 | 1 |
| Bull Commander | 48 | 8 | 3 | 1 | 1 | 85 | 8 | 1 |
| Archer | 29 | 5 | 1 | 1 | 3 | 90 | 15 | 5 |

(Health and the Archer's attack are set per fighter in the battle's unit list, so they can differ from the class sheet.)

## 4. Clashes (skirmish and distraction)

- A melee fighter can spend its action to **start a clash** with a foe next to it. Archers can be caught too (an archer in a clash cannot shoot). Layra cannot start one and is weak in one, so allies must save her. Husk always frees her.
- Both fighters are locked: no walking, no normal attacks. The rest of the battle carries on. The two are **Distracted**, so everyone else hits them more easily.
- **Every turn in the clash is a beat.** The unit whose turn it is picks a stance and the foe answers with one:
  - **Press** (uses power): attack hard.
  - **Guard** (uses guard): hold firm.
  - **Slip** (uses agility): dodge and counter.
  - **Break away** (uses agility): try to leave the clash.
- Stances beat each other in a circle: **Guard beats Press, Slip beats Guard, Press beats Slip**. A win in the circle gives +3, but dice still roll, so it is a bonus, not a guarantee.
- **The one rule of a beat: score = 3 dice + half your stat for the stance (rounded up) + bonuses.** Both fighters work out a score. The higher score wins the beat. A gap of 0 or 1 is an even beat.
  - **3 dice:** three six-sided dice added up, so 3 to 18, most often 10 or 11.
  - **Half the stat:** Press uses power, Guard uses guard, Slip and Break away use agility. A Verse that lifts that stat is added first, then the total is halved and rounded up. Tayo's power 7 gives 4; under Fury (power 10) it gives 5.
  - **Bonuses,** all whole numbers: +1 if your class is strong in the stance, -1 if weak; +3 if your stance beats theirs; +2 if you lead the momentum track by 2; +3 for Empower; -2 if you are Off-Balance; high ground on the opening beat (below).
  - **Example:** Tayo presses (power 7, strong in Press): 4 + 1 = 5 before the dice. Sudeen guards (guard 8, strong in Guard, and Guard beats Press): 4 + 1 + 3 = 8. Sudeen is 3 ahead, so he wins about 64 times in 100, 22 are even and Tayo wins 14.
  - **How much a lead is worth** (win, even, lose out of 100): lead 0: 36, 27, 36. Lead 1: 45, 27, 28. Lead 2: 55, 25, 21. Lead 3: 64, 22, 14. Lead 4: 72, 18, 10. Lead 5: 79, 15, 6.
  - The two scores shown on screen after a beat are the real ones. (Changed 13 Nov: stats used to be halved without rounding, so the screen showed rounded scores and "9 vs 8" could mean a win or an even beat.)
- **Momentum** is a shared track from -3 to +3. Winning a beat moves it your way by 1, a winning Press by 2. At +2 the leader fights better (+2). At +3 the beat is **decisive**: the loser is knocked Off-Balance and pushed back, the winner gets a free strike, and the track goes back to 0. A decisive Overpower win pushes 2 tiles.
- **Poise** is a pool of 3 (you start with 2). Spend 1 to **Empower** a stance for +3 in that beat. Poise comes back +1 on each turn spent outside a clash and does not come back inside one, so long clashes drain it. Kola nut refills it.
- **High ground: +2 per level, for the one who starts the clash, on the opening beat only.** One level up turns a fair beat from 36 wins in 100 into 55; two levels (the platform over the water) into 72. Starting from below costs nothing, and after the opening beat height gives nothing, because the two are locked in place and a bonus every beat would decide the whole clash. (Picked 13 Nov: the data files said 1 in one place and 2 in another. Default, Suleiman can change.)
- **Break away:** a roll with agility. Breaking free puts you on a free tile next to you, preferably not next to the old foe. Your score (3 dice + half agility + bonuses, -3 if the foe answers with Press, +2 if it answers with Guard) must reach the foe's. The chance is shown on the Break away row before you pick it ("Break away  33%"). Failing says "Break Away failed: still locked" and moves the momentum 1 toward the foe; it costs no health (no signature blow lands on a break attempt). (19 Nov, roadmap 1.67.) An archer caught in a clash tries to break away 50 percent of the time unless she is winning.
- **Fighting styles:** Overpower (Warlord, Bruiser, Striker) is stronger when pressing. Defence (Guardian, Warden) is stronger holding and often holds its ground when it loses. Evasion (Scout, Spearman, Ranger) often slips out of Off-Balance.

| Fighter | Style | Power | Guard | Agility | Press | Guard | Slip |
|---|---|---|---|---|---|---|---|
| Sudeen | Defence | 4 | 8 | 3 | average | strong | weak |
| Gaha | Evasion | 6 | 4 | 6 | average | average | strong |
| Layra | Defence | 2 | 4 | 3 | weak | average | weak |
| Rabdul | Overpower | 6 | 5 | 5 | strong | average | average |
| Tayo | Overpower | 7 | 6 | 3 | strong | average | weak |
| Bull Commander | Overpower | 8 | 4 | 3 | strong | weak | weak |
| Archer | Evasion | 2 | 3 | 5 | weak | weak | average |

- **Signature defences** (a class that has one uses it while in a clash in its signature stance):
  - **Bloodied Press** (Bull Commander): each hit taken adds a stack (up to 3). In Press, each stack takes 1 off every hit. Winning a Press beat lands a quick hit of 1 plus the stacks, and a decisive win pushes 1 tile further.
  - **Counter-Press** (Tayo): in Press his gauntlet soaks up to 4 damage of the first hit after each beat. Every 4 soaked is 1 Charge (up to 3). Losing a beat releases all Charge as a counter-punch of 3 per Charge.
  - **Bulwark** (the Warden class; no hero has it yet): each beat in a row held in Guard adds a level (up to 3), and each level cuts the push by 1 tile. An even Guard beat gives back 1 Poise and 2 health.

## 5. Every status

| Status | What it does | How long | How to get it, how to remove it |
|---|---|---|---|
| **Off-Balance** | Defense -2, evade -15, clash score -2 | Until the start of its next turn | Lose a clash decisively; Fury Dive on those beside the landing |
| **Distracted** | Others hit it +10 and for +2 damage | While in a clash | Being in a clash with someone else |
| **Stunned** | Loses its next turn, cannot dodge, takes +3 from every hit | 1 turn | Shield Toss, Blitz |
| **Disoriented** | Takes 2 on impact; attack -2, defense -2, evade -10; magic does +3 to it | Until the end of its next turn | Pushed into a wall, higher ground or a unit |
| **Blinded** | Hit chance -45 (never below 5), cannot start a clash or take aim | Until the end of its next turn | Smoke Bomb |
| **Hidden** | Cannot be targeted | 1 turn | Smoke Bomb |
| **Slowed** | Next turn comes later (-50 charge), speed -4 | 2 turns | Slow (Husk-doubled: twice as much) |
| **Swift** | +15 evade, +1 move; in a clash +3 agility | 2 turns | Verse of Swiftness |
| **Earth's Bulwark** | +2 defense; in a clash +3 guard and harder to push | 2 turns | Verse of Stone |
| **Fury** | +2 attack; in a clash +3 power | 2 turns | Verse of Fury |
| **Rooted** | Half damage taken, cannot be pushed | Until his next turn | Gaha under Stone, if he did not move |
| **Poisoned** | 3 damage at the start of each of its turns, never the last point | 3 turns | Poison Arrow; cured by Herbs or Bitter leaf |
| **Burning** | 2 damage at the start of each of its turns, never the last point | 3 turns | Wildfire, fire Element Blast; put out by Herbs, Bitter leaf or water |
| **Enchanted** | Its weapon does +2 damage (+1 against Drenched) | 3 turns | Enchant (Rabdul) |
| **Drenched** | Lightning x1.5 (and Layra's Lightning comes down as Skyfall, +2), fire x0.5, cannot be set alight | 2 turns after leaving water | Standing in water; Element Blast (water) |
| **Exposed** | Defense -2, evade -10 | While meditating | Meditate |
| **Meditating** | Cannot act on its next turn, then gets 6 MP | 1 turn | Meditate; a fall or a slam breaks it |

- A Verse cast through a Husk **Echo** is twice as strong and lasts twice as many turns (4 instead of 2). The "turns left" on the unit card shows it.
- A unit holds **only one buff** at a time (Swift, Bulwark or Fury). A new one replaces the old one, so buffs cannot pile up. A unit can carry a buff and an Enchant at once.
- A unit with no MP of its own gets MP lent to it by a Verse, but only if the Verse changes one of its moves. That lent MP pays for the changed move.

## 6. Every character's skills

Cooldown is in turns of that unit. "Verse" means Layra's buffs change a move into another one.

**Sudeen (Guardian)**
- **Herbs** (ally, range 2, +1 per level above): +10 health, cures poison and burn. Cooldown 3, 3 pouches a battle.
- **Intercept** (enemy, range 4): charge in, half damage, locks it in a clash with you. If it was clashing with an ally, you take over and the ally is free. Cooldown 3.
  - **Shield Ram** (with Stone, 3 MP): half damage, pushes 2 tiles, no clash. Into a wall: slam and Disoriented.
  - **Furious Charge** (with Fury, 3 MP): full damage, no clash.
  - **Blitz** (with Swiftness, 3 MP): half damage and a stun, no clash.
- Verse bonuses are doubled on Sudeen (shield-bearer) for Stone.

**Gaha (Spearman)**
- **Thrust** (normal attack): range 2 in a straight line.
- **Spear Throw** (enemy, range 3, +1 per level above): a hit pushes the target 1 tile (off a ledge it falls, into a wall it slams). A higher block stops it. Cooldown 3.
  - **Sonic Javelin** (with Swiftness, 3 MP): up close, dash in and whirl the spear. Far (5 tiles), a throw that hits every enemy in the line through blocks. At a reeling foe, zip in and sweep low for 1.5 times damage. Never misses.
  - **Fury Dive** (with Fury, 3 MP): leap up to 3 tiles over heads and walls, hit for 1.5 times damage, enemies beside the landing go Off-Balance. Never misses.
- **Stone passive:** if he does not move on his turn, he is Rooted (half damage, no pushing).
- **Lunge** (NEW 16 Nov, roadmap 13.59, from Suleiman's Gaha build sheet; every number is its default): pick an enemy in a straight line 2 to 4 tiles away. He runs up to 2 tiles along the line, stopping where his spear just reaches (2 tiles from the foe), then makes a Thrust with **+1 damage for each tile he ran** (+0 to +2). The run does not use up his Move (he may still walk afterwards). Normal walking rules: no walking through units, no climbing more than 1 level. Cooldown 3. **Not usable in a clash.** Because it moves him, it **cancels Rooted** that turn. The Thrust rolls to hit as usual.
- **Counterstep** (NEW, passive): when a **melee attack** on Gaha misses (his Thrust-style attacks, Double Hit, an archer's dagger; not arrows or spells), he answers with a free Thrust at **60 percent** damage, or **full** damage if the attacker is Off-Balance. **Once per round** (one full cycle of turns). Not while he is in a clash, Stunned or Meditating, or if the attacker is out of his reach. The free Thrust is not an attack roll, so a **Counterstep cannot trigger another Counterstep** (even if the attacker has one too). It is separate from Relay Strike (each has its own once a round).
- **Riposte** (NEW, his clash signature, Slip): each Slip beat he wins adds a **stack** (up to 2); **losing any beat clears the stacks** (an even beat or a Press win leaves them; they also end with the clash). A won Slip beat lands a quick hit of **1 plus the stacks he held before that beat** (so 1, then 2, then 3). A **decisive Slip win**: instead of the usual push he **steps to a free tile next to him and the clash ends**, with the foe **Off-Balance** (its class cannot hold or slip it). The free decisive strike still lands first. With no free tile beside him the plain decisive result happens. On Auto he fights in Slip.
- Verse changes to Lunge are not defined yet (open question below).
- **Open questions for Suleiman** (from the build sheet, section 8): (1) Gadara, Kofi and King Alagura's kits were not seen when it was drafted: check Counterstep and Lunge against them (a pull skill was dropped from Gaha because Gadara owns it). (2) Should a Relay Strike free hit that misses Gaha also set off Counterstep? In the game a Relay Strike always lands, so the question does not arise yet. (3) Lunge cooldown and distance: a 4-tile threat range at speed 11 may be too strong; first try capping the advance at 1 tile. (4) Riposte numbers (cap 2, "1 plus stacks") are placeholders: compare with Bloodied Press. (5) Verse changes to Lunge: maybe Swiftness +1 tile of advance and Fury +1 damage, which needs a ruling on MP lent to a unit with no MP of its own. (6) The Hold rule (not built) could pair with Counterstep.

**Layra (Sage), 12 MP**
- **Lightning** (range 4, magic 7): jumps to a second enemy within 2 for half damage. Point blank it is 25 less accurate. **Two forms (6.65, Suleiman's voice note 1578):** she gathers the orb, then the bolt flies from her hands to the target, with no strike from the sky. On a **Drenched** target the lightning comes down from the sky instead of the bolt (**Skyfall!**), for 2 more damage on top of the x1.5. Only on a hit, and only her plain Lightning (not Thunderclap or Wildfire). He asked for a critical hit; the game has no critical hits yet, so Drenched (wet from Kofi's Tide Bolt, Haunt of Water or standing in water) is the condition. The damage number lands when the bolt or the strike arrives. Numbers: terrain.json water.skyfall, fxSlots.json lightning_strike hitMs.
  - **Thunderclap** (with Stone): the bolt pushes the target 1 tile, still jumps.
  - **Wildfire** (with Fury): sets the target alight (2 damage a turn for 3 turns), does not jump.
- **Verse of Swiftness** (3 MP, range 3, 2 turns): +15 evade, +1 move. Twice as strong on a Scout or Spearman.
- **Verse of Stone** (3 MP): +2 defense. Twice as strong on a shield-bearer.
- **Verse of Fury** (3 MP): +2 attack. Twice as strong on a heavy hitter.
- **Slow** (4 MP, range 4): see statuses.
- **Husk** (5 MP, range 3): leave a decoy and slip up to 3 tiles away, even out of a clash. Enemies chase the decoy. If nobody strikes it by her next turn, it echoes her next spell (a second bolt, or a Verse or Slow twice as strong). **Echo also doubles how long a Verse lasts**: an echoed Swiftness, Bulwark or Fury stays 4 turns instead of 2 (13.58, Suleiman 15 Nov); Slow keeps its length. Under Swiftness, a struck decoy bursts in a gust that blows adjacent enemies 2 tiles away.
- **Meditate** (free): rest a turn, then 6 MP return. You are Exposed meanwhile.

**Rabdul (Twin Spear), 9 MP**
- **Double Hit** (range 1): two hits at 60 percent each, each rolled on its own. When he attacks, there is a 35 percent chance he does this.
- **Enchant** (3 MP, range 3, 3 turns): sets Shango's symbol on a weapon, his own or an ally's. +2 damage on every hit (+1 against Drenched). Cooldown 3.

**Tayo (Bruiser)**
- **Punch** (normal attack).
- **Earth Drive** (range 1): half damage, push 1, and a rock spike stays as a wall for 2 of his turns. Cooldown 3.
- **Sonic Burst** (area, 2 tiles; called Sonic Clap before 13 Nov): every foe within 2 takes 30 percent damage and is pushed 1 tile. Cooldown 3.
- **Element Blast** (range 3, needs an element on him): full damage down a straight line. Enchanted gives a fire blast that burns. Drenched gives a water blast that leaves the target Drenched. It spends the element. Cooldown 3.
- **Counter-Press** (signature), see clashes.

**Bull Commander (Warlord)**
- **Shield Toss** (range 3): half damage and a stun for a turn. A higher block stops it. Cooldown 3.
- **Bloodied Press** (signature), see clashes.

**Archer (Ranger)**
- **Arrow** (range 5, or the dagger next to her).
- **Poison Arrow** (range 5): she takes aim this turn, and the arrow flies at the start of her next turn if the target is still in reach and in clear sight. Half damage, then 3 poison on each of its next 3 turns. Cooldown 3.
- **Smoke Bomb** (free of clashes only): Blind enemies next to her for 1 turn, then slip up to 2 tiles and be Hidden for 1 turn. The cloud stays until her next turn. Cooldown 3.
- **Switch weapon:** free, once a turn.

**Gadara the Greater (Sovereign), enemy king (Phase 10, NEW 20 Nov; the 19 Nov "Basic Attack Revision" sheet; every number a placeholder)**
- **Numbers:** HP 60, attack 9, defense 5, magic attack 5, magic defense 3, accuracy 85, evade 5, speed 6, move 3, reach 1, no MP. Clash: Overpower, Power 8, Guard 6, Agility 2 (Press strong, Guard average, Slip weak). The most health and attack, the slowest, the lowest evade.
- **Reverse Grip** (free, once a turn, no action): turns the sword-staff round. He starts fork first.
- **Fork Strike** (normal attack, fork end): the target, and the next foe straight behind it (up to 2 tiles behind) at half damage, each rolled on its own. An ally in the line is skipped and never hurt. Not on a diagonal.
- **Blade Strike** (normal attack, blade end): one target, +2 damage. His weapon glows purple while the blade leads.
- **Snare Hook** (fork, range 2 in a straight line, nobody standing between): half damage, and the foe is pulled 1 tile toward him (into a unit or a wall: a slam). A pulled foe next to his allies can take Relay Strikes. Cooldown 3.
- **Sunder Boon** (fork, the foe next to him, only one with a blessing): tears off one blessing (Swiftness, Earth's Bulwark, Fury, or an Enchanted weapon). No damage. Mask +2. Cooldown 3.
- **Heavy Cleave** (blade, the foe next to him): 1.5 times damage, ignoring 2 of its defense, a slow overhead blow. Cooldown 3.
- **Mask Gauge** (0 to 6): +2 for a stripped blessing, +1 for each clash beat he holds (wins or stands even), +1 for each hit he takes. Shown over him as MASK n/6.
- **Dominion** (passive): blessings on his foes within 2 tiles are one step weaker: Fury +2 to +1, Swiftness evade +15 to +10, Earth's Bulwark +2 to +1, a Verse's clash bonus 1 lower, an Enchanted weapon burns 1 less. His own side is not touched.
- **Singularity** (needs a full gauge, once a battle): he dons the mask, which takes his whole turn; the tiles within 3 of him are marked in violet. At the start of his next turn every foe within 3 tiles is pulled up to 3 tiles straight toward him (the nearest first). One stopped by a wall, a higher level or another unit takes 2 damage and is Disoriented; one that ends next to him is Off-Balance. Then every foe still standing takes a blow that cannot miss, 1.5 times a normal hit of his (1.80, 21 Nov). Allies do not move. Then he is **Exposed** for a turn (defense -2, evade -10), the gauge is 0, and he plays the rest of that turn. A **Stun, a fall or a slam** on him while it charges breaks it: the mask comes off and the gauge empties, but the once-a-battle use is kept.
- **AI:** Singularity with 3 or more foes within 3 tiles, or 2 when one of them is not next to him yet; Sunder Boon on a blessed foe beside him; Snare Hook when nobody is beside him and a foe is 2 tiles away in a line (a caster first); Heavy Cleave on a lone foe beside him; otherwise Fork Strike through two in a line, or Blade Strike.

**King Alagara (Vessel), hero king (Phase 10, NEW 20 Nov; class sheet v2 "Active and Echo"; cooldowns in place of SP; every number a placeholder)**
- **Numbers (ours: the sheet only says high, medium, low):** HP 34, attack 7, defense 2, accuracy 90, evade 18, speed 11, move 4, reach 1, no MP. Clash: Evasion, Power 5, Guard 3, Agility 7 (Slip strong, Guard weak).
- **Attunement:** two Verse slots. A new Verse on him while he holds another sends the old one to his **Echo** (it is not lost). Only the **Active** Verse gives its bonuses, and on him they are 50 percent bigger (penalties are not). When the Active Verse wears off the Echo takes over, with no Surge. Both wear off on their own turns. The Echo shows over him as ECHO and the Verse's short name.
- **Swap Verse** (free, once a turn, both slots full): the Echo becomes Active. The incoming Verse **Surges** once: Swiftness gives a free step; Fury makes his next won Press move the momentum one step further; Stone shakes off Off-Balance and cancels the next push or pull this turn.
- **Drawn Blade** (the foe next to him): the sheathed draw, a full blow. A hit locks them in a clash with the momentum already one step his way (a free Press). Cooldown 3.
- **Claim** (a blessed unit next to him, ally or foe): takes one blessing (a Verse or an Enchanted weapon); the donor loses it, it is his for 2 turns. A Verse goes in his Active slot. Cooldown 3.
- **Mantle** (needs an Active Verse): every ally within 3 tiles of him (it was next to him until 1.81) without a blessing gets his Active Verse at half strength for one turn. Cooldown 3.
- **Gale Cut** (any form since 20 Nov, 10.34; the GIF of his form on every tile of the path): a dash in a straight line, as far as his steps left, through every foe on the way (each takes 0.8 of his damage, rolled on its own); he lands on the last free tile. The dash is his move. Cooldown 3.
- **Rending Draw** (Fury, the foe next to him): a Drawn Blade that ignores 2 defense and throws the foe 2 tiles back (a slam if something is in the way). Cooldown 3.
- **Unmoved** (Stone, a reaction, no button): the first push or pull on him is cancelled, and if the one who moved him stands beside him he answers with a sure half-strength counter. Cooldown 3.
- **From the Echo:** a Verse skill whose Verse is in the Echo still works at **75 percent**, with **one more turn** of cooldown.
- **His look** follows the Active Verse: his Fury and Swift pictures (fiery or pale hair).
- **AI** (as an enemy, or played by the test player): swaps to Fury with a foe beside him and to Swiftness otherwise; Gale Cut through 2 or more (or 1 with nobody beside him); Claim a foe's blessing (an ally's only when he has none); Mantle when an ally within 3 tiles has no blessing; Rending Draw, then Drawn Blade, on a foe beside him; otherwise the plain attack.
- **Left out for now** (systems the game does not have yet; logged in the roadmap, 10.30): the Renewal Verse's Surge and Sovereign's Grace, Hex, Counterspell, Anchor, Reveal, the Enchanter's channelled Verses, and Crowned Cut (no art yet).

## 7. Items

Using one takes the unit's action, on itself or an ally standing next to it. Each fighter starts with the items below.

| Item | Effect |
|---|---|
| **Shea balm** | Heals 10 health |
| **Kola nut** | Fills Poise to full |
| **Spirit water** | Gives back 6 MP (units with magic only) |
| **Bitter leaf** | Cures poison and puts out a burn |

- Starting bags: Sudeen (balm, kola), Gaha (balm, bitter leaf), Layra (spirit water, bitter leaf), Rabdul (kola), Tayo (balm), Bull Commander (balm, kola), Archer (bitter leaf).
- More are buried on the Cavern map: balm in the pots on the left (column 1, row 3), spirit water in the pots on the right (column 7, row 3), kola in the bones on the left (column 1, row 5), bitter leaf in the bones on the right (column 7, row 5).

## 8. Relay Strike

When a push, pull or shove leaves a foe **standing next to one of your units**, that unit gets a **free hit**.

- It does **60 percent** damage, or **full** damage if the foe is Off-Balance.
- One relay per ally per round (one full cycle of turns). At most **two per push**, and the second hits at half strength.
- It does not happen if the ally is in a clash, Stunned, Meditating or cannot reach the foe.
- Gaha's Counterstep (section 6) uses the same strike and the same 60 percent and full numbers, but it comes from a miss, not a push.
- A push that slams the foe into something counts too. It works for both sides.

## 9. Knockback

- Every push (a lost clash, Spear Throw, Thunderclap, Shield Ram, Earth Drive, Sonic Burst, Husk's gust) uses the same rules.
- The unit moves straight away from the pusher, one tile at a time. It stops at the first tile that is blocked: the edge of the board, another unit, or a step up of more than 1 level.
- **Downhill pushes carry 1 tile further.**
- Each level it drops costs **4 damage**.
- **Slam:** if it hits a wall, higher ground or another unit before the push is used up, it takes **2 damage** and is **Disoriented**.
- A fall or a slam also breaks a trance or an aim.
- Resistance: a Rooted unit cannot be pushed at all, and a Warden's Bulwark cuts the push by 1 tile per level.
- Fixed 13 Nov: a pushed unit could end up in the space between blocks (roadmap 13.47). The cause was a hit landing on a body that was still moving; every body now comes to rest on the middle of its tile.

## 10. Planned but not built yet

- **Reward fast wins:** the result screen shows the turn count against a par for the battle, a rating, and a bonus for beating par. The numbers are in section 11.
- **Pace:** faster enemy turns and animations only. No fatigue rule.
- **4 v 4 battles** and a wider Hidden Cavern.
- **Healing and combos for the enemy AI:** enemies healing themselves and allies, Sonic Burst with Earth Drive, and enemies foraging items (only Tayo uses items now).
- **Tooltips** for status effects and techniques.
- **New buff visual effects.**
- **Dodges for everyone:** settled for now, see section 11.
- **The kings' missing pieces:** Crowned Cut (Alagara's finisher, no art), Sovereign's Verdict (Gadara's finisher), the Renewal Verse's Surge, Hex, Counterspell, Anchor and Reveal (see section 6).
- **Guard and Rest:** settled for now, see section 11.

## 11. Three open rules, settled for now

These three were open. Each has an answer now so the build can go on. **Every one is a default: Suleiman can change it.**

**11.1 Dodges for everyone (roadmap 13.44). Default, Suleiman can change.**
- A dodge is **how a miss looks**. It is not a new action and not a new number: the Evade stat already decides if a hit misses.
- **Every fighter gets a dodge picture, Layra too.** Hers is not a jump: the sand that moves her body pulls her half a step aside (it fits 13.41, she cannot walk unaided).
- Until a fighter's dodge picture arrives, a miss shows the small sidestep the game already has.
- Why: one rule for all seven fighters is easier to read on screen, and it costs no balance work. A dodge that was its own action would slow battles down.

**11.2 Guard and Rest (roadmap 13.1). Default, Suleiman can change.**
- **No Guard button and no Rest button for everyone in 1.0.** Guard stays a stance inside a clash. Rest stays what it is today: Layra's Meditate, items, and Poise coming back by itself outside a clash.
- In their place, one small rule, **Hold: a fighter who ends its turn without acting keeps 30 on its charge meter, so its next turn comes sooner.** No healing and no damage cut. (Built 3 Dec, roadmap 13.1: src/turnOrder.js HOLD_CT, BattleScene.endTurn; the word "Hold" floats over the fighter.)
- Why: healing or blocking for free every turn makes battles longer, and the pace goal is 20 to 35 turns. It would also make Gaha stronger, which is Suleiman's own worry. Hold rewards timing and does not reward hiding.

**11.3 Reward fast wins (roadmap 13.45). Default, Suleiman can change.**
- **Par for the Hidden Cavern is 55 turns** in a 3 against 3 battle and **100 turns** in a 4 against 4 battle. A turn is one fighter's turn, as the turn counter shows it. (Changed 15 Nov from 30 and 40 after measuring: 40 test battles at 4 against 4 ran 86 to 162 turns, middle 125, so 40 could never be met. The numbers are in src/data/ending.json.)
- Ratings: **Swift** (3 stars) at 15 turns under par or better, **Steady** (2 stars) up to par, **Long** (1 star) over par. Losing has no rating; the screen says what par is.
- Bonus: a Swift win shows a gold banner, and the fewest turns ever is kept as "Best" on the device. When the hub exists, a Swift win also gives one extra item to carry into the next battle.
- Nothing in the battle itself changes with the count (no fatigue rule). The reward comes after, so speed comes from playing well. (Built 15 Nov with the ending screen, M12.)

