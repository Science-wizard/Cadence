* ============================================================================
* 8T SRAM CELL — SPICE / Spectre netlist (golden reference)
* ----------------------------------------------------------------------------
* Technology : generic CMOS 180nm level-1 placeholder models below.
*              In Cadence Virtuoso, replace .MODEL lines with the PDK models
*              (e.g. .include "models.180nm" / tt_model) and the W/L values
*              with the sized values from docs/05_schematics.md section 1.3.
* Terminals  : VDD VSS WL WBL WBLB RWL RBL   (Q QB internal, exposed for TB)
* Devices    : PU0 PU1 (PMOS pull-up) | PD0 PD1 (NMOS pull-down)
*              AX0 AX1 (NMOS write access) | RA (NMOS read access)
*              RD (NMOS read driver, gate = Q)
* ============================================================================
.SUBCKT sram_8t_cell VDD VSS WL WBL WBLB RWL RBL Q QB
* --- Storage core: inverter-1 (in=QB, out=Q) -------------------------------
MPU0 Q  QB  VDD VDD pmos W=0.18u L=0.18u
MPD0 Q  QB  VSS VSS nmos W=0.36u L=0.18u
* --- Storage core: inverter-2 (in=Q, out=QB) -------------------------------
MPU1 QB Q   VDD VDD pmos W=0.18u L=0.18u
MPD1 QB Q   VSS VSS nmos W=0.36u L=0.18u
* --- Write access (WL-gated) ------------------------------------------------
MAX0 Q  WL  WBL WBL nmos W=0.27u L=0.18u
MAX1 QB WL  WBLB WBLB nmos W=0.27u L=0.18u
* --- Decoupled read port (RWL-gated RA in series with RD, gate=Q) ----------
MRA  RBL RWL X   X   nmos W=0.18u L=0.18u
MRD  X   Q   VSS VSS nmos W=0.36u L=0.18u
.ENDS sram_8t_cell

* --- Generic 180nm placeholder models (replace with PDK in Virtuoso) -------
.MODEL nmos NMOS (LEVEL=1 VTO=0.45 KP=180u LAMBDA=0.08 CGSO=0.5n CGDO=0.5n)
.MODEL pmos PMOS (LEVEL=1 VTO=-0.45 KP=-60u LAMBDA=0.08 CGSO=0.5n CGDO=0.5n)

* --- 6T reference cell (for 6T-vs-8T SNM/leakage comparison in report) -----
* Same core + AX devices, NO read port: read shares WBL/WBLB via AX.
.SUBCKT sram_6t_cell VDD VSS WL WBL WBLB Q QB
MPU0 Q  QB  VDD VDD pmos W=0.18u L=0.18u
MPD0 Q  QB  VSS VSS nmos W=0.36u L=0.18u
MPU1 QB Q   VDD VDD pmos W=0.18u L=0.18u
MPD1 QB Q   VSS VSS nmos W=0.36u L=0.18u
MAX0 Q  WL  WBL WBL nmos W=0.27u L=0.18u
MAX1 QB WL  WBLB WBLB nmos W=0.27u L=0.18u
.ENDS sram_6t_cell
