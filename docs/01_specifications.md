# 01 — Specifications: Existing Spec → Improved Spec

This is the **contract** for the project. §2 is the existing (6T / current) specification you asked to improve. §3 is the improved 8T target. §4 is the acceptance checklist used in verification. **Replace any number with your lab's PDK value — the flow does not change.**

---

## 1. Design context

| Item | Value |
|---|---|
| Project title | 8-Transistor SRAM Cell |
| Cell type | 8T SRAM — 6T storage core + 2T decoupled read port |
| Technology (baseline) | CMOS 180nm (UMC180 / TSMC180), 1P6M |
| Supply | VDD = 1.8 V ±10% (1.62–1.98 V) |
| Operating temp | −40 °C to +125 °C |
| Array (reference design) | 256 rows × 32 bits = 8 Kbit (behavioural RTL models 64×16 for fast sim) |
| Process corners | TT, FF, SS, FS, SF |

## 2. Existing specification (6T SRAM — baseline to improve)

| # | Parameter | Existing spec / known limit | Why it is a problem |
|---|---|---|---|
| E1 | Cell topology | 6T: 2 PU + 2 PD + 2 AX, single bitline pair for R/W | Read access shares storage nodes Q/QB |
| E2 | Read stability | RSNM ≈ 60–65% of hold SNM; cell ratio CR = PD/AX must be ≥1.5 | Read disturb / upset at low VDD, high leakage corners |
| E3 | Minimum VDD (functional) | ~1.0–1.2 V at 180nm (read-limited) | Blocks low-power / near-threshold operation |
| E4 | Read delay | RBL swing limited by AX strength; ~150–250 ps (TT, 180nm) | Must over-size PD vs AX → hurts write margin |
| E5 | Write margin | WTV ≈ 200–300 mV; write fights PU | Needs AX > PU, conflicts with E2 sizing |
| E6 | Hold SNM | ~350–450 mV at 1.8 V TT | Degrades with VDD scaling and global variation |
| E7 | Leakage (standby, per cell) | ~10–100 nA/µm effective (process dependent) | Both WBL/WBLB + RBL paths leak |
| E8 | Sizing conflict | CR ≥1.5 (read) vs PR = PU/AX ≤0.5 (write) — one AX size must satisfy both | Fundamental 6T trade-off, cannot optimise both |
| E9 | Area | Reference 1.0× (≈ 2.5–3.5 µm² at 180nm, layout dependent) | — |
| E10 | Variability | Monte-Carlo read failures appear below ~10σ margin targets at low VDD | Yield risk |

## 3. Improved specification (8T SRAM — this project)

| # | Parameter | Improved target spec | How 8T achieves it |
|---|---|---|---|
| I1 | Cell topology | 8T: 2 PU + 2 PD + 2 AX (write port) + RA + RD (read port, single-ended RBL) | Read path galvanically decoupled from Q/QB |
| I2 | Read stability | Read SNM = Hold SNM (no degradation during read); **RSNM ≥ 0.95 × HSENM** | Read current flows RBL→RA→RD→GND, never through Q/QB nodes |
| I3 | Minimum VDD | **≥100–200 mV lower functional VDDmin** vs 6T at same yield (target ~0.85–1.0 V at 180nm, corner-dependent) | Read upset mechanism eliminated; write/hold set the limit |
| I4 | Read delay | **≥30% faster** RBL discharge vs sized-for-read 6T at same area budget; target <120 ps to 100 mV swing (TT) | RD/RA sized independently of AX/PU/PD ratios |
| I5 | Write margin | WTV ≥ 250 mV TT at 1.62 V; write time to 90% flip <300 ps | AX/PU ratio optimised without read constraint |
| I6 | Hold SNM | ≥350 mV at 1.8 V TT, ≥200 mV at VDDmin | Cross-coupled inverters sized for hold; same as 6T core but now not compromised |
| I7 | Leakage | Standby leakage ≤ 6T baseline per bit when RWL/WL gated low; sleep-header option documented (target ≥5× reduction with power gating) | RBL precharge only on read; optional virtual-GND sleep device on storage core |
| I8 | Sizing freedom | Independent ratios: CR_write = PD/AX and PR = PU/AX for write; RD/RA ratio for read speed — **conflict E8 removed** | Separate ports = separate ratio constraints |
| I9 | Area | ≤1.5× 6T cell area (accepted overhead, quantified in layout §) | +2 transistors + RBL track |
| I10 | Reliability | No read-induced upset in 10k Monte-Carlo trials at VDDmin, all corners (σ target ≥5σ for RSNM/WTV) | Decoupled read + separate sizing |

### Transistor sizing (baseline, 180nm, unit = minimum W/L)

| Device | Role | W/L (µm) | Ratio rationale |
|---|---|---|---|
| PU0, PU1 (PMOS) | Pull-up | 0.18 / 0.18 (1×) | Weak enough to write over: PR = PU/AX ≈ 0.67 |
| PD0, PD1 (NMOS) | Pull-down | 0.36 / 0.18 (2×) | Strong hold + write assist |
| AX0, AX1 (NMOS) | Write access | 0.27 / 0.18 (1.5×) | Write-through without destroying hold SNM |
| RA (NMOS) | Read access | 0.18 / 0.18 (1×) | Series read stack, RWL-gated |
| RD (NMOS) | Read driver | 0.36 / 0.18 (2×) | Fast RBL discharge when Q=1 |
| Row decode / WL driver | — | sized for WL slew per §03 step 4 | — |
| Sense amplifier | — | offset <30 mV, decision <200 ps | See analog flow step 5 |
| Write driver | — | full-swing WBL/WBLB, <300 ps settle | See analog flow step 5 |

> **Rule that must never be broken:** in the 8T read port, **RD must be stronger than RA** (W_RD ≥ 2×W_RA at same L) so RBL discharges decisively when the cell stores '1', and RA/RD are in **series only** — the read port must never connect to Q/QB except through RD's gate.

## 4. Acceptance criteria (pass/fail — used in `verification/` and report §7)

| Test | Condition | Pass criterion |
|---|---|---|
| DC hold | VDD sweep 0.7–1.98 V | HSENM >250 mV @1.8 V TT; >150 mV @VDDmin |
| Read disturb | RWL pulse ×1000, Q=0 and Q=1 | Q/QB unchanged (ΔV <10 mV) |
| Write | WBL pattern `00/11/01/10`, all corners | Cell flips <300 ps TT, <600 ps SS/low-VDD |
| Read | Precharge RBL, assert RWL | ΔRBL ≥100 mV in <150 ps TT when stored=1; <10 mV when stored=0 |
| SNM butterfly | VTC sweep both inverters | RSNM(8T) ≥0.95×HSNM; report both for 6T vs 8T |
| PVT | 5 corners × 3 VDD × 3 temp | All functional tests pass at TT/FF/SS; no latch-up/overstress |
| Monte Carlo | 1000–10000 mismatch+process trials | σ(SNM), σ(WTV) reported; yield ≥99.99% at VDDmin (target) |
| Leakage | Standby, WL=RWL=0 | Per-bit leakage reported TT/FF; sleep-mode improvement quantified if implemented |
| Digital RTL | `digital/tb_sram_8t.v` | All read/write patterns pass; no X-propagation |
| Layout | DRC + LVS clean | Zero DRC errors, LVS matched to schematic |

## 5. What to change if your specs differ

1. Update §1 technology/VDD/array → update sizing table §3.
2. Update §4 numbers → re-run `verification/sizing_sweep.py`.
3. Note the change in the report (§2.3 "Specification revision history").
Everything else — flows, schematics, RTL architecture — remains valid.
