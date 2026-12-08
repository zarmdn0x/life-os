import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const distProductDir = path.join(rootDir, "dist-product");
const builtHtmlPath = path.join(distProductDir, "Solace-2027.html");
const sourceGasPath = path.join(rootDir, "google-apps-script", "Code.gs");

const releaseDir = path.join(rootDir, "release-solace");
const releaseHtmlPath = path.join(releaseDir, "Solace-2027.html");
const releaseGasDir = path.join(releaseDir, "Optional-Google-Sync");
const releaseGasPath = path.join(releaseGasDir, "Code.gs");
const releaseGuidePath = path.join(releaseDir, "START-HERE.txt");

function assert(condition, message) {
  if (!condition) {
    throw new Error(`[package-product] ${message}`);
  }
}

function sanitizeAppsScript(rawCode) {
  let code = rawCode;

  // Replace any configured SECRET_PIN with the commercial placeholder
  code = code.replace(
    /const\s+SECRET_PIN\s*=\s*["'][^"']*["']\s*;/,
    'const SECRET_PIN = "CHANGE_ME_1234";'
  );

  // Replace dev-repo references and example PINs in comments
  code = code.replace(
    /Compatible 100% with `src\/services\/sync\.ts` and `src\/types\/life-os\.ts`\./g,
    "Compatible 100% with Solace (Solace-2027.html)."
  );
  code = code.replace(
    /Handles POST requests from `src\/services\/sync\.ts`/g,
    "Handles POST requests from Solace"
  );
  code = code.replace(/so `src\/services\/sync\.ts`/g, "so Solace");
  code = code.replace(
    /Change `SECRET_PIN` below from "1234"/g,
    'Change `SECRET_PIN` below from "CHANGE_ME_1234"'
  );
  code = code.replace(/\?pin=1234/g, "?pin=CHANGE_ME_1234");
  code = code.replace(
    /Life OS -> Settings -> Google Cloud Sync/g,
    "Solace -> Profile -> Settings -> Google Cloud Sync"
  );

  // Rename internal identifiers, sheet names, tags, and messages to Solace
  code = code
    .replaceAll("LifeOS_State", "Solace_State")
    .replaceAll("LIFEOS_TAG_PREFIX", "SOLACE_TAG_PREFIX")
    .replaceAll("[LifeOS:", "[Solace:")
    .replaceAll("extractLifeOSId", "extractSolaceId")
    .replaceAll("getOrCreateLifeOSTaskListId", "getOrCreateSolaceTaskListId")
    .replaceAll("Life OS", "Solace");

  // Validate sanitization & syntax
  assert(
    code.includes('const SECRET_PIN = "CHANGE_ME_1234";'),
    'Sanitized Code.gs must define SECRET_PIN = "CHANGE_ME_1234".'
  );
  assert(
    !/life\s*os/i.test(code),
    "Sanitized Code.gs still contains legacy Life OS references."
  );

  // Parse with Node's VM compiler to guarantee valid JavaScript syntax
  new vm.Script(code, { filename: "Optional-Google-Sync/Code.gs" });

  return code;
}

function buildQuickStartGuide() {
  return `================================================================================
                        SOLACE (2027 EDITION) — START HERE
================================================================================

Welcome to Solace, your calm offline-first personal workspace.

WHAT IS IN THIS FOLDER
  - Solace-2027.html              The complete standalone Solace app (1 file)
  - Optional-Google-Sync/Code.gs  Optional free Google Cloud Sync script
  - START-HERE.txt                This quick-start guide


1. OPEN SOLACE (NO INSTALL OR SERVER REQUIRED)
--------------------------------------------------------------------------------
  1. Move this folder to a permanent location on your computer (for example,
     Documents/Solace) before getting started.
  2. Double-click "Solace-2027.html" to open it in any modern browser
     (Chrome, Edge, Safari, or Firefox).
  3. On your first launch, the 5-step Solace Onboarding tutorial will help you
     pick your display name, Light/Dark theme, currencies, and first task.
  4. Tip: Bookmark the opened page in your browser for 1-click daily access.

  Note: Because browser storage is tied to the file's location on your disk,
  avoid moving or renaming "Solace-2027.html" after you start adding data
  (or download a JSON backup first).


2. LOCAL AUTO-SAVE & JSON BACKUP
--------------------------------------------------------------------------------
  - Everything you create in Solace saves automatically in your browser's
    local storage — 100% private and offline by default.
  - To save or restore a manual backup snapshot at any time:
      Open Profile (top-left avatar) -> Data & Backup (or Settings -> Backup & Data)
      -> click "Download Backup" to export "solace-backup.json", or "Restore Backup"
      to import a saved JSON snapshot.
  - Want a head start? Open Profile -> Settings -> Starter Presets to pick from
      7 universal workspace templates ("Apply Structure Only" or "Load Sample Data"),
      or launch "Flow Tutorial" at any time.


3. OPTIONAL: FREE 3-MINUTE GOOGLE CLOUD SYNC (SHEETS + CALENDAR + TASKS)
--------------------------------------------------------------------------------
  Want automatic cloud backup, cross-device sync, Google Calendar time blocks,
  and Google Tasks checklist sync — completely free in your own Google account?

  1. Create a new Google Sheet (visit https://sheets.new) and name it
     "Solace Cloud Backup".
  2. In the menu bar, click: Extensions -> Apps Script.
  3. Delete any starter code in the editor, then copy & paste the entire
     contents of "Optional-Google-Sync/Code.gs".
  4. Near the top of Code.gs, change:
       const SECRET_PIN = "CHANGE_ME_1234";
     to your own private PIN, then click Save (Ctrl+S / Cmd+S).
  5. Enable Google Tasks sync: in the left sidebar of Apps Script, click "+"
     next to "Services", select "Google Tasks API", and click "Add".
  6. Click Deploy -> New deployment -> click the gear icon -> select "Web app":
       - Description: Solace Sync
       - Execute as: Me
       - Who has access: Anyone  (protected by your Secret PIN)
     Click "Deploy" and authorize Google Sheets, Calendar, and Tasks access.
  7. Copy the Web App URL (ends with "/exec").
  8. In Solace, open Profile -> Settings -> Google Cloud Sync, paste your
     Web App URL and Secret PIN, then click "Save" and "Sync Now".


HANDY SHORTCUTS
--------------------------------------------------------------------------------
  - Ctrl+K (Windows) / Cmd+K (Mac)  Open the Command Palette
  - Low-Energy Mode toggle          Switch to a gentle warm view on tired days
  - Light / Dark toggle             Instant theme switch in header or Settings

Enjoy your calm workspace!
`;
}

function verifyStandaloneHtml(html) {
  assert(
    html.includes("<script") && html.includes("<style"),
    "Solace-2027.html is missing inlined <script> or <style> tags."
  );
  assert(
    !html.includes("manifest.json"),
    "Solace-2027.html still references manifest.json."
  );
  assert(
    !html.includes("icon.svg"),
    "Solace-2027.html still references icon.svg instead of an inline data URI."
  );
  assert(
    !/<script[^>]+src=/i.test(html),
    "Solace-2027.html contains an external <script src=...> reference."
  );
  assert(
    !/<link[^>]+rel=["']stylesheet["'][^>]+href=["'](?:\.?\/|\/)/i.test(html),
    "Solace-2027.html contains an external local stylesheet link."
  );
  assert(
    !/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{12,}/i.test(html),
    "Solace-2027.html appears to contain a hardcoded Google Apps Script URL!"
  );
  assert(
    !html.includes("SECRET_PIN"),
    "Solace-2027.html appears to contain SECRET_PIN!"
  );
  assert(
    html.includes("life-os-onboarded") && html.includes("Make it yours"),
    "Solace-2027.html is missing the 5-step Solace Onboarding tutorial bundle."
  );
  for (const forbidden of [
    "Faceless Video",
    "Silent History",
    "Quiet Craft",
    "Antigravity",
    "Chrono Tower",
    "Roblox",
  ]) {
    assert(
      !html.includes(forbidden),
      `Solace-2027.html contains personal/legacy reference: "${forbidden}".`
    );
  }
}

function main() {
  assert(
    fs.existsSync(builtHtmlPath),
    `Built standalone HTML not found at ${builtHtmlPath}. Run vite build --config vite.product.config.ts first.`
  );
  assert(
    fs.existsSync(sourceGasPath),
    `Source Google Apps Script not found at ${sourceGasPath}.`
  );

  const html = fs.readFileSync(builtHtmlPath, "utf8");
  verifyStandaloneHtml(html);

  const rawGas = fs.readFileSync(sourceGasPath, "utf8");
  const sanitizedGas = sanitizeAppsScript(rawGas);
  const guideText = buildQuickStartGuide();

  // Create clean ready-to-zip release folder
  fs.rmSync(releaseDir, { recursive: true, force: true });
  fs.mkdirSync(releaseGasDir, { recursive: true });

  fs.writeFileSync(releaseHtmlPath, html, "utf8");
  fs.writeFileSync(releaseGasPath, sanitizedGas, "utf8");
  fs.writeFileSync(releaseGuidePath, guideText, "utf8");

  // Remove intermediate dist-product directory to keep workspace clean
  fs.rmSync(distProductDir, { recursive: true, force: true });

  const sizeKb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
  console.log("\n[package-product] Solace commercial release packaged successfully:");
  console.log(`  - release-solace/Solace-2027.html (${sizeKb} KB, standalone single-file)`);
  console.log("  - release-solace/Optional-Google-Sync/Code.gs (sanitized, Solace naming)");
  console.log("  - release-solace/START-HERE.txt\n");
}

main();
