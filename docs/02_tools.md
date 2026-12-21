# 02 — Tools Required

Every tool, what it does, and **exactly where it is used** in the analog/digital flows. Starred (★) tools are the minimum viable set for this project; the rest are production-grade upgrades.

## 1. Tool table

| Tool | Vendor / type | Used in | Purpose in this project | Stage |
|---|---|---|---|---|
| ★ Cadence Virtuoso Schematic / Layout Editor | Cadence | Analog | Draw 8T cell, sense amp, write driver schematics; custom layout, DRC/LVS | Analog steps 2, 7, 8 |
| ★ Cadence Spectre (+ Virtuoso ADE) | Cadence | Analog | Pre-/post-layout DC, transient, AC, noise, Monte-Carlo, PVT sweeps | Analog steps 3–6, 9 |
| ★ Cadence Calibre (or Assura/PVS) | Mentor/Cadence | Analog+Digital | DRC, LVS, PEX (parasitic extraction) | Analog step 8; Digital step 9 |
| ★ Verilog simulator — Xcelium / VCS / Verilator / Icarus | Cadence/Synopsys/open | Digital | RTL functional sim of array + periphery | Digital steps 1–3 |
| ★ Logic synthesis — Genus (Cadence) / Design Compiler (Synopsys) / Yosys (open) | — | Digital | RTL → gate-level netlist, timing/area/power optimisation | Digital step 4 |
| ★ Static timing analysis — Tempus / PrimeTime / OpenSTA | — | Digital | Setup/hold closure at all corners | Digital step 5 |
| ★ Place & Route — Innovus (Cadence) / ICC2 (Synopsys) / OpenROAD (open) | — | Digital | Floorplan, placement, CTS, routing → GDS | Digital step 6 |
| Cadence Voltus / PrimePower | Cadence/Synopsys | Both | Dynamic + leakage power analysis, IR-drop | Analog 6, Digital 7 |
| Cadence Quantus (StarRC) | Cadence | Analog | Post-layout parasitic RC extraction for Spectre | Analog step 8 |
| Cadence Liberate / Liberty Characterisation | Cadence | Digital | Liberty/timing-model generation if standard-cell/power work needed | Digital 4 (optional) |
| Formal verification — JasperGold / VC Formal (+ Conformal equivalence vs synthesis) | Cadence/Synopsys | Digital | Prove RTL ≡ synthesised netlist ≡ routed GDS | Digital 3, 7 |
| DFT — Tessent / TetraMAX | Mentor/Synopsys | Digital | Scan insertion, MBIST for SRAM array | Digital 8 |
| LTspice / ngspice (open) | Analog Devices / open | Analog (learning) | Quick cell-level SNM/transient checks outside Cadence | Analog 3 (pre-lab) |
| KLayout (open) | — | Both | GDS viewing, layout check without Virtuoso licence | Verification |
| Python 3 (+ NumPy/SciPy/Matplotlib) | Open | Both | SNM butterfly calculation, sizing sweeps, result plotting — `verification/` | Throughout |
| LaTeX (TeX Live / Overleaf) | — | Report | Final PDF report from `report/8T_SRAM_Report.tex` | Documentation |

## 2. Minimum set by lab access

| Access level | You have | Project path |
|---|---|---|
| **A — Full Cadence lab** | Virtuoso + Spectre + Calibre + Genus/Innovus | Follow `03` and `04` exactly as written |
| **B — Cadence analog only** | Virtuoso + Spectre | Analog flow complete; digital RTL verified with Xcelium/Verilator only (no P&R) — still a complete report project |
| **C — No EDA licence** | Python + ngspice + Icarus/Yosys/OpenROAD | Use `analog/*.sp` in ngspice, `digital/*.v` in Icarus, `verification/*.py` for SNM; flows in `03/04` describe where each commercial tool would sit |

## 3. Tool-to-flow-step map (quick reference)

```
ANALOG:  Virtuoso schematic ──► Spectre/ADE ──► Virtuoso layout ──► Calibre DRC/LVS/PEX ──► Spectre (post-layout)
DIGITAL: Verilator/Xcelium ──► Genus/DC ──► Tempus/PT ──► Innovus ──► Conformal/Jasper ──► Voltus
SHARED:  Calibre (sign-off DRC/LVS)  •  KLayout (GDS inspect)  •  Python (analysis plots)
```

## 4. Versions / PDK note

Record the exact versions you use in the report Appendix:
`Virtuoso x.y, Spectre x.y, PDK <name/version>, Calibre x.y` — examiners routinely ask this. Template in `report/8T_SRAM_Report.md` Appendix A.
