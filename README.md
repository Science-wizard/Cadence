<div align="center">

# ⚡ 8-Transistor SRAM — Cadence Project

### The SRAM cell that reads without ever disturbing the stored bit.

[![Live Demo](https://img.shields.io/badge/🌐_Live_Interactive_Demo-science--wizard.github.io%2FCadence-22d3ee?style=for-the-badge)](https://science-wizard.github.io/Cadence/)

**▶ [science-wizard.github.io/Cadence](https://science-wizard.github.io/Cadence/)** — press buttons, watch transistors switch, teach it on screen.

[![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-Active-34d399?style=flat-square)](https://science-wizard.github.io/Cadence/)
![Tech](https://img.shields.io/badge/CMOS-180nm_·_1.8V-blue?style=flat-square)
![Tools](https://img.shields.io/badge/Cadence-Virtuoso_·_Spectre_·_Calibre-purple?style=flat-square)
![Flows](https://img.shields.io/badge/Analog_%2B_Digital-RTL_to_GDS-orange?style=flat-square)

</div>

---

## 🌐 Live teaching site — what comes alive

The GitHub Pages site in [`docs/`](docs/index.html) is a **working simulator**, not screenshots:

| Lab | What you can do on screen |
|---|---|
| **🔬 Live Cell** | Write 1/0, hold, precharge, READ — 8 transistors glow as they conduct, Q/QB/RBL voltages update live, plain-English narration + a 10-second guided tour |
| **📈 Waveform** | Play/pause/scrub an animated WL→Q→RWL→RBL transient (write 1 → read → write 0 → read) with phase banner |
| **🦋 SNM Lab** | Drag V<sub>DD</sub> / cell-ratio / pull-up-ratio sliders — butterfly curve, inscribed square, and 6T-vs-8T read margins recompute live |
| **🧩 Array** | Clickable 8×8 memory: fill patterns, flip cells, read a row through sense amps |
| **⚙️ Flows & Specs** | Analog (9 steps) + digital (9 steps) Cadence flows, tool map, existing→improved spec tables, report links |

**Teach with it:** open the [live site](https://science-wizard.github.io/Cadence/), press **▶ Guided tour** in Lab 01, then scrub Lab 02 to the READ phases — Q stays flat while RBL discharges. That contrast *is* the 8T story.

---

## 💡 The idea in 30 seconds

A 6T SRAM cell uses the **same** access transistors for reading and writing — so read current flows through the stored node and can flip the bit. The **8T cell adds a decoupled read port** (RA + RD on a separate bitline `RBL`):

```
  Storage core (write/hold)          Read port (read-only)
  PU0 PU1   cross-coupled            RA (gate = RWL)
  PD0 PD1   latch  Q / QB            RD (gate = Q)
  AX0 AX1   (WL, WBL/WBLB)           RBL: precharge → discharge iff Q=1
```

Read current flows `RBL → RA → RD → GND` and touches `Q` only through RD's **gate**. Result: **read disturb is impossible by construction, read SNM = hold SNM, and read/write sizing become independent.**

### Improvements over the existing 6T specification

| Metric | Existing 6T | Improved 8T target |
|---|---|---|
| Read SNM | ~60–65% of hold SNM | **≥95% of hold (no read disturb)** |
| V<sub>DDmin</sub> | Read-limited ~1.0–1.2 V | **100–200 mV lower** |
| Read delay | 150–250 ps | **>30% faster (<120 ps to 100 mV)** |
| Write margin | Fights pull-up, shared sizing | **≥250 mV @1.62 V, flip <300 ps** |
| Leakage/bit | Baseline | **≤ baseline** (≥5× lower with sleep device) |
| Area | 1.0× | ~1.4× — the only cost |

Full spec + acceptance criteria → [`docs/01_specifications.md`](docs/01_specifications.md)

---

## 🗺️ The two flows

```
ANALOG FLOW (cell + sense amp + write driver — custom hard IP)
  Spec → Sizing → Virtuoso schematic → Spectre pre-layout sim → SNM/WTV/read margins
       → PVT + Monte Carlo → Layout → DRC/LVS → PEX → Post-layout sign-off → macro export
                                  │  hard-macro black box
DIGITAL FLOW (decoder, controller, IO — synthesizable soft IP)
  RTL (Verilog) → Lint/Sim → Synthesis → STA → Place & Route → Formal equivalence
              → DFT/MBIST → GDS ────────────────┘ top-level DRC/LVS
```

Step-by-step: [`docs/03_analog_flow.md`](docs/03_analog_flow.md) · [`docs/04_digital_flow.md`](docs/04_digital_flow.md) · Tools: [`docs/02_tools.md`](docs/02_tools.md)

---

## 📂 Repository map

```
Cadence/
├── README.md                    ← you are here
├── docs/                        ← GitHub Pages site (main / docs) + design docs
│   ├── index.html               ← 🌐 LIVE SITE: cell sim, waveform, SNM lab, array
│   ├── assets/                  ← style.css · app.js · favicon.svg
│   ├── 01_specifications.md     ← existing spec → improved spec
│   ├── 02_tools.md              ← Cadence + open tool map per flow step
│   ├── 03_analog_flow.md        ← 9-step analog flow (Virtuoso → Spectre → Calibre)
│   ├── 04_digital_flow.md       ← 9-step digital flow (RTL → GDS)
│   └── 05_schematics.md         ← pin list, sizing, schematic walkthrough
├── schematics/                  ← sram_8t_cell.svg · sram_8t_array.svg
├── analog/                      ← sram_8t_cell.sp + Spectre/ngspice testbenches
├── digital/                     ← sram_8t_array.v + tb_sram_8t.v (Verilog RTL)
├── verification/                ← snm_calculator.py · sizing_sweep.py
├── layout/                      ← layout_guidelines.md (abutment, DRC/LVS/PEX)
├── report/                      ← 8T_SRAM_Report.md (+ .tex for PDF submission)
└── Makefile                     ← make verify · sim-verilog · serve
```

---

## 🚀 Run it

```bash
# 🌐 The live site locally (same page GitHub Pages serves)
make serve                      # → http://localhost:8000

# 🐍 Verification maths — no EDA licence needed
make verify                     # SNM calculator + sizing sweep

# 💻 RTL functional simulation (needs Icarus Verilog)
make sim-verilog                # → PASS: all 8T SRAM functional tests passed

# ⚡ Analog: import analog/sram_8t_cell.sp + tb_read_write.sp / tb_snm.sp
#    into Cadence Virtuoso / Spectre ADE (or ngspice), swap in your PDK models
make sim-spice                  # ngspice, if installed
```

### Baseline technology
CMOS **180 nm** (UMC180/TSMC180), V<sub>DD</sub> **1.8 V ±10%**, −40…125 °C · Sizing: PU 0.18/0.18, PD 0.36/0.18, AX 0.27/0.18, RA 0.18/0.18, RD 0.36/0.18 µm. Other PDKs (45/65 nm, Sky130) change only the sizing table — flows and site stay identical.

---

## 📄 Report

Complete report: [`report/8T_SRAM_Report.md`](report/8T_SRAM_Report.md) (Markdown) and [`report/8T_SRAM_Report.tex`](report/8T_SRAM_Report.tex) (LaTeX → PDF). Fill measured Spectre/Calibre numbers into §7 before submission.

<div align="center">

**Built to be taught from a screen** — [▶ open the live simulations](https://science-wizard.github.io/Cadence/)

</div>
