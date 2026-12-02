# CIRCUITVERSE — Modern Interactive Engineering Lab

A dependency-free virtual engineering laboratory built with plain HTML, CSS and JavaScript. It runs locally in the browser and does not use React, React DOM, hooks, a framework runtime or a third-party simulation engine.

## Run on Windows

1. Extract the ZIP into a new folder.
2. Double-click `RUN_CIRCUITVERSE.bat`.
3. Open `http://127.0.0.1:5193` in your browser.
4. Keep the terminal window open while using the lab.

No `npm install` is required. Python 3 is used only as a small local static-file server. `index.html` can also be opened directly, although using the batch file is recommended.

## Included laboratories

- **Digital Fundamentals:** number-system conversion and binary representation.
- **Circuit Builder:** add inputs, standard logic gates and output LEDs; connect pins, move components and test live logic.
- **Logic Gates:** AND, OR, NOT, NAND, NOR, XOR and XNOR with live input signals, gate diagrams and truth tables.
- **Boolean Algebra:** enter expressions with variables selected from A–Z; generate truth tables, minimized SOP/POS forms, live input controls and standard gate-level networks. One analysis is limited to 8 distinct variables (up to 256 truth-table rows) to keep the interactive display responsive.
- **Karnaugh Maps:** 2-, 3- and 4-variable Gray-code maps using any distinct variable letters from A–Z; supports minterms, don’t-cares, SOP/POS, Gray-code cell ordering, wrap-around implicants, exact minimum prime-implicant cover for 2–4 variables, verified equations, truth tables and generated gate-level circuits.
- **Combinational Circuits:** half/full adders, half/full subtractors, 2:1 MUX, 1:2 DEMUX, 2:4 decoder and 2-bit comparator, with input switches, truth tables and gate networks.
- **Latches & Flip-Flops:** SR NOR, SR NAND, gated SR, D latch, D, JK and T flip-flops; live state, hold/set/reset/toggle behavior, characteristic equations, truth tables, next-state K-maps and gate-level schematics. Edge-triggered devices sample on a manual rising-clock action.
- **Registers & Counters:** SISO, SIPO, PISO and PIPO shift registers; binary, ring and Johnson counter clock simulations.
- **Computer Organization:** assembler, operand validation, R0–R7 and ACC register bank, ALU, flags, PC/IR/MAR/MDR, memory, stack, effective-address calculation, single-step execution, run-to-halt, undo and cycle trace.
- **Process Management:** New/Ready/Running/Waiting/Terminated transitions, one CPU owner, context switch, I/O wait/completion, termination, PCB and event trace.
- **CPU Scheduling:** FCFS, SJF, SRTF, Round Robin and preemptive/non-preemptive priority, with Gantt chart and CT/TAT/WT/RT.
- **Peterson Mutual Exclusion:** two-process flags/turn/critical-section ownership and waiting/release demonstration.
- **Deadlocks:** Banker’s safety algorithm, safe resource-request grant/reject, editable allocation/max/available matrices and wait-for graph cycle detection.
- **Memory Management:** FIFO, LRU and Optimal page replacement, frame-by-frame stepping, hits/faults, page table, execution trace and virtual-to-physical address translation.

## Circuit and simulation model

Boolean, K-map, combinational and sequential diagrams use standard digital logic-gate symbols (AND, OR, NOT/inverter, NAND, NOR, XOR and XNOR), actual signal wires, input/output pins and live HIGH/LOW highlighting. The generated circuit is wired from the same Boolean equations used by the truth table and state model. These are digital logic-level educational simulations, not analog SPICE, transistor-level or physical hardware models.

Boolean Algebra accepts uppercase single-letter variables from A–Z and supports prime/apostrophe or `!` for NOT, adjacency or dot for AND, `+` for OR, `^` or `⊕` for XOR, and parentheses. Up to 8 distinct variables are allowed in one analysis to keep truth tables and circuit diagrams responsive. Traditional Karnaugh maps support 2–4 variables, but each variable may be named with any distinct letter A–Z. The K-map minimizer generates prime implicants, finds an exact minimum cover for up to four variables, and checks the resulting SOP/POS expression against every non-don’t-care row before rendering it.

## CPU instruction notes

This is a small educational ISA, not an x86/ARM emulator. `#value` means immediate data. A bare number used as a source of `LOAD` is a direct memory address; use `#15` for an immediate number. Use `(R1)`, `-(R1)`, `(R1)+`, `20(R1)` or `30(R1,R2)` for indirect and indexed modes. Uninitialized memory cells read as zero. Each CPU step commits one instruction atomically while the execution trace reports fetch, decode, execute and write-back.

## Visual experience

The interface includes animated page transitions, soft gradient themes (Light, Dark, Midnight and Ocean), animated signal paths, live HIGH/LOW feedback, component-state transitions and responsive layouts. Motion is reduced automatically when the system’s reduced-motion accessibility preference is enabled.

## Project files

- `index.html` — document shell
- `src/style.css` — interface design, themes, transitions and circuit styles
- `src/app.js` — UI, algorithms and deterministic simulations
- `RUN_CIRCUITVERSE.bat` — Windows launcher

There are no runtime package dependencies and no React/ReactDOM imports or hooks.
