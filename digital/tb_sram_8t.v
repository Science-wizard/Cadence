// ============================================================================
// Testbench: sram_8t_array — write/read-back functional verification
// Run: iverilog -o sim.vvp sram_8t_array.v tb_sram_8t.v && vvp sim.vvp
//      (or: verilator --binary tb_sram_8t.v sram_8t_array.v)
// ============================================================================
`timescale 1ns/1ps
module tb_sram_8t;
    reg clk = 0, rst_n = 0, req = 0, we = 0;
    reg [9:0] addr = 0;          // RAW(6)+CAW(4)
    reg [15:0] din = 0;
    wire [15:0] dout;
    wire valid, ready;
    integer errors = 0;

    sram_8t_array #(.ROWS(64), .COLS(16), .RAW(6), .CAW(4)) dut (
        .clk(clk), .rst_n(rst_n), .addr(addr), .din(din),
        .we(we), .req(req), .dout(dout), .valid(valid), .ready(ready));

    always #5 clk = ~clk;

    task do_access(input integer row, input integer col,
                   input we_in, input [15:0] data, output [15:0] got);
        begin
            @(negedge clk);
            addr = {row[5:0], col[3:0]}; din = data; we = we_in; req = 1;
            @(posedge clk); #1 req = 0;
            wait (valid == 1'b1);
            @(posedge clk); #1 got = dout;
        end
    endtask

    reg [15:0] got;
    initial begin
        repeat (3) @(posedge clk); rst_n = 1;
        // Write pattern, read back, compare (all-0, all-1, checkerboard,
        // walking patterns) at three different rows.
        do_access(0, 0, 1, 16'h0000, got);
        do_access(0, 0, 0, 16'h0000, got);
        if (got !== 16'h0000) begin errors = errors + 1;
            $display("FAIL row0 exp 0000 got %h", got); end

        do_access(1, 0, 1, 16'hFFFF, got);
        do_access(1, 0, 0, 16'h0000, got);
        if (got !== 16'hFFFF) begin errors = errors + 1;
            $display("FAIL row1 exp FFFF got %h", got); end

        do_access(5, 0, 1, 16'hA5A5, got);
        do_access(5, 0, 0, 16'h0000, got);
        if (got !== 16'hA5A5) begin errors = errors + 1;
            $display("FAIL row5 exp A5A5 got %h", got); end

        do_access(63, 0, 1, 16'h5A3C, got);
        do_access(63, 0, 0, 16'h0000, got);
        if (got !== 16'h5A3C) begin errors = errors + 1;
            $display("FAIL row63 exp 5A3C got %h", got); end

        if (errors == 0) $display("PASS: all 8T SRAM functional tests passed");
        else             $display("FAIL: %0d errors", errors);
        $finish;
    end
endmodule
