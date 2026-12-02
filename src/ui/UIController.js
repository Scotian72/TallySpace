import { species, speciesLegend } from '../data/species.js';

// Escape any text that came from the player or a save file before putting it
// into innerHTML (captain names, imported saves, log lines).
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function clampPercent(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

const money = (n) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString()}`;

const COMPARTMENT_LABELS = {
  hull: 'Hull', engines: 'Engines', lifeSupport: 'Life Support', reactor: 'Reactor', bridge: 'Bridge', sensors: 'Sensors',
  cargoBay: 'Cargo Bay', crewQuarters: 'Crew Quarters', engineeringBay: 'Engineering Bay', weaponsBay: 'Weapons Bay', medicalBay: 'Medical Bay'
};
const CRITICAL = ['hull', 'engines', 'lifeSupport', 'reactor'];

function getCrewRole(crewMember) {
  if (crewMember.isCaptain) return 'Captain';
  const { command, engineering, navigation } = crewMember.attributes;
  if (engineering >= command && engineering >= navigation) return 'Engineer';
  if (navigation >= command && navigation >= engineering) return 'Navigator';
  return crewMember.resolve < 45 ? 'Security' : 'Operations';
}

function getSpeciesLabel(crewMember) {
  const item = species[crewMember.species] ?? species.human;
  return `${item.name} (${item.code})`;
}

function buildCrewPoolBreakdown(company) {
  const buckets = { command: [], engineering: [], navigation: [] };
  company.crew.forEach((crew) => {
    const role = getCrewRole(crew).toLowerCase();
    const key = role.includes('engineer') ? 'engineering' : role.includes('navigator') ? 'navigation' : 'command';
    buckets[key].push(crew);
  });
  return Object.entries(buckets).map(([pool, members]) => {
    const speciesCounts = members.reduce((acc, member) => {
      const key = member.species ?? 'human';
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});
    const summary = Object.entries(speciesCounts).map(([key, count]) => `${count}${species[key]?.code ?? '?'}`).join(' / ');
    return `${pool[0].toUpperCase()}${pool.slice(1)}: ${members.length}${summary ? ` (${summary})` : ''}`;
  });
}

function getCrewStatusTag(crewMember) {
  if (crewMember.fatigue >= 80) return 'Exhausted';
  if (crewMember.morale >= 80 && crewMember.loyalty >= 65) return 'Motivated';
  if (crewMember.morale <= 30 || crewMember.resolve <= 35) return 'Unstable';
  return 'Reliable';
}

function getPersonalityHint(crewMember) {
  if (crewMember.riskTolerance <= 35 || crewMember.traits.includes('Cautious')) return 'Prefers safe routes';
  if (crewMember.riskTolerance >= 70 || crewMember.traits.includes('Reckless')) return 'Pushes for risky contracts';
  if (crewMember.fatigue >= 70) return 'Needs rest soon';
  if (crewMember.traits.includes('Loyal')) return 'Committed to the company';
  return 'Balanced decision-maker';
}

function parseLogEntry(entry) {
  const match = entry.match(/^Day (\d+):\s*(.*)$/);
  if (!match) return { day: 'Unknown', message: entry };
  return { day: Number(match[1]), message: match[2] };
}

function getLogIcon(message) {
  const lower = message.toLowerCase();
  if (lower.includes('cannot') || lower.includes('blocked') || lower.includes('stranded') || lower.includes('failed') || lower.includes('warning') || lower.includes('quit')) return '⚠️';
  if (lower.includes('paid') || lower.includes('cost') || lower.includes('earned') || lower.includes('cash') || lower.includes('payout')) return '💰';
  if (lower.includes('travel') || lower.includes('departed') || lower.includes('arrived') || lower.includes('eta') || lower.includes('transit')) return '🚀';
  if (lower.includes('crew') || lower.includes('captain') || lower.includes('morale') || lower.includes('fatigue') || lower.includes('level')) return '👨‍🚀';
  if (lower.includes('repair') || lower.includes('integrity') || lower.includes('wear') || lower.includes('overhaul')) return '🔧';
  return '•';
}

const $ = (id) => document.getElementById(id);

export default class UIController {
  constructor() {
    this.titleEl = $('game-title');
    this.buildEl = $('build-status');
    this.statusMessageEl = $('status-message');
    this.dayEl = $('current-day');
    this.cashEl = $('company-cash');
    this.shipCountEl = $('ship-count');
    this.crewCountEl = $('crew-count');
    this.alertBannerEl = $('alert-banners');
    this.loopHintEl = $('player-loop-hint');

    this.commandShipNameEl = $('command-ship-name');
    this.commandLocationEl = $('command-location');
    this.commandCaptainEl = $('command-captain');
    this.commandStatusEl = $('command-status');
    this.commandActiveContractEl = $('command-active-contract');
    this.commandBurnEl = $('command-burn');
    this.commandProjectionEl = $('command-projection');
    this.commandTravelHeadlineEl = $('travel-headline');
    this.commandTravelEtaEl = $('travel-eta');
    this.commandProgressFillEl = $('command-progress-fill');
    this.commandProgressLabelEl = $('command-progress-label');
    this.commandMissionPhaseEl = $('command-mission-phase');

    this.shipFuelEl = $('ship-fuel');
    this.locationEl = $('ship-location');
    this.readinessEl = $('ship-readiness');
    this.integrityEl = $('ship-integrity');
    this.shipModeSelect = $('ship-mode');
    this.wageBurdenEl = $('wage-burden');
    this.compartmentsEl = $('ship-compartments');

    this.dailyWagesEl = $('fin-daily-wages');
    this.recentFuelEl = $('fin-fuel-cost');
    this.recentRepairEl = $('fin-repair-cost');
    this.netTenDaysEl = $('fin-net-10');
    this.bankruptProjectionEl = $('fin-bankrupt');

    this.logEl = $('event-log');
    this.companyCrewEl = $('company-crew');
    this.recruitmentEl = $('recruitment-list');
    this.contractBoardEl = $('contract-board');
    this.contractBriefingEl = $('mission-briefing');
    this.systemDescEl = $('system-description');
    this.destinationsEl = $('destinations-list');
    this.missionsBadgeEl = $('missions-badge');

    this.advanceOneBtn = $('advance-1-day');
    this.advanceTenBtn = $('advance-10-days');
    this.restCrewBtn = $('rest-crew');
    this.refuelShipBtn = $('refuel-ship');
    this.repairBtns = [...document.querySelectorAll('[data-repair-scope]')];

    this.botStatusEl = $('bot-status');
    this.botDayEl = $('bot-day');
    this.botActionEl = $('bot-action');
    this.botFailureEl = $('bot-failure');
    this.botSummaryEl = $('bot-summary');

    this.selectedContractId = null;
    this.tabEls = [...document.querySelectorAll('.tab-btn')];
    this.panelEls = [...document.querySelectorAll('.tab-panel')];
    this.bindTabs();
  }

  bindTabs() {
    const show = (tab) => {
      this.tabEls.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
      this.panelEls.forEach((p) => p.classList.toggle('active', p.dataset.panel === tab));
    };
    this.tabEls.forEach((btn) => btn.addEventListener('click', () => show(btn.dataset.tab)));
    this.showTab = show;
    show('command');
  }

  setTitle(text) { this.titleEl.textContent = text; }
  setBuild(version) { if (this.buildEl) this.buildEl.textContent = `Build ${version}`; }
  setStatus(message) { this.statusMessageEl.textContent = message; }

  // ---------------------------------------------------------------- binding

  bindAdvanceHandlers(onAdvanceOne, onAdvanceTen) {
    this.advanceOneBtn?.addEventListener('click', onAdvanceOne);
    this.advanceTenBtn?.addEventListener('click', onAdvanceTen);
  }

  bindCrewActions({ onHire, onAssignCaptain }) {
    this.recruitmentEl?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="hire"]');
      if (button) onHire(Number(button.dataset.index));
    });
    this.companyCrewEl?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="assign-captain"]');
      if (button) onAssignCaptain(Number(button.dataset.index));
    });
  }

  bindShipActions({ onRestCrew, onChangeShipMode, onRefuelShip, onRepairShip, onTravel }) {
    this.restCrewBtn?.addEventListener('click', onRestCrew);
    this.refuelShipBtn?.addEventListener('click', onRefuelShip);
    this.repairBtns.forEach((btn) => btn.addEventListener('click', () => onRepairShip(btn.dataset.repairScope)));
    this.shipModeSelect?.addEventListener('change', (event) => onChangeShipMode(event.target.value));
    this.destinationsEl?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="travel"]');
      if (button) onTravel(button.dataset.destination);
    });
  }

  bindContractActions({ onSelectContract, onAcceptContract }) {
    this.contractBoardEl?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="select-contract"]');
      if (!button) return;
      this.selectedContractId = button.dataset.id;
      onSelectContract(this.selectedContractId);
    });
    this.contractBriefingEl?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action="accept-selected-contract"]');
      if (!button || !this.selectedContractId) return;
      onAcceptContract(this.selectedContractId);
    });
  }

  bindExportActions({ onExportData, onCopyExportData }) {
    $('export-data')?.addEventListener('click', onExportData);
    $('copy-export-json')?.addEventListener('click', onCopyExportData);
  }

  bindSaveActions({ onSave, onDownload, onImport, onNewGame }) {
    $('save-game')?.addEventListener('click', onSave);
    $('download-save')?.addEventListener('click', onDownload);
    $('import-save')?.addEventListener('click', onImport);
    $('new-game')?.addEventListener('click', onNewGame);
  }

  bindDevToolsActions({ onRunBot30, onRunBot100, onRunBot365, onExportBotReport }) {
    $('run-bot-30')?.addEventListener('click', onRunBot30);
    $('run-bot-100')?.addEventListener('click', onRunBot100);
    $('run-bot-365')?.addEventListener('click', onRunBot365);
    $('export-bot-report')?.addEventListener('click', onExportBotReport);
  }

  // ---------------------------------------------------------- start screens

  renderContinueScreen(rootEl, info, { onContinue, onNewGame, onDownload }) {
    const saved = info.savedAt ? new Date(info.savedAt).toLocaleString() : 'unknown time';
    rootEl.innerHTML = `<section class="panel continue-panel">
      <h2>Welcome back, Captain</h2>
      <div class="save-card">
        <p class="save-card__ship">${esc(info.shipName)}</p>
        <p>Captain ${esc(info.captainName)} • Day ${esc(info.day)} • ${money(info.cash)}</p>
        <p class="subtext">Last saved ${esc(saved)}</p>
      </div>
      <div class="controls">
        <button id="continue-session" type="button">Continue</button>
        <button id="download-old-save" type="button" class="btn-secondary">Download Save</button>
        <button id="reset-session" type="button" class="btn-danger">New Game</button>
      </div>
    </section>`;
    rootEl.querySelector('#continue-session').addEventListener('click', onContinue);
    rootEl.querySelector('#download-old-save').addEventListener('click', onDownload);
    rootEl.querySelector('#reset-session').addEventListener('click', onNewGame);
  }

  renderLoadError(rootEl, message, { onNewGame, onImport }) {
    rootEl.innerHTML = `<section class="panel">
      <h2>Couldn't load your saved game</h2>
      <p class="warning">${esc(message)}</p>
      <div class="controls">
        <button id="error-import" type="button">Import Save File</button>
        <button id="error-new" type="button" class="btn-danger">Start New Game</button>
      </div></section>`;
    rootEl.querySelector('#error-import').addEventListener('click', onImport);
    rootEl.querySelector('#error-new').addEventListener('click', onNewGame);
  }

  // ---------------------------------------------------------------- dev tools

  setBotReport(report, status) {
    if (this.botStatusEl) this.botStatusEl.textContent = report.stopReason;
    if (this.botDayEl) this.botDayEl.textContent = `${report.daysCompleted}/${report.daysRequested}`;
    if (this.botActionEl) this.botActionEl.textContent = status.lastAction ?? '-';
    if (this.botFailureEl) this.botFailureEl.textContent = report.invariantFailures[0]?.reasons.join(' | ') || '-';
    if (this.botSummaryEl) {
      this.botSummaryEl.innerHTML = `
        <p><strong>Cash:</strong> ${money(report.startCash)} → ${money(report.finalCash)} (lowest ${money(report.lowestCash)})</p>
        <p><strong>Missions:</strong> ${report.missionsSucceeded} success • ${report.missionsPartial} partial • ${report.missionsFailed} failed</p>
        <p><strong>Ship:</strong> hull ${report.finalIntegrity}% • fuel ${report.finalFuel} • crew ${report.finalCrew}</p>
        <p><strong>Upkeep:</strong> ${report.refuelsPerformed} refuels • ${report.repairsPerformed} repairs • ${report.restsPerformed} rests</p>`;
    }
  }

  // ------------------------------------------------------------------ render

  renderState({ day, company, systemsById, contracts, metrics, selectedContractId, session }) {
    const ship = company.fleet[0];
    const currentSystem = systemsById[ship.location];
    this.selectedContractId = selectedContractId ?? null;

    this.dayEl.textContent = String(day);
    this.cashEl.textContent = money(company.cash);
    this.cashEl.classList.toggle('negative', company.cash < 0);
    this.shipCountEl.textContent = String(company.fleet.length);
    this.crewCountEl.textContent = `${company.crew.length} / ${ship.maxCrew ?? '?'}`;

    this.loopHintEl.textContent = ship.travelPlan
      ? 'In transit: press Advance Day until you arrive. Keep an eye on crew fatigue.'
      : 'Docked: pick a contract on the Missions tab → Accept → Advance days until it pays out. Refuel and repair between jobs.';

    this.renderAlerts(metrics.alerts);
    this.renderCommandStatus(ship, systemsById, metrics);
    this.renderShip(ship, currentSystem, metrics, session);
    this.renderFinancials(metrics);
    this.renderDestinations(ship, currentSystem, systemsById, session);
    this.renderCompanyCrew(company);
    this.renderRecruitment(company);
    this.renderContracts(contracts, systemsById, this.selectedContractId, session);
    if (this.missionsBadgeEl) this.missionsBadgeEl.textContent = String(contracts.length);
    this.renderMissionBriefing(contracts, systemsById, ship, this.selectedContractId, session);
    this.renderEvents(company);
  }

  renderAlerts(alerts) {
    this.alertBannerEl.innerHTML = '';
    alerts.forEach((alert) => {
      const item = document.createElement('div');
      item.className = `alert alert--${alert.level}`;
      item.textContent = `${alert.label}: ${alert.message}`;
      this.alertBannerEl.appendChild(item);
    });
  }

  renderCommandStatus(ship, systemsById, metrics) {
    const currentSystem = systemsById[ship.location];
    this.commandShipNameEl.textContent = ship.name;
    this.commandLocationEl.textContent = ship.travelPlan ? `In transit from ${currentSystem?.name}` : currentSystem?.name ?? 'Unknown';
    this.commandCaptainEl.textContent = ship.captain ? `${ship.captain.name} — ${ship.captain.archetype}` : 'No captain assigned';
    this.commandStatusEl.textContent = metrics.commandState;
    this.commandStatusEl.className = `command-status-text command-${metrics.commandState.toLowerCase().replace(/\s+/g, '-')}`;

    if (ship.activeContract) {
      const c = ship.activeContract;
      const remaining = ship.travelPlan?.daysRemaining ?? c.durationDays;
      this.commandActiveContractEl.innerHTML = `<strong>${esc(c.type)}</strong> → ${esc(systemsById[c.destination].name)}<br>Days remaining: ${remaining} • Payout: ${money(c.payout)} • Risk: ${c.risk}`;
    } else {
      this.commandActiveContractEl.textContent = 'No active contract';
    }
    if (this.commandMissionPhaseEl) this.commandMissionPhaseEl.textContent = ship.activeContract ? 'EN ROUTE' : this.selectedContractId ? 'SELECTED' : ship.travelPlan ? 'TRAVELING' : 'IDLE';

    this.commandBurnEl.textContent = `${money(metrics.dailyBurn)}/day`;
    this.commandProjectionEl.textContent = metrics.netProjection;
    this.commandProjectionEl.className = `projection ${metrics.netProjectionType}`;
    this.commandTravelHeadlineEl.textContent = metrics.travelHeadline;
    this.commandTravelEtaEl.textContent = metrics.travelEta;
    this.commandProgressFillEl.style.width = `${clampPercent(metrics.progressPercent)}%`;
    this.commandProgressLabelEl.textContent = `${clampPercent(metrics.progressPercent)}% complete`;
  }

  renderShip(ship, currentSystem, metrics, session) {
    const missingFuel = ship.fuelCapacity - ship.fuel;
    this.shipFuelEl.textContent = `${ship.fuel}/${ship.fuelCapacity} (one jump ≈ ${metrics.jumpFuelCost})`;
    this.locationEl.textContent = currentSystem?.name ?? 'Unknown';
    this.readinessEl.textContent = ship.getReadiness();
    this.integrityEl.textContent = `${ship.integrity}%`;
    this.wageBurdenEl.textContent = `${money(metrics.dailyWages)}/day`;
    this.systemDescEl.textContent = currentSystem?.description ?? '-';
    this.shipModeSelect.value = ship.operationMode ?? 'NORMAL';

    const docked = !ship.travelPlan;
    this.refuelShipBtn.textContent = missingFuel > 0 ? `Refuel (${money(missingFuel * currentSystem.fuelPrice)} to fill)` : 'Refuel (full)';
    this.refuelShipBtn.disabled = !docked || missingFuel <= 0;
    this.repairBtns.forEach((btn) => {
      const q = metrics.repairQuotes[btn.dataset.repairScope];
      const label = btn.dataset.label;
      btn.textContent = q.damage > 0 ? `${label} (${q.damage} pts • ${money(q.fullCost)})` : `${label} (done)`;
      btn.disabled = !docked || q.damage <= 0;
      btn.title = `$${q.costPerPoint}/point here. If you can't afford it all, you get as many points as your cash covers.`;
    });
    const restCost = Math.round(metrics.dailyWages * 0.65);
    this.restCrewBtn.textContent = `Rest Crew (${money(restCost)})`;

    if (this.compartmentsEl) {
      this.compartmentsEl.innerHTML = Object.entries(ship.compartments)
        .sort(([a], [b]) => (CRITICAL.includes(b) - CRITICAL.includes(a)))
        .map(([key, value]) => {
          const tone = value < 40 ? 'danger' : value < 70 ? 'warn' : '';
          return `<label>${esc(COMPARTMENT_LABELS[key] ?? key)}${CRITICAL.includes(key) ? ' ★' : ''} <span>${value}</span></label><div class="mini-bar ${tone}"><span style="width:${clampPercent(value)}%"></span></div>`;
        }).join('');
    }
  }

  renderFinancials(metrics) {
    this.dailyWagesEl.textContent = `${money(metrics.dailyWages)}/day`;
    this.recentFuelEl.textContent = `${money(metrics.recentFuelCost)} (10d)`;
    this.recentRepairEl.textContent = `${money(metrics.recentRepairCost)} (10d)`;
    this.netTenDaysEl.textContent = `${metrics.netIncome10Days >= 0 ? '+' : ''}${money(metrics.netIncome10Days)}`;
    this.bankruptProjectionEl.textContent = metrics.bankruptProjection;
  }

  renderDestinations(ship, currentSystem, systemsById, session) {
    this.destinationsEl.innerHTML = '';
    const blocker = ship.activeContract ? 'On contract' : session.getLaunchBlocker(session.getJumpFuelCost());
    (currentSystem?.connectedSystems ?? []).forEach((id) => {
      const d = systemsById[id];
      const li = document.createElement('li');
      li.className = 'card';
      li.innerHTML = `<div><strong>${esc(d.name)}</strong><p>Security ${d.security} • Fuel $${d.fuelPrice}/unit • Repairs ×${d.repairCostModifier}</p><p class="subtext">${esc(d.description)}</p></div>
        <button data-action="travel" data-destination="${esc(d.id)}" ${blocker ? 'disabled' : ''} title="${esc(blocker ?? `Burns about ${session.getJumpFuelCost()} fuel, 1–3 days`)}">Travel</button>`;
      this.destinationsEl.appendChild(li);
    });
  }

  renderCompanyCrew(company) {
    this.companyCrewEl.innerHTML = '';
    company.crew.forEach((c, index) => {
      const item = document.createElement('li');
      item.className = `crew-card${c.isCaptain ? ' crew-card--captain' : ''}`;
      item.innerHTML = `<div class="crew-meta${c.fatigue >= 80 ? ' crew-card--fatigued' : ''}">
          <div class="crew-head"><strong>${esc(c.name)}</strong><span class="tag">${getCrewStatusTag(c)}</span></div>
          <p class="subtext">${esc(c.archetype)} • ${getSpeciesLabel(c)} • Role: ${getCrewRole(c)}</p>
          <p>Personality: ${getPersonalityHint(c)}</p>
          <p>Traits: ${esc(c.traits.join(', '))}</p>
          <div class="mini-bars">
            <label>Morale <span>${c.morale}</span></label><div class="mini-bar"><span style="width:${clampPercent(c.morale)}%"></span></div>
            <label>Fatigue <span>${c.fatigue}</span></label><div class="mini-bar danger"><span style="width:${clampPercent(c.fatigue)}%"></span></div>
            <label>Loyalty <span>${c.loyalty}</span></label><div class="mini-bar loyalty"><span style="width:${clampPercent(c.loyalty)}%"></span></div>
          </div>
          <p class="subtext">Lvl ${c.level} • Wage $${c.wage}/day • Cmd ${c.attributes.command} • Nav ${c.attributes.navigation} • Eng ${c.attributes.engineering}</p>
        </div>
        ${c.isCaptain ? '<span class="tag tag--captain">Captain</span>' : `<button type="button" data-action="assign-captain" data-index="${index}">Make Captain</button>`}`;
      this.companyCrewEl.appendChild(item);
    });
  }

  renderRecruitment(company) {
    this.recruitmentEl.innerHTML = '';
    const pools = buildCrewPoolBreakdown(company);
    const pool = document.createElement('li');
    pool.className = 'crew-card';
    pool.innerHTML = `<div><strong>Crew Pools</strong><p class="subtext">${pools.join(' • ')}</p><p class="subtext">Legend: ${speciesLegend.join(' | ')}</p><p class="subtext">New candidates arrive every 5 days. Hiring costs one day's wage up front.</p></div>`;
    this.recruitmentEl.appendChild(pool);
    company.availableCrew.slice(0, 5).forEach((c, index) => {
      const item = document.createElement('li');
      item.className = 'crew-card';
      item.innerHTML = `<div><strong>${esc(c.name)}</strong><p class="subtext">${esc(c.archetype)} • ${getSpeciesLabel(c)}</p><p>Traits: ${esc(c.traits.join(', '))}</p><p>Role fit: ${esc(c.rolePreference)} • Cmd ${c.attributes.command} • Nav ${c.attributes.navigation} • Eng ${c.attributes.engineering}</p><p class="subtext">${esc(c.personalHistory)}</p><p>Wage $${c.wage}/day</p></div><button type="button" data-action="hire" data-index="${index}">Hire</button>`;
      this.recruitmentEl.appendChild(item);
    });
    if (!company.availableCrew.length) {
      const item = document.createElement('li');
      item.textContent = 'No candidates currently available.';
      this.recruitmentEl.appendChild(item);
    }
  }

  renderContracts(contracts, systemsById, selectedContractId, session) {
    this.contractBoardEl.innerHTML = '';
    contracts.forEach((c) => {
      const riskBand = c.risk >= 70 ? 'HIGH' : c.risk >= 40 ? 'MODERATE' : 'LOW';
      const blocker = session.getContractBlocker(c);
      const item = document.createElement('li');
      item.className = `card${selectedContractId === c.id ? ' card--selected' : ''}`;
      item.innerHTML = `<div><strong>${esc(c.type)}</strong> <span class="tag risk-${riskBand.toLowerCase()}">${riskBand} RISK</span>
        <p>${esc(systemsById[c.origin].name)} → ${esc(systemsById[c.destination].name)}</p>
        <p>Pays ${money(c.payout)} • ${c.durationDays} day(s) • Risk ${c.risk} • Expires day ${c.expiryDay}</p>
        ${blocker ? `<p class="warning">⚠ ${esc(blocker)}</p>` : ''}</div>
        <button data-action="select-contract" data-id="${esc(c.id)}">${selectedContractId === c.id ? 'Selected' : 'View'}</button>`;
      this.contractBoardEl.appendChild(item);
    });
    if (!contracts.length) {
      const item = document.createElement('li');
      item.textContent = session.ship.travelPlan ? 'In transit — the board updates when you dock.' : 'No contracts posted here right now. Wait a day or travel to another system.';
      this.contractBoardEl.appendChild(item);
    }
  }

  renderMissionBriefing(contracts, systemsById, ship, selectedContractId, session) {
    const c = contracts.find((x) => x.id === selectedContractId);
    if (!c) {
      this.contractBriefingEl.innerHTML = '<p class="subtext">Select a contract to view its mission briefing.</p>';
      return;
    }
    const command = ship.captain?.attributes.command ?? 50;
    const successChance = Math.min(100, Math.max(20, 90 - c.risk + Math.round(command / 5)));
    const speed = ship.getOperationModeModifiers().speedMultiplier;
    const voyageDays = Math.max(1, Math.ceil(c.durationDays / speed));
    const wageCost = session.dailyWages * voyageDays;
    const fuelCost = session.getJumpFuelCost();
    const blocker = session.getContractBlocker(c);
    this.contractBriefingEl.innerHTML = `
      <h3>MISSION BRIEFING</h3>
      <p><strong>Route:</strong> ${esc(systemsById[c.origin].name)} → ${esc(systemsById[c.destination].name)}</p>
      <p><strong>Voyage:</strong> ${voyageDays} day(s) in ${ship.operationMode} mode • burns ~${fuelCost} fuel (need ${Math.max(fuelCost, c.requiredFuelMinimum)} aboard)</p>
      <p><strong>Pay:</strong> ${money(c.payout)} on success • ${money(c.payout * 0.55)} if partial • nothing if it fails</p>
      <p><strong>Success chance:</strong> ~${successChance}% with your captain (risk ${c.risk})</p>
      <p><strong>Wages during the trip:</strong> ${money(wageCost)} → best-case profit ${money(c.payout - wageCost)}</p>
      ${blocker ? `<p class="warning">⚠ Can't accept: ${esc(blocker)}</p>` : '<p class="subtext">Accepting launches the ship immediately.</p>'}
      <button data-action="accept-selected-contract" ${blocker ? 'disabled' : ''}>ACCEPT &amp; LAUNCH</button>`;
  }

  renderEvents(company) {
    this.logEl.innerHTML = '';
    const grouped = new Map();
    company.eventLog.slice(0, 60).forEach((entry) => {
      const parsed = parseLogEntry(entry);
      if (!grouped.has(parsed.day)) grouped.set(parsed.day, []);
      grouped.get(parsed.day).push(parsed.message);
    });
    grouped.forEach((messages, day) => {
      const dayItem = document.createElement('li');
      dayItem.className = 'event-day';
      dayItem.innerHTML = `<strong>Day ${esc(day)}</strong><ul>${messages.map((m) => `<li>${getLogIcon(m)} ${esc(m)}</li>`).join('')}</ul>`;
      this.logEl.appendChild(dayItem);
    });
  }
}
