# 01 — Half Adder

**Goal:** add two 1-bit inputs and prove the RTL matches the truth table with a
self-checking testbench.

## Truth table

| `a` | `b` | `sum` (`a ^ b`) | `carry` (`a & b`) |
|:---:|:---:|:---------------:|:-----------------:|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 |

## Files

| File | What it is |
|---|---|
| `half_adder.v` | RTL — a module with two inputs and two outputs, built from `assign` (dataflow) |
| `half_adder_tb.v` | Testbench — drives all 4 input combinations, checks outputs every 10 ns, dumps `wave.vcd` |

The testbench compares with `!==` (case inequality) so an unknown `x` output fails
instead of silently passing.

## Run it

From the `verilog-lab` folder:

```bat
node sim.mjs projects/01-half-adder
node sim.mjs projects/01-half-adder --wave
```

Expected:

```text
  a  b | sum carry | expected | result
------+-----------+----------+--------
  0  0 |  0    0   |   0   0   | pass
  0  1 |  1    0   |   1   0   | pass
  1  0 |  1    0   |   1   0   | pass
  1  1 |  0    1   |   0   1   | pass
TEST PASSED - all 4 input combinations matched the truth table
```

`--wave` opens `wave.vcd` in GTKWave. Add `a`, `b`, `sum`, `carry` (and `dut`)
to the wave pane, then zoom to fit — you should see `sum` toggle on every input
change and `carry` go high only when both inputs are 1.

## Prove the testbench can fail (do this once)

A testbench that never fails might just not be checking anything.

1. In `half_adder.v`, change `assign carry = a & b;` to `assign carry = a | b;`.
2. Run the sim again. The `1 1` row should print `FAIL` and the runner should
   exit with `FAIL  simulation failed (exit 1)`.
3. Change it back, rerun, and confirm `TEST PASSED`.

## Extend it (your turn)

- Write a second version, `half_adder_gates.v`, using Verilog gate primitives
  (`xor g1 (sum, a, b); and g2 (carry, a, b);`) and point the testbench at it.
- Write a **full adder** (`a`, `b`, `cin` → `sum`, `cout`) and test all 8 input
  combinations with a loop and expected equations (`sum = a ^ b ^ cin`,
  `cout = (a & b) | (cin & (a ^ b))`).
