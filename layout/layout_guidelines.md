# Layout Guidelines — 8T SRAM Array (Analog Flow Step 7–8 Companion)

## 1. Bitcell layout rules (must all hold, or the array will not tile)

1. **Abuttable on 4 sides** — cell instances tile with no gaps/overlaps; VDD/VSS rails, WL/RWL horizontal tracks and WBL/WBLB/RBL vertical tracks line up at every boundary.
2. **Shared diffusion** where the PDK allows (PD/AX/RD pairs) to minimise cell height.
3. **Dummy devices** at array edges (columns/rows) so edge cells see the same environment as interior cells (etch/loading uniformity).
4. **Well taps & substrate ties** every N cells (per PDK latch-up rules — typically ≤ 10–20 µm spacing); **guard rings** around the full array.
5. **Q/QB symmetry** — matched routing lengths/capacitances to both storage nodes; RBL routed centrally in the column pitch.
6. Keep **RD/RA in the read-port section** of the cell (separate from storage core) so read-port resizing does not disturb the matched core pair.

## 2. Periphery layout

| Block | Guideline |
|---|---|
| Sense amps (1 per column) | Common-centroid matched pair + dummies; away from digital noise; shielded RBL inputs |
| Write drivers | Sized for full column RC; placed adjacent to bitline ends |
| Precharge devices | PMOS header over RBL per column; matched across columns |
| Row drivers (WL/RWL) | Tapered drivers; WL/RWL RC budget from Step 5 sims |
| Decoupling caps | MOSCAP/fill caps at array corners and along rails |

## 3. Verification checklist (Analog Steps 8–9)

```
[ ] DRC clean (Calibre/PVS/Assura) — density, antenna, latch-up
[ ] LVS clean — layout == analog/sram_8t_cell.sp + periphery schematics
[ ] PEX extracted (Quantus/StarRC) -> DSPF baked into post-layout Spectre sim
[ ] Post-layout: SNM, write time, read ΔRBL, leakage re-measured vs pre-layout
[ ] PVT + Monte Carlo re-run post-layout (worst corner must still meet docs/01 §4)
[ ] Macro exported: GDS + LEF abstract + liberty/timing model
[ ] KLayout visual check: schematic vs layout overlay spot-check
```

## 4. Typical 180nm cell metrics (report targets — replace with your measured values)

| Metric | 6T reference | 8T (this project) |
|---|---|---|
| Cell area | ~3 µm² (ref 1.0×) | ~4–4.5 µm² (~1.4×) |
| Read disturb | Possible (SNM degrades) | None by construction |
| RBL tracks per column | 2 (BL/BLB shared) | 3 (WBL/WBLB + RBL) |

Record your actual DRC-clean layout area/height/width in report §6.
