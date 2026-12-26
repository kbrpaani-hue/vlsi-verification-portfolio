#!/usr/bin/env node
/**
 * sim.mjs - local Verilog / SystemVerilog project runner.
 *
 * Compiles every .v / .sv / .vl file in a project folder with Icarus Verilog 12
 * (compiled to WebAssembly, so nothing native has to be installed) and runs the
 * selected top module. Any files the simulation writes (for example wave.vcd
 * from $dumpfile / $dumpvars) are saved back into the project folder.
 *
 *   node sim.mjs projects/01-half-adder
 *   node sim.mjs projects/01-half-adder --wave
 *   node sim.mjs projects/01-half-adder --top tb --timeout 60000
 *   node sim.mjs --list
 *
 * Options:
 *   --top <name>       top-level testbench module (default: tb)
 *   --timeout <ms>     compile + simulation time limit (default: 30000)
 *   --flag <flag>      extra iverilog flag (repeatable), e.g. --flag -g2005
 *   --wave             after the run, open the first .vcd/.fst in GTKWave
 *   --list             list projects under projects/
 *   --help             show this help
 *
 * Exit code: 0 = compile + simulation passed, 1 = failed or timed out.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Icarus, DriverError } from 'iverilog-wasm';

const LAB = path.dirname(fileURLToPath(import.meta.url));
const PROJ_ROOT = path.join(LAB, 'projects');
const SOURCE_EXT = new Set(['.v', '.sv', '.vl']);
const DATA_EXT = new Set(['.vh', '.svh', '.mem', '.hex', '.txt', '.dat']);

const HELP = `Verilog lab runner (Icarus Verilog 12 compiled to WebAssembly)

Usage:
  node sim.mjs <project-dir | project-name> [options]

Options:
  --top <name>     top-level testbench module (default: tb)
  --timeout <ms>   compile + simulation limit in milliseconds (default: 30000)
  --flag <flag>    extra iverilog flag, repeatable (defaults include -g2012)
  --wave           open the first generated .vcd/.fst in GTKWave
  --list           list available projects
  --help           show this message

Examples:
  node sim.mjs projects/01-half-adder
  node sim.mjs 01-half-adder --wave
`;

function parseArgs(argv) {
  const opts = { top: 'tb', timeout: 30000, wave: false, list: false, help: false, flags: ['-g2012'], target: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--list' || a === '-l') opts.list = true;
    else if (a === '--wave' || a === '-w') opts.wave = true;
    else if (a === '--top') opts.top = argv[++i];
    else if (a === '--timeout') opts.timeout = Number(argv[++i]);
    else if (a === '--flag') opts.flags.push(argv[++i]);
    else if (a.startsWith('-')) {
      console.error(`Unknown option: ${a}\n`);
      opts.help = true;
    } else if (!opts.target) opts.target = a;
    else {
      console.error(`Unexpected argument: ${a}\n`);
      opts.help = true;
    }
  }
  if (!Number.isFinite(opts.timeout) || opts.timeout <= 0) opts.timeout = 30000;
  return opts;
}

function listProjects() {
  if (!fs.existsSync(PROJ_ROOT)) return [];
  return fs
    .readdirSync(PROJ_ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((name) => fs.readdirSync(path.join(PROJ_ROOT, name)).some((f) => SOURCE_EXT.has(path.extname(f).toLowerCase())))
    .sort();
}

function resolveProject(target) {
  const candidates = [
    path.resolve(process.cwd(), target),
    path.resolve(PROJ_ROOT, target),
    path.resolve(LAB, target),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isDirectory()) return c;
  }
  return null;
}

function findGtkWave() {
  const exeNames = process.platform === 'win32' ? ['gtkwave.exe', 'gtkwave'] : ['gtkwave'];
  const pathDirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  const candidates = [
    process.env.GTKWAVE_EXE,
    path.join(LAB, '..', 'tools', 'gtkwave', 'bin', 'gtkwave.exe'),
    'C:\\ProgramData\\chocolatey\\bin\\gtkwave.exe',
    '/usr/bin/gtkwave',
    '/usr/local/bin/gtkwave',
    ...pathDirs.flatMap((dir) => exeNames.map((name) => path.join(dir, name))),
  ].filter(Boolean);
  return candidates.find((c) => fs.existsSync(c)) || null;
}

function openWave(vcdPath) {
  const exe = findGtkWave();
  if (!exe) {
    console.log(`[wave] GTKWave not found. Open ${path.relative(process.cwd(), vcdPath)} manually (or set GTKWAVE_EXE).`);
    return;
  }
  try {
    const child = spawn(exe, [vcdPath], { cwd: path.dirname(exe), detached: true, stdio: 'ignore' });
    child.unref();
    console.log(`[wave] Opened ${path.basename(vcdPath)} in GTKWave (${exe})`);
  } catch (err) {
    console.log(`[wave] Could not start GTKWave: ${err.message}`);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(HELP);
    return 0;
  }

  const projects = listProjects();
  if (opts.list || !opts.target) {
    console.log('Projects under projects/:');
    if (projects.length === 0) console.log('  (none yet - add a folder with a .v testbench)');
    for (const p of projects) console.log('  - ' + p);
    if (!opts.target) console.log('\n' + HELP);
    return 0;
  }

  const dir = resolveProject(opts.target);
  if (!dir) {
    console.error(`Project folder not found: ${opts.target}\n`);
    if (projects.length) console.log('Available projects:\n  ' + projects.join('\n  '));
    return 1;
  }

  const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile());
  const sources = [];
  const files = {};
  for (const e of entries) {
    const ext = path.extname(e.name).toLowerCase();
    if (!SOURCE_EXT.has(ext) && !DATA_EXT.has(ext)) continue;
    const buf = fs.readFileSync(path.join(dir, e.name));
    // Header/data files are readable by the design but not compiled directly.
    files[e.name] = new Uint8Array(buf);
    if (SOURCE_EXT.has(ext)) sources.push(e.name);
  }
  sources.sort();
  if (sources.length === 0) {
    console.error(`No .v / .sv / .vl files in ${dir}`);
    return 1;
  }

  const rel = path.relative(LAB, dir) || '.';
  console.log(`=== Verilog lab: ${rel} ===`);
  console.log(`sources : ${sources.join(', ')}`);
  console.log(`top     : ${opts.top}`);
  console.log(`flags   : ${opts.flags.join(' ')}\n`);

  const icarus = await Icarus.load();
  let result;
  try {
    result = await icarus.run({ files, sources, top: opts.top, flags: opts.flags, timeoutMs: opts.timeout });
  } catch (err) {
    icarus.terminate();
    if (err instanceof DriverError) {
      console.error(`[sim] iverilog driver error: ${err.message}`);
      return 1;
    }
    throw err;
  }
  icarus.terminate();

  const { compile, sim } = result;
  if (compile.stdout.trim()) console.log('--- compiler stdout ---\n' + compile.stdout.trimEnd());
  if (compile.stderr.trim()) console.log('--- compiler stderr ---\n' + compile.stderr.trimEnd());

  if (compile.exitCode !== 0) {
    console.log(`\nFAIL  compile failed (exit ${compile.exitCode})`);
    return 1;
  }

  if (sim) {
    if (sim.stdout.trim()) console.log('--- simulation output ---\n' + sim.stdout.trimEnd());
    if (sim.stderr.trim()) console.log('--- simulation stderr ---\n' + sim.stderr.trimEnd());
  }

  const written = [];
  for (const [name, bytes] of Object.entries(result.files || {})) {
    const safe = path.basename(name);
    const outPath = path.join(dir, safe);
    fs.writeFileSync(outPath, bytes);
    written.push(outPath);
    console.log(`[sim] wrote ${safe} (${Math.max(1, Math.round(bytes.length / 1024))} KB)`);
  }

  if (!sim) {
    console.log('\nFAIL  no simulation output');
    return 1;
  }
  if (sim.timedOut) {
    console.log(`\nFAIL  simulation timed out after ${opts.timeout} ms (infinite loop? missing $finish?)`);
    return 1;
  }
  const failedByOutput = /TEST FAILED|^FAIL\b|^ERROR:/m.test(sim.stdout + '\n' + sim.stderr);
  if (sim.exitCode !== 0 || failedByOutput) {
    console.log(`\nFAIL  simulation failed (exit ${sim.exitCode})`);
    return 1;
  }

  console.log('\nPASS  compile + simulation completed');
  const wave = written.find((f) => /\.(vcd|fst)$/i.test(f));
  if (opts.wave && wave) openWave(wave);
  else if (wave) console.log(`      wave: ${path.relative(LAB, wave)} (add --wave to open in GTKWave)`);
  return 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err) => {
    console.error('[sim] unexpected error:', err);
    process.exitCode = 1;
  });
