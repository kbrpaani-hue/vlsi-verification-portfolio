# VLSI Verification Portfolio

**ECE undergraduate (2028 batch) building toward a Design Verification (DV) engineer role — learning in public, one self-checking project at a time.**

I'm starting from the fundamentals (digital electronics → Verilog → SystemVerilog → UVM → protocols) and proving each step with working RTL, self-checking testbenches and waveforms. Every project here runs locally from the command line with nothing to install beyond Node.js.

- Study companion: [VerifQuest — Zero to VLSI Verification](https://kbrpaani-hue.github.io/verifquest/)
- Local simulator: [Icarus Verilog 12 compiled to WebAssembly](https://www.npmjs.com/package/iverilog-wasm) (same compiler output as native `iverilog` 12)
- Waveforms: GTKWave

## Projects

| # | Project | What it practises | How it is verified | Status |
|---|---------|-------------------|--------------------|--------|
| 01 | [Half Adder](projects/01-half-adder) | `assign` dataflow, XOR / AND, truth tables | Self-checking TB, all 4 input vectors | ✅ Done |
| 02 | Full Adder | carry-in, two half adders or equations, hierarchy | Self-checking TB, all 8 input vectors | ⏳ Next |
| 03 | 4:1 MUX + 2:4 Decoder | `case`, `always @(*)`, parameterised widths | Exhaustive vector checks | ⏳ Planned |
| 04 | 4-bit Counter | flip-flop behaviour, reset, enable | Count sequence + wrap/reset checks | ⏳ Planned |
| 05 | Shift Register | serial ↔ parallel movement, clocking | Bit-pattern checks over time | ⏳ Planned |
| 06 | Traffic-Light FSM | Mealy/Moore states, next-state logic | State-sequence checker + waveform | ⏳ Planned |
| 07 | Parameterised ALU | arithmetic, logic, flags, opcode decode | Randomised vector checks | ⏳ Planned |
| 08 | Synchronous FIFO | pointers, full/empty, simultaneous read/write | Self-checking TB + reference model | ⏳ Planned |

### Larger verification projects

| Project | Scope | Target window | Status |
|---------|-------|---------------|--------|
| **Project 1 — SV testbench for a synchronous FIFO** | OOP classes, constrained-random stimulus, scoreboard, SVA, functional coverage | Jun – Aug 2027 | ⏳ Planned |
| **Project 2 — UVM testbench for an APB / AXI-Lite slave** | UVM agent, sequences, driver, monitor, scoreboard, coverage, protocol assertions | Aug – Dec 2027 | ⏳ Planned |
| **Project 3 — AXI-Lite DV environment** | Full UVM environment + protocol SVA, coverage report, Python regression runner, README with bugs found | Jan – May 2028 | ⏳ Planned |

Planned work is listed so the direction is clear — nothing is marked done until its testbench passes.

## Run any project

Requires **Node.js 20+**.

```bat
npm install                                  :: once, installs the WASM Icarus Verilog simulator
node sim.mjs --list                          :: list projects
node sim.mjs projects/01-half-adder          :: compile + run the self-checking testbench
node sim.mjs projects/01-half-adder --wave   :: same, then open wave.vcd in GTKWave
```

Useful options: `--top <module>` (default `tb`), `--timeout <ms>`, `--flag <iverilog-flag>` (repeatable). Run `node sim.mjs --help` for all options.

`--wave` looks for GTKWave on `PATH`, in `%GTKWAVE_EXE%`, or at `../tools/gtkwave/bin/gtkwave.exe` on my machine. Without GTKWave, open `wave.vcd` anywhere (for example [Surfer](https://surfer-project.org/) or EDA Playground).

## Repository layout

```text
verilog-lab/                      (GitHub: kbrpaani-hue/vlsi-verification-portfolio)
├─ sim.mjs                        project runner: compiles sources with Icarus Verilog (WASM) and saves VCD output
├─ package.json                   npm scripts + iverilog-wasm dependency
└─ projects/
   ├─ 01-half-adder/
   │  ├─ half_adder.v             RTL
   │  ├─ half_adder_tb.v          self-checking testbench (dumps wave.vcd)
   │  └─ README.md                spec, truth table, how to run, what to try next
   └─ ...                         one folder per project
```

A project folder is flat: every `.v` / `.sv` / `.vl` file in it is compiled, header/data files (`.vh`, `.svh`, `.mem`, `.hex`) are made available to the design, and any file the simulation writes (`wave.vcd`) lands back in the same folder. Testbenches use top module `tb` by default.

## How I verify a project

1. **Spec first** — write the truth table, cycle behaviour or protocol rule down before coding.
2. **Self-checking testbench** — the testbench computes expected values and compares them (`!==` so `x` fails), prints a row per check, and calls `$fatal` if anything mismatches. A run must end in `PASS` from `sim.mjs`.
3. **Exhaustive where cheap, random where not** — small blocks get every input vector; wider ones get constrained-random sequences with a reference model.
4. **Prove the checker can fail** — deliberately break the RTL once, confirm the testbench catches it, then restore it.
5. **Look at the waveform** — `wave.vcd` in GTKWave confirms timing, reset and handshake behaviour, not just the final values.
6. **README** — what it does, how to run it, what the tests cover, and what I would add next.

## Learning progress

| Stage | Topics | Status |
|-------|--------|--------|
| Setup | Local simulator, GTKWave, Git/GitHub workflow | ✅ Dec 2026 |
| Digital foundations | Number systems, gates, Boolean algebra, K-maps, flip-flops, counters, FSM | 🔄 In progress |
| Verilog RTL + testbenches | Modules, `assign`, `always`, blocking vs non-blocking, testbenches | 🔄 In progress |
| SystemVerilog for verification | OOP, randomisation, coverage, assertions | ⏳ Planned |
| Testbench methodology | Drivers, monitors, scoreboards, coverage-driven verification | ⏳ Planned |
| UVM | Components, phases, TLM, sequences, agents, factories | ⏳ Planned |
| Protocols & assertions | APB, AXI4-Lite, AXI4, SVA protocol checkers | ⏳ Planned |
| Scripting | Python, Makefiles, TCL basics | ⏳ Planned |

## Verification log

- **2026-12-26** — Set up the local WASM Icarus Verilog runner and GTKWave. Built `01-half-adder`; all 4 input vectors pass. Confirmed the testbench is real by mutating `carry` to `a | b`, which produced 2 failures and exit code 1.
