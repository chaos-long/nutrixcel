import { execFileSync } from "node:child_process";

export default function verifyProductionInstance() {
  execFileSync(process.execPath, ["scripts/doctor.mjs"], { stdio: "inherit" });
}
