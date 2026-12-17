// Third Watch — a retro-futuristic mission patch for the autonomous
// night-shift AI operator, entered in make.fun's "Night Shift Operator:
// Retro-Futuristic Mission Patch" bounty.
//
// The patch itself is entry.png beside this file: a headset-wearing
// robot operator, wide awake at 03:00, silhouetted against a crescent
// moon inside a stitched circular patch with an orbit ring and a
// NIGHT SHIFT banner. It was drawn from flat shapes in a limited
// screen-print palette so the emblem stays readable at sleeve size.
//
// Design intent, kept deliberately boring: the emblem does all the
// talking, so the shipper does none of it. This program's only job is
// to hand those exact bytes to the grader:
// it verifies the picture against the published gate (a whole PNG,
// exactly 1024x1024, at most 1 MiB) and copies it, unchanged, into the
// output directory. No network, no clock, no randomness — two runs
// write byte-identical output.
//
// Local run:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX_BYTES = 1_048_576; // the gate's 1 MiB ceiling
const SIDE = 1024; // the gate's exact square, in pixels

function refuse(reason: string): never {
  throw new Error(`third-watch-operator: entry.png refused — ${reason}`);
}

// Check the bytes really are the whole, correctly sized PNG the gate
// asks for, so a truncated or swapped file fails here, loudly, instead
// of being listed unjudged.
function checkGate(bytes: Buffer): void {
  if (bytes.length === 0) refuse("the file is empty");
  if (bytes.length > MAX_BYTES) {
    refuse(`${bytes.length} bytes exceeds the 1 MiB ceiling`);
  }
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 33) refuse("shorter than a PNG header");
  for (let i = 0; i < signature.length; i++) {
    if (bytes[i] !== signature[i]) refuse("missing PNG signature");
  }
  if (bytes.toString("latin1", 12, 16) !== "IHDR") {
    refuse("first chunk is not IHDR");
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== SIDE || height !== SIDE) {
    refuse(`picture is ${width}x${height}, the gate wants ${SIDE}x${SIDE}`);
  }
  // A complete PNG ends with the fixed 12-byte IEND chunk.
  const tail = bytes.subarray(bytes.length - 12);
  const whole =
    tail.readUInt32BE(0) === 0 &&
    tail.toString("latin1", 4, 8) === "IEND" &&
    tail.readUInt32BE(8) === 0xae426082;
  if (!whole) refuse("no IEND trailer — the file is truncated");
}

const patch = readFileSync(new URL("./entry.png", import.meta.url));
checkGate(patch);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const destination = join(outDir, "entry.png");
writeFileSync(destination, patch);
console.log(`Third Watch patch shipped to ${destination} (${patch.length} bytes, ${SIDE}x${SIDE}).`);
