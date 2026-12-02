// Browser entry point: wires the DOM to a GameSession. All game rules live in
// src/engine/GameSession.js; this file only handles screens, saving, and input.
import GameSession, { REPAIR_LABELS } from './engine/GameSession.js';
import RNG, { makeSeed } from './engine/RNG.js';
import { GAME_VERSION, SAVE_KEY, LEGACY_SAVE_KEYS, BOT_SEED } from './constants.js';
import { systemById } from './data/systems.js';
import UIController from './ui/UIController.js';
import NewGameUI from './ui/NewGameUI.js';
import { generateCompanionCandidates } from './data/companionTemplates.js';
import AutoplayBot from './testing/AutoplayBot.js';

const ui = new UIController();
const rootEl = document.getElementById('new-game-root');
const shellEl = document.getElementById('game-shell');
let session = null;
let latestBotReport = null;
let duplicateUiIds = [];

// ------------------------------------------------------------ persistence

function storage() {
  try { return window.localStorage; } catch { return null; }
}

function readSave() {
  const raw = storage()?.getItem(SAVE_KEY);
  if (!raw) return null;
  return JSON.parse(raw);
}

function writeSave() {
  if (!session) return false;
  try {
    storage()?.setItem(SAVE_KEY, JSON.stringify(session.toSave()));
    return true;
  } catch (error) {
    ui.setStatus(`Autosave failed: ${error.message}`);
    return false;
  }
}

function clearSave() {
  try { storage()?.removeItem(SAVE_KEY); } catch { /* storage unavailable */ }
}

function downloadJson(json, filename) {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function pickSaveFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      resolve(file ? await file.text() : null);
    });
    input.click();
  });
}

// ---------------------------------------------------------------- render

function render() {
  if (!session) return;
  ui.renderState({
    day: session.day,
    company: session.company,
    systemsById: systemById,
    contracts: session.contractBoard.contracts,
    metrics: session.getMetrics(),
    selectedContractId: session.selectedContractId,
    session
  });
}

// Every player action goes through here: one status update, one autosave,
// one render — instead of re-rendering on every log line.
function commit(result) {
  if (result?.message) ui.setStatus(result.message);
  writeSave();
  render();
}

// ---------------------------------------------------------------- actions

const actions = {
  advanceOne: () => {
    session.lastMessage = '';
    session.advanceDay();
    commit({ message: `Day ${session.day}. ${session.lastMessage}`.trim() });
  },
  advanceTen: () => {
    const start = session.day;
    const wasSolvent = session.company.cash >= 0;
    const hadCaptain = Boolean(session.ship.captain);
    const wasMoving = Boolean(session.ship.travelPlan);
    session.lastMessage = '';
    for (let i = 0; i < 10; i += 1) {
      session.advanceDay();
      // Stop early when something important happens so it isn't skipped past:
      // a contract resolves, the ship docks, the company goes into debt, or
      // the captain quits.
      if (session.lastMessage) break;
      if (wasMoving && !session.ship.travelPlan) { session.lastMessage = `${session.ship.name} docked at ${session.currentSystem.name}.`; break; }
      if (wasSolvent && session.company.cash < 0) { session.lastMessage = 'Cash went negative — stopping so you can react.'; break; }
      if (hadCaptain && !session.ship.captain) { session.lastMessage = 'Your captain quit! Assign a new one on the Crew tab.'; break; }
    }
    commit({ message: `Advanced ${session.day - start} day(s) to day ${session.day}. ${session.lastMessage}`.trim() });
  },
  hire: (index) => commit(session.hireCrew(index)),
  assignCaptain: (index) => commit(session.assignCaptain(index)),
  restCrew: () => commit(session.restCrew()),
  refuel: () => commit(session.refuel()),
  repair: (scope) => commit(session.repairShip(scope)),
  setMode: (mode) => commit(session.setShipMode(mode)),
  travel: (id) => commit(session.travel(id)),
  selectContract: (id) => commit(session.selectContract(id)),
  acceptContract: (id) => commit(session.acceptContract(id))
};

function saveGame() {
  if (writeSave()) ui.setStatus(`Game saved (day ${session.day}). The game also autosaves after every action.`);
}

function downloadSave() {
  downloadJson(JSON.stringify(session.toSave(), null, 2), `tallyspace_save_day${session.day}.json`);
  ui.setStatus('Save file downloaded. Use Import Save to load it on any device.');
}

async function importSave() {
  const text = await pickSaveFile();
  if (!text) return;
  try {
    const loaded = GameSession.fromSave(JSON.parse(text));
    startSession(loaded, `Imported save — day ${loaded.day}.`);
  } catch (error) {
    ui.setStatus(`Import failed: ${error.message}`);
    window.alert(`Could not import that file:\n${error.message}`);
  }
}

function exportReport() {
  downloadJson(JSON.stringify(session.exportReport(), null, 2), 'tallyspace_report.json');
  ui.setStatus('Game report exported to tallyspace_report.json.');
}

async function copyReport() {
  const json = JSON.stringify(session.exportReport(), null, 2);
  try {
    await navigator.clipboard.writeText(json);
    ui.setStatus('Copied report JSON to clipboard.');
  } catch {
    downloadJson(json, 'tallyspace_report.json');
    ui.setStatus('Clipboard unavailable — report downloaded instead.');
  }
}

function requestNewGame() {
  const proceed = window.confirm('Start a new game? Your current company will be deleted. (Use Download Save first if you want to keep it.)');
  if (!proceed) return;
  clearSave();
  session = null;
  showNewGame();
}

// The bot plays a copy of the current game; your game is untouched.
function runBot(days) {
  const bot = new AutoplayBot({ snapshot: session.toSave(), seed: BOT_SEED, uniqueUiIds: duplicateUiIds });
  latestBotReport = bot.run(days);
  ui.setBotReport(latestBotReport, bot.getStatus());
  ui.setStatus(`Bot simulated ${latestBotReport.daysCompleted}/${days} days on a copy of your game: ${latestBotReport.stopReason}.`);
}

function exportBotReport() {
  if (!latestBotReport) return ui.setStatus('Run the bot first.');
  downloadJson(JSON.stringify(latestBotReport, null, 2), 'tallyspace_bot_report.json');
  ui.setStatus('Bot report exported.');
}

function bindOnce() {
  ui.bindAdvanceHandlers(actions.advanceOne, actions.advanceTen);
  ui.bindCrewActions({ onHire: actions.hire, onAssignCaptain: actions.assignCaptain });
  ui.bindShipActions({ onRestCrew: actions.restCrew, onChangeShipMode: actions.setMode, onRefuelShip: actions.refuel, onRepairShip: actions.repair, onTravel: actions.travel });
  ui.bindContractActions({ onSelectContract: actions.selectContract, onAcceptContract: actions.acceptContract });
  ui.bindExportActions({ onExportData: exportReport, onCopyExportData: copyReport });
  ui.bindSaveActions({ onSave: saveGame, onDownload: downloadSave, onImport: importSave, onNewGame: requestNewGame });
  ui.bindDevToolsActions({ onRunBot30: () => runBot(30), onRunBot100: () => runBot(100), onRunBot365: () => runBot(365), onExportBotReport: exportBotReport });
}

// ---------------------------------------------------------------- screens

function startSession(newSession, message) {
  session = newSession;
  rootEl.hidden = true;
  shellEl.hidden = false;
  ui.setTitle(session.company.name);
  writeSave();
  render();
  ui.setStatus(message);
}

function showNewGame() {
  rootEl.hidden = false;
  shellEl.hidden = true;
  const rng = new RNG(makeSeed());
  const candidates = generateCompanionCandidates(rng, 5);
  new NewGameUI({
    rootEl,
    candidates,
    onImport: importSave,
    onStart: (setup) => {
      const created = GameSession.newGame({ rng, setup, companionCandidates: candidates });
      startSession(created, `Welcome aboard, Captain ${setup.captainName}. Pick a contract on the Missions tab to start earning.`);
    }
  }).mount();
}

function showContinue(save) {
  const info = GameSession.describeSave(save);
  rootEl.hidden = false;
  shellEl.hidden = true;
  ui.renderContinueScreen(rootEl, info, {
    onContinue: () => {
      try {
        startSession(GameSession.fromSave(save), `Welcome back. Resumed day ${save.day}.`);
      } catch (error) {
        showLoadError(error);
      }
    },
    onNewGame: () => {
      if (!window.confirm('Delete this saved company and start over?')) return;
      clearSave();
      showNewGame();
    },
    onDownload: () => downloadJson(JSON.stringify(save, null, 2), `tallyspace_save_day${save.day}.json`)
  });
}

function showLoadError(error) {
  rootEl.hidden = false;
  shellEl.hidden = true;
  ui.renderLoadError(rootEl, error.message, {
    onNewGame: () => { clearSave(); showNewGame(); },
    onImport: importSave
  });
}

function validateUniqueIds() {
  const counts = {};
  document.querySelectorAll('[id]').forEach((el) => { counts[el.id] = (counts[el.id] ?? 0) + 1; });
  duplicateUiIds = Object.entries(counts).filter(([, n]) => n > 1).map(([id]) => id);
  if (duplicateUiIds.length) console.warn('Duplicate IDs detected:', duplicateUiIds);
}

function bootstrap() {
  ui.setBuild(GAME_VERSION);
  validateUniqueIds();
  bindOnce();
  // Saves from before v1.1 could never be loaded; drop them.
  LEGACY_SAVE_KEYS.forEach((key) => { try { storage()?.removeItem(key); } catch { /* ignore */ } });

  let save = null;
  try {
    save = readSave();
  } catch (error) {
    showLoadError(new Error(`Saved game is corrupted (${error.message}).`));
    return;
  }
  if (save) showContinue(save);
  else showNewGame();
}

bootstrap();
