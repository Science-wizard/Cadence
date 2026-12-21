# 04 — Digital Flow (Step-by-Step)

RTL-to-GDS design of the **synthesizable periphery** (row decoder, column mux, control FSM, IO registers) around the analog 8T array hard macro. The bitcells themselves are **never** synthesised — they enter as a hard macro from the analog flow (`03` Step 9).

> **Entry condition:** analog macro LEF/GDS + timing/power model available (or black-box stub for early RTL work — `digital/sram_8t_array.v` already models this).
> **Exit condition:** GDS with DRC/LVS clean, STA closed at all corners, formal equivalence proven RTL≡netlist≡GDS.

---

## Step 1 — RTL design (Verilog/SystemVerilog)
Files: `digital/sram_8t_array.v` (array + decoder + mux + controller), `digital/tb_sram_8t.v` (testbench).

Architecture:
```
              ┌─────────────────────────────────────────┐
  addr ─────► │ Row decoder (RWL/WL one-hot)            │
  din  ─────► │ Write drivers ──► WBL/WBLB ──► 8T array │
  we,read ──► │ Controller FSM: idle→precharge→access→  │
              │               sense→latch               │
  dout ◄───── │ Sense amp + column mux ◄── RBL          │
              └─────────────────────────────────────────┘
```
1. Write synthesizable RTL only (no `#delay`, no initial blocks in the DUT; clocked FSM output registers).
2. Model the 8T cell behaviourally in RTL (cross-coupled latch semantics: read never modifies stored bit) — synthesis will later replace the array with the hard macro; keep the behavioural array in a `ifdef BEHAVIOURAL` branch for simulation.

## Step 2 — RTL verification (simulation + lint)
1. **Lint:** SpyGlass / Verilator `--lint-only` — zero errors/warnings (width, latch inference, undriven nets).
2. **Functional sim:** Xcelium/VCS/Verilator/Icarus:
   ```bash
   iverilog -o sim.vvp digital/sram_8t_array.v digital/tb_sram_8t.v && vvp sim.vvp
   ```
   Testbench covers: write/read-back all patterns, back-to-back accesses, simultaneous RWL/WL corner, reset recovery, unknown-address (X) handling.
3. **Gate ✓:** all patterns pass, no X-propagation on `dout`. ✓

## Step 3 — Formal verification (pre-synthesis)
1. CDC/RDC checks if multiple clocks (single-clock design → simple).
2. Property checks: read-after-write same address returns new data; write during read violates protocol (asserted in TB, proven with JasperGold/VC Formal if available). Optional but strong for viva/report.

## Step 4 — Logic synthesis
Tool: Genus / Design Compiler / Yosys.
1. Technology library (`.lib`) from PDK standard cells.
2. Constraints: clock period (e.g. 2 ns @500 MHz), IO delays, max fanout, area/power budget.
3. Synthesise → gate-level netlist + reports (timing, area, power, clock-gating).
4. **Equivalence check:** RTL vs netlist (Conformal/Formal) — must be logically identical. ✓

## Step 5 — Static timing analysis (STA)
Tool: Tempus / PrimeTime / OpenSTA.
1. Multi-corner (TT/FF/SS × voltage × temp), include liberty of the analog macro.
2. Setup/hold closure with margin; fix violations: resize, restructure, pipeline control FSM.
3. **Gate ✓:** worst negative slack ≥ 0 at all corners. ✓

## Step 6 — Place & route (P&R)
Tool: Innovus / ICC2 / OpenROAD.
1. **Floorplan:** place analog SRAM macro(s), digital periphery standard-cell rows, IO pins, power rings/stripes.
2. **Macro placement:** the 8T array hard macro is placed/routed as a fixed block — routing channels around it.
3. **Placement → CTS** (clock tree for FSM registers) → **global + detail routing**.
4. **Power routing:** VDD/VSS grids, tap cells; IR-drop check (Voltus).
5. Fill/antenna fixes. Output GDSII. ✓ *(no DRC errors at this stage)*

## Step 7 — Post-route verification (sign-off)
1. **Formal equivalence:** synthesised netlist vs routed GDS netlist (LVS-backed). ✓
2. **Post-route STA** on extracted parasitics (SPEF) — must still close timing.
3. **Power analysis:** dynamic (activity from RTL sim) + leakage (Voltus/PrimePower); report µW/MHz and per-access energy.
4. **DFT** (see Step 8) inserted netlist re-verified.

## Step 8 — DFT & MBIST
1. **Scan insertion** (Tessent/TetraMAX) on FSM/IO registers — the SRAM array itself is **not** scanned (impossible); it is tested by **MBIST** (March C- algorithms: write/read/check all cells).
2. ATPG pattern generation + fault simulation; stuck-at coverage target ≥99% for digital logic.
3. MBIST controller shares the address/data ports in test mode.

## Step 9 — Sign-off checks (shared with analog)
1. **DRC** — Calibre/PVS, zero errors across top level (analog macro + digital).
2. **LVS** — GDS vs final netlists clean.
3. **ERC/antenna/latch-up** per PDK.
4. **KLayout** visual GDS inspection (open schematics/layouts side by side).

## Digital flow checklist

```
[ ] 1 RTL (sram_8t_array.v)        [ ] 6 Place & route -> GDS
[ ] 2 Lint + functional sim        [ ] 7 Formal equiv. + post-route STA/power
[ ] 3 Formal properties            [ ] 8 DFT scan + MBIST
[ ] 4 Synthesis + equivalence      [ ] 9 DRC/LVS sign-off
[ ] 5 STA closure (pre-P&R)
```

## Key difference from a pure-digital ASIC flow

| Pure digital | This memory project |
|---|---|
| All cells synthesised | Bitcells + sense amp = custom analog hard macro |
| Standard DRC/LVS only | + memory-specific checks (array rules, dummy devices, abutment) |
| Scan covers all flops | Array covered by MBIST, periphery by scan |
| One PDK library | std-cell lib + custom macro LEF/liberty/GDS |
