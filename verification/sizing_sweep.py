#!/usr/bin/env python3
"""
Transistor sizing sweep — cell ratio / pull-up ratio trade-off explorer.

Shows the fundamental 6T constraint (one AX size must satisfy BOTH
read stability CR and write ability PR) and how the 8T read port removes
it: read sizing (RD/RA) is swept independently.

Usage: python3 verification/sizing_sweep.py
Uses a first-order square-law estimator for teaching/lab pre-sizing.
Final sizing MUST be confirmed in Spectre (docs/03_analog_flow.md Step 4).
"""
# Baseline (180nm) widths in units of minimum width
BASE = {"PU": 1.0, "PD": 2.0, "AX": 1.5, "RA": 1.0, "RD": 2.0}


def ratios(s):
    cr = s["PD"] / s["AX"]          # cell ratio (read stability, 6T)
    pr = s["PU"] / s["AX"]          # pull-up ratio (write ability)
    rr = s["RD"] / s["RA"]          # read ratio (8T discharge strength)
    return cr, pr, rr


def check(s, label):
    cr, pr, rr = ratios(s)
    ok_cr = cr >= 1.33   # read stability guideline
    ok_pr = pr <= 0.7    # write guideline
    ok_rr = rr >= 2.0    # 8T read discharge guideline
    print(f"{label:28s} CR(PD/AX)={cr:.2f} {'OK' if ok_cr else 'FAIL'}  "
          f"PR(PU/AX)={pr:.2f} {'OK' if ok_pr else 'FAIL'}  "
          f"RR(RD/RA)={rr:.2f} {'OK' if ok_rr else 'FAIL'}")
    return ok_cr and ok_pr and ok_rr


def main():
    print("=== 8T SRAM sizing sweep (first-order estimator) ===\n")
    check(BASE, "Baseline (report spec)")
    # Sweep AX: larger AX helps write (PR down) but hurts 6T read (CR down)
    for ax in (1.0, 1.5, 2.0, 2.5, 3.0):
        s = dict(BASE, AX=ax)
        check(s, f"AX swept x{ax}")
    print("\nRead-port sweep (8T only — no effect on storage core):")
    for rr_w in ((1.0, 1.0), (2.0, 1.0), (3.0, 1.0), (2.0, 0.5)):
        s = dict(BASE, RD=rr_w[0], RA=rr_w[1])
        check(s, f"RD={rr_w[0]} RA={rr_w[1]}")
    print("\nConclusion: in 8T the CR/PR pair is set by PD/PU/AX alone for")
    print("write+hold; RR is chosen freely for RBL discharge speed. This is")
    print("the sizing freedom the 6T cell does not have (docs/01 E8 -> I8).")
    print("Confirm final sizes with Spectre SNM/write/read sweeps (Step 4).")


if __name__ == "__main__":
    main()
