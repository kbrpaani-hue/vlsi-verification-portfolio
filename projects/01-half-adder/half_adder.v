// half_adder.v - 1-bit half adder (RTL, dataflow style)
//
//   sum   = a XOR b   (the 1-bit result)
//   carry = a AND b   (the carry into the next bit)
//
// A half adder has no carry-in, so it adds two single bits only.
// A full adder (next project) adds a carry-in as well.
module half_adder (
    input  a,
    input  b,
    output sum,
    output carry
);
    assign sum   = a ^ b;
    assign carry = a & b;
endmodule
