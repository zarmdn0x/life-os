/**
 * Life OS — Google Apps Script Cloud Sync Backend (V8 Runtime)
 *
 * Compatible 100% with `src/services/sync.ts` and `src/types/life-os.ts`.
 *
 * ============================================================================
 * DEPLOYMENT & SETUP GUIDE
 * ============================================================================
 * 1. Create a new Google Sheet (e.g., "Life OS Cloud Backup").
 * 2. Open Extensions -> Apps Script.
 * 3. Replace the default Code.gs contents with this entire file and save.
 * 4. Enable the Advanced Google Tasks Service:
 *    - In the Apps Script editor left sidebar, click "+" next to "Services".
 *    - Select "Google Tasks API" (Identifier: `Tasks`) and click "Add".
 * 5. IMPORTANT: Change `SECRET_PIN` below from "1234" to your own private PIN.
 * 6. Click Deploy -> New deployment -> Select type: "Web app".
 *    - Description: "Life OS Sync v1"
 *    - Execute as: "Me"
 *    - Who has access: "Anyone" (CORS works cleanly with text/plain POST;
 *      requests are authenticated via `SECRET_PIN`).
 * 7. Authorize the requested Google Sheets, Calendar, and Tasks permissions.
 * 8. Copy the Web App URL (`https://script.google.com/macros/s/.../exec`) and
 *    paste it along with your Secret PIN into Life OS -> Settings -> Google Cloud Sync.
 * ============================================================================
 */

// CHANGE THIS BEFORE DEPLOYING! Must match the Secret PIN entered in Life OS Settings.
const SECRET_PIN = "1234";

const STATE_SHEET_NAME = "LifeOS_State";
const PROJECTS_SHEET_NAME = "Projects_Revenue";
const EXPENSES_SHEET_NAME = "Expenses";
const GOOGLE_TASKS_LIST_NAME = "Life OS";
const LIFEOS_TAG_PREFIX = "[LifeOS:";
const MAX_CELL_CHARS = 49000;

/**
 * Handles GET requests (e.g. `?pin=1234`) to read and return the saved Life OS JSON state.
 *
 * @param {GoogleAppsScript.Events.DoGet} e
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doGet(e) {
  try {
    const pin = (e && e.parameter && e.parameter.pin) || "";
    if (!validatePin(pin)) {
      return jsonResponse({
        ok: false,
        error: "Unauthorized: Invalid or missing Secret PIN.",
      });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const savedState = readStateFromSheet(ss);

    if (!savedState) {
      return jsonResponse({
        ok: true,
        exists: false,
        message: "No saved Life OS state found yet.",
        updatedAt: null,
        payload: null,
      });
    }

    return jsonResponse({
      ok: true,
      exists: true,
      message: "Loaded Life OS state from Google Sheets.",
      updatedAt: savedState.updatedAt || null,
      payload: savedState,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: "doGet failed: " + (err && err.message ? err.message : String(err)),
    });
  }
}

/**
 * Handles POST requests from `src/services/sync.ts` (`Content-Type: text/plain;charset=utf-8`).
 * Supports actions: "push", "pull", and "sync".
 *
 * @param {GoogleAppsScript.Events.DoPost} e
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  let lockAcquired = false;

  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!rawBody) {
      return jsonResponse({
        ok: false,
        error: "Empty request body.",
      });
    }

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch (_parseErr) {
      return jsonResponse({
        ok: false,
        error: "Invalid JSON in request body.",
      });
    }

    if (!body || typeof body !== "object") {
      return jsonResponse({
        ok: false,
        error: "Request body must be a JSON object.",
      });
    }

    if (!validatePin(body.pin)) {
      return jsonResponse({
        ok: false,
        error: "Unauthorized: Invalid Secret PIN.",
      });
    }

    lockAcquired = lock.tryLock(15000);
    if (!lockAcquired) {
      return jsonResponse({
        ok: false,
        error: "Another sync is currently in progress. Please try again.",
      });
    }

    const action = typeof body.action === "string" ? body.action.trim().toLowerCase() : "sync";
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === "pull") {
      const saved = readStateFromSheet(ss);
      if (!saved) {
        return jsonResponse({
          ok: false,
          error: "No saved Life OS state found yet.",
        });
      }
      return jsonResponse({
        ok: true,
        action: "pull",
        message: "Pulled Life OS state from Google Sheets.",
        updatedAt: saved.updatedAt || null,
        payload: saved,
      });
    }

    if (action !== "push" && action !== "sync") {
      return jsonResponse({
        ok: false,
        error: "Unsupported action: " + action,
      });
    }

    const payload = body.payload;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return jsonResponse({
        ok: false,
        error: "Missing or invalid Life OS payload.",
      });
    }

    if (action === "sync") {
      const saved = readStateFromSheet(ss);
      if (saved) {
        const remoteTs = parseTimestamp(saved.updatedAt);
        const localTs = parseTimestamp(body.updatedAt || payload.updatedAt);
        if (remoteTs > localTs) {
          return jsonResponse({
            ok: true,
            action: "pull",
            message: "Pulled newer cloud state from Google Sheets.",
            updatedAt: saved.updatedAt || null,
            payload: saved,
          });
        }
      }
    }

    // Persist full JSON state & update human-readable summary tabs
    saveStateToSheet(ss, payload);
    updateProjectsRevenueSheet(ss, payload);
    updateExpensesSheet(ss, payload);

    // Sync Schedule time blocks to Google Calendar & checklist tasks to Google Tasks
    const timeBlocks = Array.isArray(payload.timeBlocks) ? payload.timeBlocks : [];
    const tasks = Array.isArray(payload.tasks) ? payload.tasks : [];

    const calendarStats = syncTimeBlocksToCalendar(timeBlocks);
    const tasksStats = syncTasksToGoogleTasks(tasks);

    const updatedAt = payload.updatedAt || new Date().toISOString();
    const message = buildSyncMessage(calendarStats, tasksStats);

    // Note: intentionally omit `payload` on push/write-sync responses so `src/services/sync.ts`
    // classifies the outcome as `status: "synced"` rather than overwriting local state.
    return jsonResponse({
      ok: true,
      action: "push",
      message: message,
      updatedAt: updatedAt,
      stats: {
        calendar: calendarStats,
        tasks: tasksStats,
      },
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: "Sync error: " + (err && err.message ? err.message : String(err)),
    });
  } finally {
    if (lockAcquired) {
      try {
        lock.releaseLock();
      } catch (_releaseErr) {
        // ignore lock release errors
      }
    }
  }
}

/* ============================================================================
 * AUTH, TIMESTAMP & RESPONSE HELPERS
 * ========================================================================== */

/**
 * Validates the incoming Secret PIN against `SECRET_PIN`.
 *
 * @param {unknown} pin
 * @returns {boolean}
 */
function validatePin(pin) {
  if (typeof pin !== "string" && typeof pin !== "number") {
    return false;
  }
  const provided = String(pin).trim();
  const expected = String(SECRET_PIN).trim();
  return provided.length > 0 && provided === expected;
}

/**
 * Wraps a JSON-serializable object into a GAS TextOutput JSON response.
 *
 * @param {Object} data
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * Safely parses an ISO timestamp string to epoch milliseconds (0 if invalid/missing).
 *
 * @param {unknown} iso
 * @returns {number}
 */
function parseTimestamp(iso) {
  if (typeof iso !== "string" || !iso.trim()) {
    return 0;
  }
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Builds a concise summary string for the Life OS UI toast & status card.
 *
 * @param {Object} calendarStats
 * @param {Object} tasksStats
 * @returns {string}
 */
function buildSyncMessage(calendarStats, tasksStats) {
  const parts = ["Backed up to Sheets"];

  if (calendarStats && calendarStats.ok) {
    parts.push(
      "Calendar (+" +
        calendarStats.created +
        "/~" +
        calendarStats.updated +
        "/-" +
        calendarStats.deleted +
        ")"
    );
  } else if (calendarStats && calendarStats.error) {
    parts.push("Calendar skipped: " + calendarStats.error);
  }

  if (tasksStats && tasksStats.ok) {
    parts.push(
      "Tasks (+" +
        tasksStats.created +
        "/~" +
        tasksStats.updated +
        "/-" +
        tasksStats.deleted +
        ")"
    );
  } else if (tasksStats && tasksStats.error) {
    parts.push("Tasks skipped: " + tasksStats.error);
  }

  return parts.join(" • ");
}

/* ============================================================================
 * GOOGLE SHEETS STATE PERSISTENCE (`LifeOS_State`)
 * ========================================================================== */

/**
 * Gets an existing sheet tab by name or creates it if missing.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {string} name
 * @returns {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getOrCreateSheet(ss, name) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

/**
 * Serializes and writes the full Life OS JSON state into `LifeOS_State`,
 * chunking across rows so we stay safely under Google Sheets' 50,000-char cell cap.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {Object} payload
 */
function saveStateToSheet(ss, payload) {
  const sheet = getOrCreateSheet(ss, STATE_SHEET_NAME);
  const serialized = JSON.stringify(payload);
  const chunks = [];

  for (let i = 0; i < serialized.length; i += MAX_CELL_CHARS) {
    chunks.push(serialized.slice(i, i + MAX_CELL_CHARS));
  }
  if (chunks.length === 0) {
    chunks.push("{}");
  }

  const rows = [
    ["Key", "Value"],
    ["updatedAt", String(payload.updatedAt || new Date().toISOString())],
    ["savedAt", new Date().toISOString()],
    ["version", Number(payload.version || 1)],
    ["chunkCount", chunks.length],
  ];

  for (let i = 0; i < chunks.length; i++) {
    rows.push(["chunk_" + i, chunks[i]]);
  }

  sheet.clearContents();
  sheet.clearFormats();
  sheet.getRange(1, 1, rows.length, 2).setValues(rows);

  const headerRange = sheet.getRange(1, 1, 1, 2);
  headerRange
    .setFontWeight("bold")
    .setBackground("#1E293B")
    .setFontColor("#FFFFFF");
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(1, 160);
  sheet.setColumnWidth(2, 620);
}

/**
 * Reads and reassembles the saved Life OS JSON state from `LifeOS_State`.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @returns {Object|null}
 */
function readStateFromSheet(ss) {
  const sheet = ss.getSheetByName(STATE_SHEET_NAME);
  if (!sheet) {
    return null;
  }

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return null;
  }

  const values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const map = {};
  for (let i = 0; i < values.length; i++) {
    const key = String(values[i][0] || "").trim();
    if (key) {
      map[key] = values[i][1];
    }
  }

  let jsonText = "";
  const chunkCount = Number(map.chunkCount || 0);
  if (chunkCount > 0) {
    for (let i = 0; i < chunkCount; i++) {
      const part = map["chunk_" + i];
      if (typeof part !== "string") {
        throw new Error("Corrupted state in LifeOS_State: missing chunk_" + i);
      }
      jsonText += part;
    }
  } else if (typeof map.payload === "string" && map.payload.trim()) {
    jsonText = map.payload;
  } else {
    return null;
  }

  if (!jsonText.trim()) {
    return null;
  }

  const parsed = JSON.parse(jsonText);
  return parsed && typeof parsed === "object" ? parsed : null;
}

/* ============================================================================
 * HUMAN-READABLE SUMMARY TABS (`Projects_Revenue` & `Expenses`)
 * ========================================================================== */

/**
 * Applies a consistent dark header style to a row range.
 *
 * @param {GoogleAppsScript.Spreadsheet.Range} range
 */
function styleHeaderRow(range) {
  range
    .setFontWeight("bold")
    .setBackground("#1E293B")
    .setFontColor("#FFFFFF")
    .setHorizontalAlignment("left");
}

/**
 * Rebuilds the `Projects_Revenue` tab with a Projects Summary table and a Sales Log table.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {Object} payload
 */
function updateProjectsRevenueSheet(ss, payload) {
  const sheet = getOrCreateSheet(ss, PROJECTS_SHEET_NAME);
  sheet.clearContents();
  sheet.clearFormats();

  const projects = Array.isArray(payload.projects) ? payload.projects : [];
  const projectHeaders = [
    "Project ID",
    "Project Name",
    "Category",
    "Platform",
    "Status",
    "Unit Price (USD)",
    "Units Sold",
    "Total Revenue (USD)",
    "Paid Out (USD)",
    "Platform Balance (USD)",
    "Start Date",
    "Target Date",
    "Live Date",
    "Notes",
  ];

  const projectRows = [projectHeaders];
  const allSales = [];

  let grandUnits = 0;
  let grandRevenue = 0;
  let grandPaidOut = 0;
  let grandBalance = 0;

  for (let i = 0; i < projects.length; i++) {
    const p = projects[i] || {};
    const sales = Array.isArray(p.sales) ? p.sales : [];

    let unitsSold = 0;
    let totalRevenue = 0;
    let paidOut = 0;
    let platformBalance = 0;

    for (let j = 0; j < sales.length; j++) {
      const s = sales[j] || {};
      const qty = Number(s.qty || 0);
      const amountUsd = Number(s.amountUsd || 0);
      unitsSold += qty;
      totalRevenue += amountUsd;
      if (s.payoutStatus === "Paid Out") {
        paidOut += amountUsd;
      } else {
        platformBalance += amountUsd;
      }

      allSales.push({
        id: String(s.id || ""),
        purchaseDate: String(s.purchaseDate || ""),
        projectName: String(p.name || "Untitled Project"),
        platform: String(s.platform || p.platform || ""),
        qty: qty,
        amountUsd: amountUsd,
        originalAmount:
          s.originalAmount !== undefined && s.originalAmount !== null
            ? Number(s.originalAmount)
            : "",
        originalCurrency: s.originalCurrency ? String(s.originalCurrency) : "",
        payoutStatus: String(s.payoutStatus || "Platform Balance"),
        payoutDate: s.payoutDate ? String(s.payoutDate) : "",
      });
    }

    grandUnits += unitsSold;
    grandRevenue += totalRevenue;
    grandPaidOut += paidOut;
    grandBalance += platformBalance;

    projectRows.push([
      String(p.id || ""),
      String(p.name || ""),
      String(p.category || ""),
      String(p.platform || ""),
      String(p.status || ""),
      Number(p.priceUsd || 0),
      unitsSold,
      totalRevenue,
      paidOut,
      platformBalance,
      String(p.startDate || ""),
      String(p.targetDate || ""),
      p.liveDate ? String(p.liveDate) : "",
      p.notes ? String(p.notes) : "",
    ]);
  }

  projectRows.push([
    "",
    "TOTAL (" + projects.length + " projects)",
    "",
    "",
    "",
    "",
    grandUnits,
    grandRevenue,
    grandPaidOut,
    grandBalance,
    "",
    "",
    "",
    "",
  ]);

  const projectColCount = projectHeaders.length;
  sheet.getRange(1, 1, projectRows.length, projectColCount).setValues(projectRows);

  styleHeaderRow(sheet.getRange(1, 1, 1, projectColCount));
  sheet.setFrozenRows(1);

  const projectTotalRow = projectRows.length;
  sheet
    .getRange(projectTotalRow, 1, 1, projectColCount)
    .setFontWeight("bold")
    .setBackground("#F1F5F9");

  if (projectRows.length > 2) {
    // Format Unit Price (col 6), Total Revenue (col 8), Paid Out (col 9), Platform Balance (col 10)
    sheet.getRange(2, 6, projectRows.length - 1, 1).setNumberFormat("$#,##0.00");
    sheet.getRange(2, 8, projectRows.length - 1, 3).setNumberFormat("$#,##0.00");
    sheet.getRange(2, 7, projectRows.length - 1, 1).setNumberFormat("#,##0");
  }

  // Sales Log Section (placed 2 rows below Projects Summary)
  const salesHeaderRow = projectRows.length + 3;
  const salesHeaders = [
    "Sale ID",
    "Purchase Date",
    "Project Name",
    "Platform",
    "Qty",
    "Amount (USD)",
    "Original Amount",
    "Original Currency",
    "Payout Status",
    "Payout Date",
  ];

  allSales.sort(function (a, b) {
    return String(b.purchaseDate).localeCompare(String(a.purchaseDate));
  });

  const salesRows = [salesHeaders];
  for (let i = 0; i < allSales.length; i++) {
    const s = allSales[i];
    salesRows.push([
      s.id,
      s.purchaseDate,
      s.projectName,
      s.platform,
      s.qty,
      s.amountUsd,
      s.originalAmount,
      s.originalCurrency,
      s.payoutStatus,
      s.payoutDate,
    ]);
  }

  sheet
    .getRange(salesHeaderRow, 1, salesRows.length, salesHeaders.length)
    .setValues(salesRows);
  styleHeaderRow(sheet.getRange(salesHeaderRow, 1, 1, salesHeaders.length));

  if (allSales.length > 0) {
    sheet
      .getRange(salesHeaderRow + 1, 5, allSales.length, 1)
      .setNumberFormat("#,##0");
    sheet
      .getRange(salesHeaderRow + 1, 6, allSales.length, 1)
      .setNumberFormat("$#,##0.00");
  }

  const maxCols = Math.max(projectColCount, salesHeaders.length);
  sheet.autoResizeColumns(1, maxCols);
}

/**
 * Rebuilds the `Expenses` summary tab sorted by date descending.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {Object} payload
 */
function updateExpensesSheet(ss, payload) {
  const sheet = getOrCreateSheet(ss, EXPENSES_SHEET_NAME);
  sheet.clearContents();
  sheet.clearFormats();

  const expenses = Array.isArray(payload.expenses) ? payload.expenses.slice() : [];
  expenses.sort(function (a, b) {
    return String((b && b.date) || "").localeCompare(String((a && a.date) || ""));
  });

  const headers = [
    "Expense ID",
    "Date",
    "Title",
    "Category",
    "Amount (USD)",
    "Original Amount",
    "Original Currency",
  ];

  const rows = [headers];
  let totalUsd = 0;

  for (let i = 0; i < expenses.length; i++) {
    const exp = expenses[i] || {};
    const amountUsd = Number(exp.amountUsd || 0);
    totalUsd += amountUsd;

    rows.push([
      String(exp.id || ""),
      String(exp.date || ""),
      String(exp.title || ""),
      String(exp.category || ""),
      amountUsd,
      exp.originalAmount !== undefined && exp.originalAmount !== null
        ? Number(exp.originalAmount)
        : "",
      exp.originalCurrency ? String(exp.originalCurrency) : "",
    ]);
  }

  const totalRowIndex = rows.length + 1;
  rows.push(["", "", "TOTAL (" + expenses.length + " expenses)", "", totalUsd, "", ""]);

  const hasBudget =
    typeof payload.monthlyBudgetUsd === "number" &&
    Number.isFinite(payload.monthlyBudgetUsd);
  if (hasBudget) {
    rows.push([
      "",
      "",
      "Monthly Budget Reference",
      "",
      Number(payload.monthlyBudgetUsd),
      "",
      "",
    ]);
  }

  sheet.getRange(1, 1, rows.length, headers.length).setValues(rows);
  styleHeaderRow(sheet.getRange(1, 1, 1, headers.length));
  sheet.setFrozenRows(1);

  sheet
    .getRange(totalRowIndex, 1, 1, headers.length)
    .setFontWeight("bold")
    .setBackground("#F1F5F9");

  if (rows.length > 1) {
    sheet.getRange(2, 5, rows.length - 1, 1).setNumberFormat("$#,##0.00");
  }

  sheet.autoResizeColumns(1, headers.length);
}

/* ============================================================================
 * GOOGLE CALENDAR SYNC (Schedule TimeBlocks -> Primary Calendar)
 * ========================================================================== */

/**
 * Extracts `<id>` from a string containing `[LifeOS:<id>]`.
 *
 * @param {string} text
 * @returns {string|null}
 */
function extractLifeOSId(text) {
  if (typeof text !== "string" || !text) {
    return null;
  }
  const startIdx = text.indexOf(LIFEOS_TAG_PREFIX);
  if (startIdx === -1) {
    return null;
  }
  const idStart = startIdx + LIFEOS_TAG_PREFIX.length;
  const endIdx = text.indexOf("]", idStart);
  if (endIdx === -1) {
    return null;
  }
  const id = text.slice(idStart, endIdx).trim();
  return id || null;
}

/**
 * Parses an "HH:MM" time string onto a base Date object.
 *
 * @param {Date} baseDate
 * @param {string} hhmm
 * @returns {Date|null}
 */
function parseTimeOnDate(baseDate, hhmm) {
  if (typeof hhmm !== "string") {
    return null;
  }
  const match = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(hhmm);
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    hours,
    minutes,
    0,
    0
  );
}

/**
 * Builds the Calendar event description tagged with `[LifeOS:<id>]`.
 *
 * @param {Object} block
 * @returns {string}
 */
function buildCalendarDescription(block) {
  const lines = [];
  if (block.category) {
    lines.push("Category: " + block.category);
  }
  if (block.notes && String(block.notes).trim()) {
    lines.push("", String(block.notes).trim());
  }
  lines.push("", LIFEOS_TAG_PREFIX + block.id + "]");
  return lines.join("\n").trim();
}

/**
 * Syncs Dashboard Schedule `timeBlocks` to the user's primary Google Calendar
 * for today without creating duplicates.
 *
 * @param {Array<Object>} timeBlocks
 * @returns {{ok: boolean, created: number, updated: number, deleted: number, unchanged: number, error?: string}}
 */
function syncTimeBlocksToCalendar(timeBlocks) {
  const stats = { ok: true, created: 0, updated: 0, deleted: 0, unchanged: 0 };

  try {
    const calendar = CalendarApp.getDefaultCalendar();
    if (!calendar) {
      return {
        ok: false,
        created: 0,
        updated: 0,
        deleted: 0,
        unchanged: 0,
        error: "Default calendar unavailable",
      };
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const existingEvents = calendar.getEventsForDay(today);

    /** @type {Object<string, GoogleAppsScript.Calendar.CalendarEvent>} */
    const existingById = {};

    for (let i = 0; i < existingEvents.length; i++) {
      const ev = existingEvents[i];
      const tagId = extractLifeOSId(ev.getDescription() || "");
      if (!tagId) {
        continue;
      }
      if (!existingById[tagId]) {
        existingById[tagId] = ev;
      } else {
        // Deduplicate any stray duplicate event sharing the same [LifeOS:<id>] tag
        ev.deleteEvent();
        stats.deleted++;
      }
    }

    const activeIds = {};

    for (let i = 0; i < timeBlocks.length; i++) {
      const block = timeBlocks[i];
      if (!block || !block.id || !block.title) {
        continue;
      }

      const start = parseTimeOnDate(today, block.startTime);
      let end = parseTimeOnDate(today, block.endTime);
      if (!start || !end) {
        continue;
      }

      if (end.getTime() < start.getTime()) {
        end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
      } else if (end.getTime() === start.getTime()) {
        end = new Date(start.getTime() + 30 * 60 * 1000);
      }

      const blockId = String(block.id);
      activeIds[blockId] = true;

      const title = String(block.title);
      const description = buildCalendarDescription(block);
      const existing = existingById[blockId];

      if (existing) {
        let changed = false;
        if (existing.getTitle() !== title) {
          existing.setTitle(title);
          changed = true;
        }
        if (
          existing.getStartTime().getTime() !== start.getTime() ||
          existing.getEndTime().getTime() !== end.getTime()
        ) {
          existing.setTime(start, end);
          changed = true;
        }
        if ((existing.getDescription() || "") !== description) {
          existing.setDescription(description);
          changed = true;
        }
        if (changed) {
          stats.updated++;
        } else {
          stats.unchanged++;
        }
      } else {
        calendar.createEvent(title, start, end, { description: description });
        stats.created++;
      }
    }

    // Remove today's tagged Life OS events that were deleted from the schedule
    const existingIds = Object.keys(existingById);
    for (let i = 0; i < existingIds.length; i++) {
      const id = existingIds[i];
      if (!activeIds[id]) {
        existingById[id].deleteEvent();
        stats.deleted++;
      }
    }

    return stats;
  } catch (err) {
    return {
      ok: false,
      created: stats.created,
      updated: stats.updated,
      deleted: stats.deleted,
      unchanged: stats.unchanged,
      error: err && err.message ? err.message : String(err),
    };
  }
}

/* ============================================================================
 * GOOGLE TASKS SYNC (Dashboard Checklist -> "Life OS" Task List)
 * ========================================================================== */

/**
 * Finds the "Life OS" task list or creates it if it does not exist.
 *
 * @returns {string} Task list ID
 */
function getOrCreateLifeOSTaskListId() {
  let pageToken;
  do {
    const resp = Tasks.Tasklists.list({
      maxResults: 100,
      pageToken: pageToken,
    });
    const items = resp && Array.isArray(resp.items) ? resp.items : [];
    for (let i = 0; i < items.length; i++) {
      if (items[i] && items[i].title === GOOGLE_TASKS_LIST_NAME) {
        return items[i].id;
      }
    }
    pageToken = resp ? resp.nextPageToken : undefined;
  } while (pageToken);

  const created = Tasks.Tasklists.insert({ title: GOOGLE_TASKS_LIST_NAME });
  return created.id;
}

/**
 * Fetches all tasks inside a Google Tasks list across all pages.
 *
 * @param {string} taskListId
 * @returns {Array<Object>}
 */
function listAllGoogleTasks(taskListId) {
  const all = [];
  let pageToken;
  do {
    const resp = Tasks.Tasks.list(taskListId, {
      maxResults: 100,
      showCompleted: true,
      showHidden: true,
      pageToken: pageToken,
    });
    const items = resp && Array.isArray(resp.items) ? resp.items : [];
    for (let i = 0; i < items.length; i++) {
      all.push(items[i]);
    }
    pageToken = resp ? resp.nextPageToken : undefined;
  } while (pageToken);
  return all;
}

/**
 * Formats Google Task notes with metadata and `[LifeOS:<id>]` deduplication tag.
 *
 * @param {Object} task
 * @returns {string}
 */
function buildTaskNotes(task) {
  const lines = [];
  if (task.category) {
    lines.push("Category: " + task.category);
  }
  if (task.tag) {
    lines.push("Tag: " + task.tag);
  }
  if (task.time) {
    lines.push("Time: " + task.time);
  }
  lines.push(LIFEOS_TAG_PREFIX + task.id + "]");
  return lines.join("\n");
}

/**
 * Syncs Dashboard checklist `tasks` to the "Life OS" Google Tasks list using the
 * Advanced Google Tasks service (`Tasks`), avoiding duplicates via `[LifeOS:<id>]`.
 *
 * @param {Array<Object>} tasks
 * @returns {{ok: boolean, created: number, updated: number, deleted: number, unchanged: number, error?: string}}
 */
function syncTasksToGoogleTasks(tasks) {
  const stats = { ok: true, created: 0, updated: 0, deleted: 0, unchanged: 0 };

  if (
    typeof Tasks === "undefined" ||
    !Tasks.Tasklists ||
    !Tasks.Tasks
  ) {
    return {
      ok: false,
      created: 0,
      updated: 0,
      deleted: 0,
      unchanged: 0,
      error: "Enable Advanced Service: Google Tasks API (Tasks)",
    };
  }

  try {
    const taskListId = getOrCreateLifeOSTaskListId();
    const existingTasks = listAllGoogleTasks(taskListId);

    /** @type {Object<string, Object>} */
    const existingById = {};

    for (let i = 0; i < existingTasks.length; i++) {
      const gTask = existingTasks[i];
      const tagId = extractLifeOSId((gTask && gTask.notes) || "");
      if (!tagId) {
        continue;
      }
      if (!existingById[tagId]) {
        existingById[tagId] = gTask;
      } else {
        // Remove duplicate Google Task sharing the same [LifeOS:<id>] tag
        Tasks.Tasks.remove(taskListId, gTask.id);
        stats.deleted++;
      }
    }

    const activeIds = {};

    for (let i = 0; i < tasks.length; i++) {
      const task = tasks[i];
      if (!task || !task.id || !task.title) {
        continue;
      }

      const taskId = String(task.id);
      activeIds[taskId] = true;

      const title = String(task.title);
      const notes = buildTaskNotes(task);
      const targetStatus = task.completed ? "completed" : "needsAction";
      const existing = existingById[taskId];

      if (existing) {
        const needsUpdate =
          (existing.title || "") !== title ||
          (existing.notes || "") !== notes ||
          (existing.status || "needsAction") !== targetStatus;

        if (needsUpdate) {
          const patchBody = {
            title: title,
            notes: notes,
            status: targetStatus,
          };
          if (targetStatus === "needsAction") {
            patchBody.completed = null;
          }
          Tasks.Tasks.patch(patchBody, taskListId, existing.id);
          stats.updated++;
        } else {
          stats.unchanged++;
        }
      } else {
        const insertBody = {
          title: title,
          notes: notes,
          status: targetStatus,
        };
        Tasks.Tasks.insert(insertBody, taskListId);
        stats.created++;
      }
    }

    // Delete Life OS-tagged tasks that were removed from the app
    const existingIds = Object.keys(existingById);
    for (let i = 0; i < existingIds.length; i++) {
      const id = existingIds[i];
      if (!activeIds[id]) {
        Tasks.Tasks.remove(taskListId, existingById[id].id);
        stats.deleted++;
      }
    }

    return stats;
  } catch (err) {
    return {
      ok: false,
      created: stats.created,
      updated: stats.updated,
      deleted: stats.deleted,
      unchanged: stats.unchanged,
      error: err && err.message ? err.message : String(err),
    };
  }
}
