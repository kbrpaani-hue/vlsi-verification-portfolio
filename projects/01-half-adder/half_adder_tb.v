`timescale 1ns/1ps

// Self-checking testbench for half_adder.
// Applies all 4 input combinations, compares DUT outputs with the
// expected truth table, and dumps wave.vcd for GTKWave.
module tb;
    reg  a, b;
    wire sum, carry;

    integer i;
    integer errors;
    reg expected_sum;
    reg expected_carry;

    // Device under test
    half_adder dut (
        .a     (a),
        .b     (b),
        .sum   (sum),
        .carry (carry)
    );

    initial begin
        $dumpfile("wave.vcd");
        $dumpvars(0, tb);

        errors = 0;
        $display("  a  b | sum carry | expected | result");
        $display("------+-----------+----------+--------");

        for (i = 0; i < 4; i = i + 1) begin
            {a, b} = i[1:0];
            #10;  // let continuous assignments settle

            expected_sum   = a ^ b;
            expected_carry = a & b;

            if (sum !== expected_sum || carry !== expected_carry) begin
                errors = errors + 1;
                $display("  %b  %b |  %b    %b   |   %b   %b   | FAIL", a, b, sum, carry, expected_sum, expected_carry);
            end else begin
                $display("  %b  %b |  %b    %b   |   %b   %b   | pass", a, b, sum, carry, expected_sum, expected_carry);
            end
        end

        if (errors == 0) begin
            $display("TEST PASSED - all 4 input combinations matched the truth table");
        end else begin
            $fatal(1, "TEST FAILED - %0d of 4 checks failed", errors);
        end
        $finish;
    end
endmodule
