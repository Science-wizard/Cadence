# 05 — Schematics: 8T SRAM Cell & Array

> Diagram files: `schematics/sram_8t_cell.svg` (cell), `schematics/sram_8t_array.svg` (array + periphery). This document is the text/netlist twin — both must match exactly.

---

## 1. 8T cell topology (the schematic you draw in Virtuoso)

### 1.1 ASCII schematic

```
                      VDD ──────────────┬──────────────┬──────────────
                                        │              │
                                     ┌──┴──┐        ┌──┴──┐
                                     │ PU1 │ PMOS   │ PU0 │ PMOS
                                     └──┬──┘        └──┬──┘
                              QB ───────┤              ├─────── Q
                                        │              │
  WBLB ───┤AX1              Q ──────────┤ PD1    QB ───┤ PD0
          ├─NMOS                      └──┬──┘        └──┬──┘
  WL  ────┤gate AX1                     │              │
          │                        VSS──┴──────────────┴──VSS
  WBL  ───┤AX0
          ├─NMOS          Read port (decoupled, single-ended):
  WL  ────┤gate AX0                      RBL ──┬──drain RA
                                          ┌───┴───┐
                             RWL ──gate──►│  RA   │ NMOS read access
                                          └──┬────┘
                                          node X = drain RD
                                          ┌──┴────┐          Q ──gate──► RD
                             Q ──gate─────►│  RD   │ NMOS read driver
                                          └──┬────┘
                                        VSS──┴────────────────
```

Cleaner logical form (use this when drawing in Virtuoso — same circuit):

```
                 VDD
                  |        |
                PU0        PU1          PU = PMOS pull-up
                  |        |
        WBL--AX0--Q        QB--AX1--WBLB   AX = NMOS access (gate WL)
                  |        |
                PD0        PD1          PD = NMOS pull-down
                  |        |
                 VSS       VSS
        Q ----gate----> RD             RD = NMOS read driver (drain→X, source→VSS)
        RBL --drain--> RA --source--> X   RA = NMOS read access (gate RWL)
```

### 1.2 Pin list

| Pin | Dir | Description |
|---|---|---|
| `VDD` | power | +1.8 V supply (storage core pull-ups) |
| `VSS` | power | Ground (pull-downs + read driver) |
| `WL` | in | Write wordline — gates AX0/AX1 |
| `WBL` | in | Write bitline (to AX0) |
| `WBLB` | in | Write bitline-bar (to AX1) |
| `RWL` | in | Read wordline — gates RA |
| `RBL` | out (analogue) | Read bitline — precharged to VDD, discharges via RA→RD when Q=1; sensed by sense amp |
| `Q`, `QB` | internal | Stored node pair (cross-coupled inverter outputs) — test points in schematic, not array top pins |

### 1.3 Transistor list & sizing (180nm baseline)

| Device | Type | Gate | Drain | Source | W/L (µm) |
|---|---|---|---|---|---|
| PU0 | PMOS | QB | Q | VDD | 0.18 / 0.18 |
| PU1 | PMOS | Q | QB | VDD | 0.18 / 0.18 |
| PD0 | NMOS | QB | Q | VSS | 0.36 / 0.18 |
| PD1 | NMOS | Q | QB | VSS | 0.36 / 0.18 |
| AX0 | NMOS | WL | WBL | Q | 0.27 / 0.18 |
| AX1 | NMOS | WL | WBLB | QB | 0.27 / 0.18 |
| RA | NMOS | RWL | RBL | X | 0.18 / 0.18 |
| RD | NMOS | Q | X | VSS | 0.36 / 0.18 |

Cross-coupled pair: PU0+PD0 = inverter-1 (input QB, output Q); PU1+PD1 = inverter-2 (input Q, output QB). Q feeds QB-inverter gate **and** RD gate — this single connection is the whole read-port coupling, and it is *gate-only* (no DC current path into the storage nodes during read).

### 1.4 Operation (one paragraph each — viva-ready)

- **Hold:** WL=RWL=0. Cross-coupled inverters latch Q/QB at full rails. No path from RBL to Q.
- **Write:** Pre-drive WBL/WBLB to the desired Q/QB (differential), pulse WL=1. AX0/AX1 overpower PU0/PU1, cell flips; WL↓ latches the new state.
- **Read:** Precharge RBL=VDD, pulse RWL=1. If Q=1: RD on → RBL discharges through RA+RD → sense amp detects ΔRBL. If Q=0: RD off → RBL stays high. **Q is never connected to RBL, so it cannot be disturbed** — read SNM ≡ hold SNM.

### 1.5 Why 8T beats 6T (schematic-level reason)

In 6T, read current flows `BL → AX → Q-node → PD → GND` — the read actively pulls Q down and can flip the cell. In 8T that path does not exist: read current flows `RBL → RA → RD → GND` and touches Q only through RD's gate capacitance. Sizing of read (RD/RA) is therefore independent of write sizing (AX/PU).

---

## 2. Array schematic (block level)

See `schematics/sram_8t_array.svg`. Structure per `digital/sram_8t_array.v`:

```
Rows (wordlines):   WL[63:0]  RWL[63:0]      <- row decoder (one-hot)
Columns (bitlines): WBL/WBLB[15:0] (write), RBL[15:0] (read)
Per column:         write driver | 8T cells (column) | precharge | sense amp | column mux
Periphery (digital): address reg, FSM controller (precharge/access/sense),
                     data-in register, data-out register
```

| Block | Analog/Digital | Schematic file / RTL module |
|---|---|---|
| 8T bitcell | Analog (custom) | `analog/sram_8t_cell.sp` / `sram_8t_cell` |
| Cross-coupled core | Analog | inside bitcell |
| Sense amplifier | Analog (custom block) | `docs/03` Step 5 |
| Write driver | Analog/digital boundary | `docs/03` Step 5 |
| Precharge | Analog | `docs/03` Step 5 |
| Row decoder | Digital (synthesised) | `row_decoder` in `digital/sram_8t_array.v` |
| Column mux | Digital | `column_mux` |
| Controller FSM | Digital | `sram_controller` |

## 3. Drawing checklist (Virtuoso)

```
[ ] 8 transistors placed per §1.3 table (type, terminal order correct)
[ ] PU sources -> VDD, PD+RD sources -> VSS (no swapped PMOS source/drain)
[ ] AX gates tied together = WL; RA gate = RWL; RD gate = Q only
[ ] Q/QB cross-coupling: PU0/PD0 gates = QB, PU1/PD1 gates = Q
[ ] No direct connection RBL<->Q/QB anywhere
[ ] Pins named exactly: VDD VSS WL WBL WBLB RWL RBL
[ ] Check & Save clean; LVS vs analog/sram_8t_cell.sp
```
