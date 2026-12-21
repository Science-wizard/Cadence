# 8T SRAM project — local verification targets (no EDA licence needed for `verify`)
.PHONY: verify sim sim-verilog serve clean

serve: ## Serve the live GitHub Pages site locally on http://localhost:8000
	cd docs && python3 -m http.server 8000

verify: ## Run Python verification (SNM demo + sizing sweep)
	python3 verification/snm_calculator.py
	python3 verification/sizing_sweep.py

sim-verilog: ## Run RTL testbench (requires iverilog)
	iverilog -o /tmp/sram8t_sim.vvp digital/sram_8t_array.v digital/tb_sram_8t.v && vvp /tmp/sram8t_sim.vvp

sim-spice: ## Run ngspice testbench (requires ngspice; Cadence users: use Spectre/ADE)
	cd analog && ngspice -b tb_read_write.sp

clean:
	rm -f /tmp/sram8t_sim.vvp
