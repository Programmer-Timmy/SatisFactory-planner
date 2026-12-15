# Proposal: miners and resource nodes

Status: built, resource wells included. A line stores extractors in `line_extractors`, the input rows have a pickaxe button, and the engine adds the output and power. Purity is chosen per row of nodes. The diagram shows one "Input" block per item with a row per miner group, per supplying line (by name) and for what is "Not supplied". The line export file contains the extractors.

## How it works in the game

- A node has exactly one miner. An input therefore comes from many nodes, each with its own purity, miner and clock. The planner must allow a list of node groups per input.
- A node has a purity: impure 0.5, normal 1, pure 2. The purity is a property of the node, not of the miner. It is not in `Docs.json`.
- A miner makes `items per cycle / cycle time` per minute at 100%, times the purity. The game files give Mk.1 60, Mk.2 120 and Mk.3 240 per minute at a normal node. So the table is 30/60/120, 60/120/240 and 120/240/480.
- Clock speed multiplies the output. The maximum is 250%, so a Mk.3 on a pure node makes 1200 per minute.
- Power is `base power * (clock / 100) ^ 1.321928`, the same formula as the other machines. The base power comes from `Docs.json`: 5, 15 and 45 MW.
- Water Extractor and Oil Extractor work the same way. Both make 120 m3 per minute at 100%. The Water Extractor has no node, so purity does not apply. The Oil Extractor needs an oil node.
- A resource well gives crude oil or nitrogen gas. Water only comes from the Water Extractor. It has one Resource Well Pressurizer (150 MW) and a Resource Well Extractor on each of its nodes. An extractor makes 60 m3 per minute on a normal node, so 30/60/120 by purity, and uses no power. The clock of the Pressurizer sets the output of all its extractors.
- The game does not allow a clock below 1% (`mMinPotential` 0.01). When the last machine would end up below 1%, it runs at 1% and the other machines run a little slower.
- A belt can limit the real output. The game files give belt Mk.6 as 1200 per minute, so only a pure Mk.3 at 250% reaches the top.

The exact number of nodes per map is not needed for the planner and differs per game version, so it is left out.

## What to take from this

For one input there is a real trade-off. Example, 480 iron ore per minute from a pure node:

| Choice | Buildings | Power |
|---|---|---|
| Mk.1 at 100% | 4 | 20 MW |
| Mk.2 at 100% | 2 | 30 MW |
| Mk.3 at 100% | 1 | 45 MW |

On a normal node the same 480 needs 8 Mk.1 (40 MW) or 2 Mk.3 at 100% (90 MW) or 1 Mk.3 at 200% (112.5 MW). Overclocking saves buildings and costs power. The planner should show this choice and let the user pick.

## Proposal

Data (done in the proof of concept)
- `buildings.extraction_rate`: items per minute at 100% and a normal node. Imported from `mExtractCycleTime` and `mItemsPerCycle`. Fluids are in m3.

Choices stored in the database (not built)
- A table `line_extractors` with `production_line_id`, `item_id`, `building_id`, `purity`, `count` and `clock_speed`. One row is a group of nodes with the same purity, miner and clock, and an input can have many rows. It stores choices only, like every other table.
- An extractor row is a supply for an input, next to "take from other lines". It lowers "Still external" and adds its power to the line.

Engine (done in the proof of concept)
- `extractionRate`, `extractorsFor`, `extractionOptions` in `resources/js/calc`.
- `Line.extractors` is optional. `calculateLine` returns `extracted` and adds the power of the extractors.
- The flows between steps do not change. The extractors only act on the inputs, like the other lines.

UI (not built)
- On an input row a pickaxe button next to the link and plus buttons. It opens a dialog with a list of node groups (purity, miner, number of nodes, clock). A table of suggestions from `extractionOptions` covers what is still missing, sorted by power. A click adds it as a group. The demo shows this.
- A badge `Miner Mk.2 x 2 pure: 480/min` on the input, like the source badges.
- A warning when the output is above what a belt can carry, and when the extracted amount is more than the input needs.

## Decided

- Surplus counts as left over. Late game players put Mk.3 at 250% on every node and take everything, also when the line does not need it. The engine adds `extracted - needed` of an item to the left over, so other lines can take it and it can be added to goals.
- The extractor power counts towards the power of the line and so of the factory.

## Open choices

1. Should a line state the node purity per row, or should the factory have a list of named nodes (for example "Iron node north")? The second is more work but matches how players think, and it stops two lines from using the same node.
2. Should the engine add a flow for extracted items, so the diagram shows the extractors as inputs? Not done yet.
