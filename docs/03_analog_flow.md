# 03 — Analog Flow (Step-by-Step)

Custom analog/mixed-signal design of the **8T cell + sense amplifier + write driver**. This is a *hard IP* flow — every transistor is drawn and sized by hand in Virtuoso. Follow the steps in order; do not skip verification gates (marked ✓).

> **Entry condition:** `docs/01_specifications.md` finalised (technology, VDD, sizing targets).
> **Exit condition:** DRC/LVS-clean layout with post-layout Spectre results meeting §4 acceptance criteria in `01_specifications.md`, exported as a hard macro (LEF/GDS + Liberty abstract) for the digital top level.

---

## Step 1 — Specification & sizing plan
1. Freeze specs (`01_specifications.md` §3–4).
2. First-pass sizing from ratio rules:
   - `PR = PU/AX ≤ 0.7` (write wins over pull-up)
   - `CR = PD/AX ≥ 1.33` (hold stability)
   - `W_RD ≥ 2 × W_RA` (read discharge)
   - Baseline numbers: PU 0.18/0.18, PD 0.36/0.18, AX 0.27/0.18, RA 0.18/0.18, RD 0.36/0.18 (µm).
3. Estimate: HSENM, WTV, read time, leakage — record in sizing spreadsheet (or `verification/sizing_sweep.py`).

## Step 2 — Schematic capture (Cadence Virtuoso)
1. Create library/cell `sram_8t_cell` (schematic view). Place 8 transistors per `docs/05_schematics.md` + `schematics/sram_8t_cell.svg`.
2. Pins: `VDD, VSS, WL, WBL, WBLB, RWL, RBL_O` (internal node `Q/QB` — keep as test points, not top pins).
3. Same for `sense_amp` (cross-coupled latch type) and `write_driver` cells.
4. Wire exactly to netlist in `analog/sram_8t_cell.sp` — use it as the golden reference; every Virtuoso schematic must LVS-match it.
5. Run **Check & Save** (no dangling nets, no unconnected pins). ✓

## Step 3 — Pre-layout simulation (Spectre / ADE-L)
Build testbenches in ADE (or use `analog/tb_read_write.sp`, `analog/tb_snm.sp`):

| Analysis | Setup | What you verify |
|---|---|---|
| DC / operating point | Hold state, WL=RWL=0 | Node voltages Q/QB = full rail; no leakage path RBL→Q |
| DC sweep (VTC) | Sweep VBL or input of one inverter, plot both VTCs | Butterfly curves → HSENM, RSNM (see Step 4) |
| Transient — write | Precharge WBL/WBLB, pulse WL, drive data | Correct flip, write time, WTV |
| Transient — read | Precharge RBL, pulse RWL | ΔRBL ≥100 mV when Q=1; RBL unchanged when Q=0; **Q undisturbed** |
| Transient — hold | Idle 10 ns | Q/QB stable (no drift/leakage upset) |
| AC / noise (optional) | Small-signal at bias | Sense-amp gain/offset sanity |
| DC leakage | WL=RWL=0, measure I(VDD) | Per-cell standby leakage |

**Gate ✓:** write flips, read disturbs nothing, hold is stable — at TT/1.8 V/27 °C before proceeding.

## Step 4 — Stability & margin analysis
1. **SNM (butterfly):** plot VTC of inverter-1 vs mirrored VTC of inverter-2; largest inscribed square = SNM. Record HSENM and RSNM for **both 6T (reference) and 8T** — this is your headline improvement plot (`python3 verification/snm_calculator.py` reproduces the method).
2. **Write margin:** sweep WBL differential / pulse width until write just fails → WTV.
3. **Read margin:** minimum RWL pulse width / ΔRBL vs time.
4. Re-size if any margin < spec (`01` §4). Re-run Step 3. Iterate 2–3 times — this loop *is* the analog design.

## Step 5 — Periphery design (analog blocks)
1. **Sense amplifier:** cross-coupled latch, precharge + evaluate phases; offset <30 mV (Monte Carlo), decision time <200 ps. Size for minimum offset, not speed.
2. **Write driver:** full-swing tri-state drivers for WBL/WBLB, sized for bitline capacitance of the full column (256 cells).
3. **Precharge circuit:** PMOS precharge of RBL to VDD on read cycles.
4. **Column mux / decoder drivers:** WL/RWL drivers sized for row RC.
5. Simulate each block standalone, then as `column_slice` (cell + SA + WD). ✓

## Step 6 — PVT corners & Monte Carlo (pre-layout)
1. **PVT:** TT/FF/SS/FS/SF × VDD {1.62, 1.8, 1.98} × T {−40, 27, 125}. All §4 functional tests must pass; record worst-case SNM/WTV/read-time.
2. **Monte Carlo:** 1000+ trials, mismatch + process variation (Spectre `montecarlo` / `yield` analysis, or parametric sweep). Extract σ(SNM), σ(WTV), failure count at VDDmin.
3. **Power:** average + peak current per operation (Voltus/Spectre `info`); leakage per bit.
4. **Gate ✓:** worst-corner margins ≥ spec; Monte-Carlo yield reported. If fail → back to Step 4 sizing.

## Step 7 — Layout (Virtuoso Layout Editor)
Follow `layout/layout_guidelines.md`. Key rules for SRAM:
1. **Bitcell layout first** — compact, abutable on all 4 sides (tiles into the array). Common-drain/source sharing, dummy devices at array edges.
2. Symmetry: Q/QB paths matched; RBL track aligned column-wise; WL/RWL horizontal tracks.
3. **Matching devices** (sense-amp pair) common-centroid with dummies.
4. Tap cells / well ties every N cells per PDK reliability rules; guard rings around array.
5. Route VDD/VSS rails, WBL/WBLB/RBL columns; decouple caps at array periphery.
6. Place `column_slice` + row drivers around the tiled array.

## Step 8 — Physical verification & extraction
1. **DRC** (Calibre/Assura/PVS): density, spacing, antenna, latch-up rules — zero errors. ✓
2. **LVS:** layout vs schematic netlists must match exactly (device W/L, connectivity). ✓
3. **PEX:** extract parasitic R/C (Quantus/StarRC/Calibre xRC) → DSPF/SPEF.
4. **ERC / antenna / ESD** checks per PDK.

## Step 9 — Post-layout simulation & sign-off
1. Re-run **all** Step 3–6 analyses on the extracted (PEX) netlist in Spectre.
2. Compare pre- vs post-layout: SNM, write/read time, leakage — tabulate deltas (report §7).
3. If degradation breaks spec → layout fix (wider RBL, shorter WL, larger drivers) → Step 7 loop.
4. **Sign-off gate ✓:** DRC clean, LVS clean, post-layout PVT+MC pass.
5. Export hard macro: GDSII (cell + periphery), LEF abstract (pins, blockage), liberty/timing-power model for digital integration (`04` Step 2).

## Analog flow checklist (tick off in order)

```
[ ] 1 Spec + sizing ratios        [ ] 6 PVT + Monte Carlo (pre-layout)
[ ] 2 Virtuoso schematic + Check&Save  [ ] 7 Layout (abutable bitcell)
[ ] 3 Spectre pre-layout sims     [ ] 8 DRC / LVS / PEX clean
[ ] 4 SNM / WTV / read margin     [ ] 9 Post-layout sim + macro export
[ ] 5 Sense amp + write driver
```

**Common viva traps:** why RD > RA · why read SNM = hold SNM in 8T · what happens if RWL floats · why cell must tile abutably. Answers in report §5 & `05_schematics.md`.
