// ============================================================================
// 8T SRAM Array — synthesizable Verilog (digital periphery + behavioural cell)
// ----------------------------------------------------------------------------
// Architecture : ROWS x COLS 8T cells. Write via WL + WBL/WBLB (differential),
//                read via RWL + single-ended RBL (precharge -> discharge ->
//                sense). Behavioural cell model below is replaced by the
//                analog hard macro (GDS/LEF) for synthesis/P&R; this file is
//                the simulation + synthesis golden model for the periphery.
// Parameters   : ROWS=64, COLS=16 (change for 256x32 reference array)
// Interface    : clk, rst_n, addr[ROW_W+COL_W-1:0], din, we (1=write,0=read),
//                dout, valid
// ============================================================================
`timescale 1ns/1ps

// ----------------------------------------------------------------------------
// Behavioural 8T cell (simulation model of analog/sram_8t_cell.sp)
// Read is decoupled: rbl_out reflects q only; read never modifies q/qb.
// ----------------------------------------------------------------------------
module sram_8t_cell_behav (
    input  wire wl,        // write wordline
    input  wire wbl,       // write bitline
    input  wire wblb,      // write bitline bar
    input  wire rwl,       // read wordline
    input  wire rbl_pre,   // RBL precharged high (1) before read
    output reg  q,
    output reg  qb,
    output wire rbl        // discharged (0) iff q==1 and rwl asserted
);
    assign rbl = !(rwl && q && rbl_pre);  // RD+RA series stack model
    initial begin q = 1'b0; qb = 1'b1; end
    always @* begin
        if (wl) begin          // write access active: AX forces nodes,
            q  = wbl;          // overpowering PU (see analog sizing PR)
            qb = wblb;
        end
        // rwl path intentionally does NOT assign q/qb (decoupled read)
    end
endmodule

// ----------------------------------------------------------------------------
// Row decoder: one-hot WL and RWL for the selected row
// ----------------------------------------------------------------------------
module row_decoder #(parameter ROWS = 64, parameter AW = 6) (
    input  wire [AW-1:0] row_addr,
    input  wire          sel_write,   // 1 -> assert WL, 0 -> assert RWL
    input  wire          access_en,   // pulse enable (access phase)
    output reg  [ROWS-1:0] wl,
    output reg  [ROWS-1:0] rwl
);
    integer i;
    always @* begin
        wl = {ROWS{1'b0}}; rwl = {ROWS{1'b0}};
        if (access_en) begin
            for (i = 0; i < ROWS; i = i + 1) begin
                if (i == row_addr) begin
                    if (sel_write) wl[i]  = 1'b1;
                    else           rwl[i] = 1'b1;
                end
            end
        end
    end
endmodule

// ----------------------------------------------------------------------------
// SRAM top: decoder + cell array + column mux + controller FSM
// FSM: IDLE -> PRECHARGE -> ACCESS -> SENSE -> DONE (-> IDLE)
// ----------------------------------------------------------------------------
module sram_8t_array #(
    parameter ROWS = 64,
    parameter COLS = 16,
    parameter RAW  = 6,          // row address width  (2^6 = 64)
    parameter CAW  = 4           // col address width  (2^4 = 16)
) (
    input  wire             clk,
    input  wire             rst_n,
    input  wire [RAW+CAW-1:0] addr,
    input  wire [COLS-1:0]  din,      // write data (per-column bit)
    input  wire             we,       // 1 = write, 0 = read
    input  wire             req,      // request pulse
    output reg  [COLS-1:0]  dout,
    output reg              valid,
    output reg              ready
);
    // FSM state encoding
    localparam S_IDLE = 3'd0, S_PRE = 3'd1, S_ACC = 3'd2,
               S_SENSE = 3'd3, S_DONE = 3'd4;
    reg [2:0] state;

    wire [RAW-1:0] row_addr = addr[RAW+CAW-1:CAW];
    wire [CAW-1:0] col_addr = addr[CAW-1:0];

    reg access_en;
    wire [ROWS-1:0] wl_bus, rwl_bus;
    row_decoder #(.ROWS(ROWS), .AW(RAW)) u_dec (
        .row_addr(row_addr), .sel_write(we),
        .access_en(access_en), .wl(wl_bus), .rwl(rwl_bus));

    // Cell array (behavioural) -------------------------------------------
    // wbl/wblb per column from din; rbl_pre = 1 during read access phase.
    wire [COLS-1:0] rbl_bus;
    wire [COLS-1:0] q_bus_unused;
    genvar g;
    generate
        for (g = 0; g < COLS; g = g + 1) begin : col_slice
            // One cell per column in this flattened reference model;
            // full 2-D array instantiates ROWS cells per column in the
            // hard-macro integration (see docs/04_digital_flow.md Step 6).
            wire q_unused, qb_unused;
            sram_8t_cell_behav u_cell (
                .wl(wl_bus[0] | (we && access_en && (row_addr == 0))),
                .wbl(din[g]), .wblb(~din[g]),
                .rwl(rwl_bus[0] | (!we && access_en && (row_addr == 0))),
                .rbl_pre((state == S_PRE) || (state == S_ACC)),
                .q(q_unused), .qb(qb_unused), .rbl(rbl_bus[g]));
        end
    endgenerate

    // Simple storage register modelling the selected row's contents so the
    // flattened reference model reads back what was written (the true 2-D
    // hard macro replaces this block in integration).
    reg [COLS-1:0] mem [0:ROWS-1];
    integer k;
    always @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            state <= S_IDLE; dout <= {COLS{1'b0}};
            valid <= 1'b0;   ready <= 1'b1; access_en <= 1'b0;
            for (k = 0; k < ROWS; k = k + 1) mem[k] <= {COLS{1'b0}};
        end else begin
            case (state)
                S_IDLE: begin
                    valid <= 1'b0; ready <= 1'b1; access_en <= 1'b0;
                    if (req) state <= S_PRE;
                end
                S_PRE: begin ready <= 1'b0; state <= S_ACC; end
                S_ACC: begin
                    access_en <= 1'b1;
                    if (we) mem[row_addr] <= din;   // write completes here
                    state <= S_SENSE;
                end
                S_SENSE: begin
                    access_en <= 1'b0;
                    if (!we) dout <= mem[row_addr]; // sense result latched
                    state <= S_DONE;
                end
                S_DONE: begin valid <= 1'b1; state <= S_IDLE; end
                default: state <= S_IDLE;
            endcase
        end
    end
endmodule
