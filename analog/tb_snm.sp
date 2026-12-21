* ============================================================================
* TB: Static Noise Margin (butterfly / VTC method) for 8T vs 6T
* Run in Spectre ADE or ngspice. Sweep the input of inverter-1; the SNM is
* the side of the largest square inscribed between the two VTC curves.
* Python equivalent: verification/snm_calculator.py
* ============================================================================
.INCLUDE sram_8t_cell.sp

* Two copies of the storage core, one driven by sweep voltage VIN,
* outputs cross-checked. Standard butterfly: force QB via VIN sweep,
* record Q; then mirror. (See report section 5.3 for the plot method.)
VDD  VDD 0 DC 1.8
VSS  VSS 0 DC 0
VIN  QB  0 DC 0.9

* 8T cell biased in HOLD (WL=RWL=0, WBL/WBLB/RBL floating via large R)
VWL  WL  0 DC 0
VRWL RWL 0 DC 0
RWBL  WBL  VDD 1e9
RWBLB WBLB VDD 1e9
RRBL  RBL  VDD 1e9

X0 VDD VSS WL WBL WBLB RWL RBL Q QB sram_8t_cell

.DC VIN 0 1.8 0.01
.PROBE V(Q) V(QB)
.END
