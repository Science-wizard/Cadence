* ============================================================================
* TB: 8T cell write / read / hold (transient)
* Run: Spectre (Virtuoso ADE: import this) or ngspice: ngspice tb_read_write.sp
* Sequence: write '1' -> hold -> read (RBL discharges) -> write '0' ->
*           hold -> read (RBL stays high, Q undisturbed)
* ============================================================================
.INCLUDE sram_8t_cell.sp
VDD  VDD 0 DC 1.8
VSS  VSS 0 DC 0

* Write wordline: pulses at 20ns and 80ns
VWL  WL  0 PULSE(0 1.8 20n 0.5n 0.5n 10n 60n)
* Read wordline: pulses at 45ns (after write-1) and 105ns (after write-0)
VRWL RWL 0 PULSE(0 1.8 45n 0.5n 0.5n 10n 60n)

* Write bitlines: data=1 (WBL=1.8,WBLB=0) for first write,
*                 data=0 (WBL=0,  WBLB=1.8) for second write (after 70ns)
VWBL  WBL  0 PWL(0 1.8 70n 1.8 70.5n 0 200n)
VWBLB WBLB 0 PWL(0 0   70n 0   70.5n 1.8 200n)

* Read bitline: precharged to VDD through a large PMOS-like resistor
* (replace with real precharge device in Virtuoso periphery)
RPRE RBL VDD 10k
CBL  RBL 0 50f

X0 VDD VSS WL WBL WBLB RWL RBL Q QB sram_8t_cell

.TRAN 0.1n 200n
.PROBE V(Q) V(QB) V(WL) V(RWL) V(RBL) V(WBL) V(WBLB)
.END
