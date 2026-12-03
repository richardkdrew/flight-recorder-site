// Starts the site locally, as Cloudflare will serve it, for the acceptance tests to call as a visitor would.
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const startSeconds = 60;

// The port the tests' copy of the site listens on; `make dev` uses another, so the owner's own copy can stay up.
const testPort = 8790;

/** Start the site, wait until it answers, and return its address and a way to stop it. */
export async function startSite(port = testPort) {
  const address = `http://localhost:${port}`;
  const server = spawn("npx", ["wrangler", "dev", "--port", String(port)], { cwd: root, detached: true, stdio: "ignore" });
  const exited = new Promise((_, reject) =>
    server.once("exit", (code) => reject(new Error(`the site stopped before it answered (exit ${code})`))),
  );
  const answered = (async () => {
    for (let second = 0; second < startSeconds; second += 1) {
      try {
        await fetch(address);
        return;
      } catch {
        await new Promise((done) => setTimeout(done, 1000));
      }
    }
    throw new Error(`the site did not answer on ${address} within ${startSeconds} seconds`);
  })();
  const stop = () => {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      // It has already stopped.
    }
  };
  try {
    await Promise.race([answered, exited]);
  } catch (error) {
    stop();
    throw error;
  }
  exited.catch(() => {});
  return { address, stop };
}
