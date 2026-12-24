import { spawn } from "node:child_process";
const args = process.argv.slice(2);
console.log(args);
spawn(
  "wrangler",
  [
    "dev",
    "--local",
    ...args
      .map((x) => (x === "--host" ? "--ip" : x))
      .filter((x) => x !== "--strictPort"),
  ],
  {
    stdio: "inherit",
    env: { ...process.env, XDG_CONFIG_HOME: "/tmp/scconfig" },
  },
);
