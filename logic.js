/**
 * HoopAnalytics Pro - Logic Controller
 * Handles State, Events, and UI Updates - Updated for v2 (Data Entry)
 */

// --- State Management ---
const gameState = {
    teams: {
        myTeam: {
            name: "MY TEAM",
            // Default Roster
            players: [
                { id: 'p1', name: 'Curry', number: 30, points: 0, fga: 0, fgm: 0, fg3a: 0, fg3m: 0, fta: 0, ftm: 0, orb: 0, drb: 0, tov: 0, ast: 0, stl: 0, blk: 0, pf: 0, min: 0, pm: 0, active: false, subLogs: [] },
                { id: 'p2', name: 'Klay', number: 11, points: 0, fga: 0, fgm: 0, fg3a: 0, fg3m: 0, fta: 0, ftm: 0, orb: 0, drb: 0, tov: 0, ast: 0, stl: 0, blk: 0, pf: 0, min: 0, pm: 0, active: false, subLogs: [] },
                { id: 'p3', name: 'Dray', number: 23, points: 0, fga: 0, fgm: 0, fg3a: 0, fg3m: 0, fta: 0, ftm: 0, orb: 0, drb: 0, tov: 0, ast: 0, stl: 0, blk: 0, pf: 0, min: 0, pm: 0, active: false, subLogs: [] },
                { id: 'p4', name: 'Wiggs', number: 22, points: 0, fga: 0, fgm: 0, fg3a: 0, fg3m: 0, fta: 0, ftm: 0, orb: 0, drb: 0, tov: 0, ast: 0, stl: 0, blk: 0, pf: 0, min: 0, pm: 0, active: false, subLogs: [] },
                { id: 'p5', name: 'Loon', number: 5, points: 0, fga: 0, fgm: 0, fg3a: 0, fg3m: 0, fta: 0, ftm: 0, orb: 0, drb: 0, tov: 0, ast: 0, stl: 0, blk: 0, pf: 0, min: 0, pm: 0, active: false, subLogs: [] }
            ],
            stats: {
                points: 0, fga: 0, fgm: 0, fg3a: 0, fg3m: 0, fta: 0, ftm: 0,
                orb: 0, drb: 0, tov: 0, ast: 0, stl: 0, blk: 0, pf: 0
            }
        },
        opponent: {
            name: "OPPONENT",
            score: 0
        }
    },
    isHome: true,
    currentSelection: {
        player: 'p1', // Default to first player
        location: null
    },
    shots: [] // Array of {x, y, result, type, playerId}
};

// Load from LocalStorage if available
const saved = localStorage.getItem('hoop_state_v1');
if (saved) {
    const parsed = JSON.parse(saved);
    // State Migration: Convert home/away to myTeam/opponent
    if (parsed.teams.home && !parsed.teams.myTeam) {
        gameState.teams.myTeam = parsed.teams.home;
        gameState.teams.opponent = parsed.teams.away;
        // Map score to opponent.score if necessary
        if (gameState.teams.opponent && gameState.teams.opponent.score === undefined) {
            gameState.teams.opponent.score = parsed.teams.away.score || 0;
        }
    } else {
        gameState.teams = parsed.teams;
    }

    gameState.isHome = parsed.isHome !== undefined ? parsed.isHome : true;
    gameState.shots = parsed.shots || [];

    // Ensure players have pm property
    gameState.teams.myTeam.players.forEach(p => {
        if (p.pm === undefined) p.pm = 0;
    });

    // ensure selection is valid
    if (!gameState.teams.myTeam.players.find(p => p.id === gameState.currentSelection.player)) {
        gameState.currentSelection.player = gameState.teams.myTeam.players[0]?.id;
    }
}

// --- DOM Elements ---
const ui = {
    canvas: document.getElementById('court-canvas'),
    scoreHome: document.getElementById('home-score'),
    scoreAway: document.getElementById('away-score'),
    nameHome: document.getElementById('home-name'),
    nameAway: document.getElementById('away-name'),

    // Mini Stats (Tracker)
    miniPts: document.getElementById('mini-pts'),
    miniReb: document.getElementById('mini-reb'),
    miniAst: document.getElementById('mini-ast'),
    miniFgp: document.getElementById('mini-fgp'),

    buttons: document.querySelectorAll('.action-btn'),
    // Dynamic player container
    playerBar: document.querySelector('.player-bar'),

    navStats: document.getElementById('nav-stats'),
    navTracker: document.getElementById('nav-tracker'),
    dashboard: document.getElementById('analytics-dashboard'),
    closeDash: document.getElementById('close-dashboard'),
    btnBackFromGame: document.getElementById('back-from-game'),
    btnFullStats: document.getElementById('btn-full-stats'),
    btnEndGame: document.getElementById('btn-end-game'),
    liveIndicator: document.getElementById('live-indicator'),

    // Game Control Bar
    btnToggleSub: document.getElementById('btn-toggle-sub'),
    homePlus: document.getElementById('home-plus'),
    homeMinus: document.getElementById('home-minus'),
    awayPlus: document.getElementById('away-plus'),
    awayMinus: document.getElementById('away-minus'),

    // Stats UI (Dashboard)
    ffEfg: document.getElementById('ff-efg'),
    ffTov: document.getElementById('ff-tov'),
    ffFtr: document.getElementById('ff-ftr'),
    statOffRtg: document.getElementById('stat-offrtg'),

    // Wizard Setup
    btnSetupGame: document.getElementById('btn-setup-game'),
    setupModal: document.getElementById('setup-modal'),
    closeSetup: document.getElementById('close-setup'),
    wizTeamSelect: document.getElementById('wiz-team-select'),
    wizOpponentName: document.getElementById('wiz-opponent-name'),
    wizMatchDate: document.getElementById('wiz-match-date'),
    wizVenusToggles: document.querySelectorAll('.toggle-btn'),
    wizPlayerChecklist: document.getElementById('wiz-player-checklist'),
    btnWizardStart: document.getElementById('btn-wizard-start'),
    nextBtns: document.querySelectorAll('.btn-next'),
    prevBtns: document.querySelectorAll('.btn-prev'),
    wizardSteps: document.querySelectorAll('.wizard-step'),

    // Rotation Modal
    btnOpenRotation: document.getElementById('btn-open-rotation'),
    rotationModal: document.getElementById('rotation-modal'),
    closeRotation: document.getElementById('close-rotation'),
    rotationOnCourt: document.getElementById('rotation-on-court'),
    rotationBench: document.getElementById('rotation-bench'),
    btnConfirmRotation: document.getElementById('btn-confirm-rotation'),

    // Pending Action Bar
    pendingActionBar: document.getElementById('pending-action-bar'),
    pendingActionText: document.getElementById('pending-action-text'),
    cancelPendingAction: document.getElementById('cancel-pending-action'),

    // Stats Modal
    statsModal: document.getElementById('stats-modal'),
    closeStats: document.getElementById('close-stats'),
    boxScoreBody: document.getElementById('box-score-body'),
    boxScoreFooter: document.getElementById('box-score-footer'),

    // Season Table
    seasonStatsBody: document.getElementById('season-stats-body'),

    // Views
    appContainer: document.querySelector('.app-container'),
    viewScout: document.getElementById('scout-view'),
    viewRadar: document.getElementById('radar-view'),
    viewSeason: document.getElementById('season-view'),
    factorsView: document.getElementById('factors-view'),
    dashboard: document.getElementById('analytics-dashboard'),

    // Bottom Nav
    navTracker: document.getElementById('nav-tracker'),
    navScout: document.getElementById('nav-scout'),
    navRadar: document.getElementById('nav-radar'),
    navSeason: document.getElementById('nav-season'),
    navFactors: document.getElementById('nav-factors'),

    // Player Profile Modal
    profileModal: document.getElementById('player-profile-modal'),
    closeProfile: document.getElementById('close-profile'),
    profileName: document.getElementById('profile-name'),
    profileNumber: document.getElementById('profile-number'),
    profileTeam: document.getElementById('profile-team'),
    profPpg: document.getElementById('prof-ppg'),
    profRpg: document.getElementById('prof-rpg'),
    profApg: document.getElementById('prof-apg'),
    profUsg: document.getElementById('prof-usg'),
    profEfg: document.getElementById('prof-efg'),
    profileMetricSelector: document.getElementById('profile-metric-selector'),
    profileHistoryBody: document.getElementById('profile-history-body'),

    // Scout Elements
    teamList: document.getElementById('team-list'),
    playerManager: document.getElementById('player-manager'),
    editingTeamName: document.getElementById('editing-team-name'),
    backToTeams: document.getElementById('back-to-teams'),
    backFromScout: document.getElementById('back-from-scout'),
    btnAddTeam: document.getElementById('btn-add-team'),
    scoutPlayerName: document.getElementById('scout-player-name'),
    scoutPlayerNum: document.getElementById('scout-player-num'),
    btnScoutAddPlayer: document.getElementById('btn-scout-add-player'),
    scoutPlayerList: document.getElementById('scout-player-list'),

    // Season Hub navigation & Filter
    backFromSeason: document.getElementById('back-from-season'),
    seasonTabs: document.querySelectorAll('[data-season-tab]'),
    seasonTeamFilter: document.getElementById('season-team-filter'),

    // Game Control Buttons
    btnLockGame: document.getElementById('btn-lock-game'),
    btnNewGame: document.getElementById('btn-new-game'),
    btnNewGameDash: document.getElementById('btn-new-game-dash'),

    // Radar & Factors
    radarPlayerA: document.getElementById('radar-player-a'),
    radarPlayerB: document.getElementById('radar-player-b'),
    radarSvg: document.getElementById('radar-svg'),
    backFromRadar: document.getElementById('back-from-radar'),
    backFromFactors: document.getElementById('back-from-factors'),

    closeMinutesModal: document.getElementById('close-minutes-modal'),
    modalClosure: document.getElementById('closure-modal'), // Assuming this ID based on context
    minutesList: document.getElementById('minutes-player-list'),
    totalMinSum: document.getElementById('total-min-sum'),
    warningBox: document.getElementById('minutes-validation-warning'),

    // Hub Elements [NEW]
    btnViewTeam: document.getElementById('btn-view-team'),
    btnViewPlayers: document.getElementById('btn-view-players'),
    hubTeamFilter: document.getElementById('hub-team-filter'),
    hubPlayersBody: document.getElementById('hub-players-body'),
    battleBarsContainer: document.getElementById('battle-bars-container'),
    hubViewTeam: document.getElementById('hub-view-team'),
    hubViewPlayers: document.getElementById('hub-view-players'),

    // Rival Expansion [NEW]
    rivalFgm: document.getElementById('rival-fgm'),
    rivalFga: document.getElementById('rival-fga'),
    rivalFta: document.getElementById('rival-fta'),
    rivalTov: document.getElementById('rival-tov'),
    rivalDrb: document.getElementById('rival-drb'),

    // View Collection for Helper
    get views() {
        return [this.appContainer, this.viewScout, this.viewRadar, this.viewSeason, this.factorsView, this.dashboard];
    }
};

// --- View Helper ---
function hideAllViews() {
    ui.views.forEach(v => v?.classList.add('hidden'));
}

window.showView = (viewId) => {
    hideAllViews();

    // Reset Nav Active States
    [ui.navTracker, ui.navScout, ui.navRadar, ui.navSeason, ui.navFactors].forEach(n => n?.classList.remove('active'));

    if (viewId === 'tracker') {
        ui.appContainer.classList.remove('hidden');
        ui.navTracker?.classList.add('active');
        renderPlayerPills();
    } else {
        if (viewId === 'scout') {
            ui.viewScout?.classList.remove('hidden');
            ui.navScout?.classList.add('active');
            renderTeamScout();
        } else if (viewId === 'radar') {
            ui.viewRadar?.classList.remove('hidden');
            ui.navRadar?.classList.add('active');
            initRadarView();
        } else if (viewId === 'season') {
            ui.viewSeason?.classList.remove('hidden');
            ui.navSeason?.classList.add('active');
            initSeasonFilter();
            renderSeasonStats();
        } else if (viewId === 'factors') {
            ui.factorsView?.classList.remove('hidden');
            ui.navFactors?.classList.add('active');
            renderFourFactorsHub();
        }
    }
};




// 2. Player Selection (Action Attribution)
function renderPlayerPills() {
    ui.playerBar.innerHTML = '';
    // Show only players currently active (on court)
    const onCourt = gameState.teams.myTeam.players.filter(p => p.active !== false);

    onCourt.forEach(p => {
        const btn = document.createElement('button');
        btn.className = `player-pill pro-pill ${gameState.currentSelection.player === p.id ? 'active' : ''}`;
        btn.innerHTML = `<span class="sub-status"></span> <span class="num">#${p.number}</span> <span class="name">${p.name}</span>`;
        btn.addEventListener('click', () => {
            if (pendingAction) {
                handleAction(pendingAction, p.id);
            } else {
                gameState.currentSelection.player = p.id;
                renderPlayerPills();
            }
        });
        ui.playerBar.appendChild(btn);
    });
}

// Rotation Modal Control
ui.btnOpenRotation?.addEventListener('click', () => {
    ui.rotationModal.classList.remove('hidden');
    renderRotationLists();
});

ui.closeRotation?.addEventListener('click', () => ui.rotationModal.classList.add('hidden'));

function renderRotationLists() {
    const players = gameState.teams.myTeam.players;

    ui.rotationOnCourt.innerHTML = players.filter(p => p.active !== false).map(p => `
        <div class="rotation-item active" onclick="toggleRotation('${p.id}')">
            <span>#${p.number} ${p.name}</span>
            <span>ON COURT</span>
        </div>
    `).join('') || '<p>No players on court</p>';

    ui.rotationBench.innerHTML = players.filter(p => p.active === false).map(p => `
        <div class="rotation-item" onclick="toggleRotation('${p.id}')">
            <span>#${p.number} ${p.name}</span>
            <span>BENCH</span>
        </div>
    `).join('') || '<p>No players on bench</p>';
}

window.toggleRotation = (id) => {
    const player = gameState.teams.myTeam.players.find(p => p.id === id);
    const currentlyOnCourt = gameState.teams.myTeam.players.filter(p => p.active).length;

    if (!player.active && currentlyOnCourt >= 5) {
        alert("Maximum 5 players allowed on court. Sub somebody out first.");
        return;
    }

    player.active = !player.active;

    // Log for activity (Time tracking simplified/removed)
    if (!player.subLogs) player.subLogs = [];
    player.subLogs.push({
        type: player.active ? 'in' : 'out',
        q: 1,
        m: 0
    });

    renderRotationLists();
};

ui.btnConfirmRotation?.addEventListener('click', () => {
    const onCourtCount = gameState.teams.myTeam.players.filter(p => p.active).length;
    if (onCourtCount !== 5) {
        if (!confirm(`Usually 5 players are on court. You have ${onCourtCount}. Continue?`)) return;
    }

    saveState();
    renderPlayerPills();
    ui.rotationModal.classList.add('hidden');
});

function calculateMinutes(player) {
    if (!player.subLogs) return;
    let totalSec = 0;
    let lastIn = null;

    player.subLogs.forEach(log => {
        const m = parseInt(log.m);
        const q = parseInt(log.q);
        const currentSec = (q - 1) * 12 * 60 + (12 - m) * 60; // 12min format

        if (log.type === 'in') lastIn = currentSec;
        if (log.type === 'out' && lastIn !== null) {
            totalSec += (currentSec - lastIn);
            lastIn = null;
        }
    });

    if (lastIn !== null) {
        // Simple fallback now that timers are removed
        totalSec += 0;
    }

    player.min = Math.round(totalSec / 60);
}
// Initial Render
renderPlayerPills();

// 3. Action Buttons (Action-First Flow)
let pendingAction = null;

ui.buttons.forEach(btn => {
    btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'sub') {
            ui.rotationModal.classList.remove('hidden');
            renderRotationLists();
            return;
        }
        if (action) setPendingAction(action);
    });
});

function setPendingAction(action) {
    pendingAction = action;
    ui.pendingActionBar.classList.remove('hidden');
    ui.pendingActionText.innerHTML = `Select a player to record: <strong>${action.toUpperCase()}</strong>`;
}

ui.cancelPendingAction?.addEventListener('click', () => {
    pendingAction = null;
    ui.pendingActionBar.classList.add('hidden');
});

function handleAction(action, playerId) {
    if (gameState.isLocked) {
        alert("This match is locked (Acta Cerrada). No more actions can be recorded.");
        return;
    }
    const teamStats = gameState.teams.myTeam.stats;
    const player = gameState.teams.myTeam.players.find(p => p.id === playerId);
    const loc = gameState.currentSelection.location;

    if (!player) return;

    // Logic Switch
    switch (action) {
        case 'make-2':
            teamStats.points += 2; teamStats.fga++; teamStats.fgm++;
            player.points += 2; player.fga++; player.fgm++;
            // Plus/Minus
            gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm += 2);
            if (loc) recordShot(loc.x, loc.y, 'make', 2, player.id);
            break;
        case 'make-3':
            teamStats.points += 3; teamStats.fga++; teamStats.fgm++; teamStats.fg3a++; teamStats.fg3m++;
            player.points += 3; player.fga++; player.fgm++; player.fg3a++; player.fg3m++;
            // Plus/Minus
            gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm += 3);
            if (loc) recordShot(loc.x, loc.y, 'make', 3, player.id);
            break;
        case 'miss-2':
            teamStats.fga++;
            player.fga++;
            if (loc) recordShot(loc.x, loc.y, 'miss', 2, player.id);
            break;
        case 'miss-3':
            teamStats.fga++; teamStats.fg3a++;
            player.fga++; player.fg3a++;
            if (loc) recordShot(loc.x, loc.y, 'miss', 3, player.id);
            break;
        case 'make-ft':
            teamStats.points += 1; teamStats.fta++; teamStats.ftm++;
            player.points += 1; player.fta++; player.ftm++;
            // Plus/Minus
            gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm += 1);
            break;
        case 'miss-ft':
            teamStats.fta++;
            player.fta++;
            break;
        case 'tov': teamStats.tov++; player.tov++; break;
        case 'orb': teamStats.orb++; player.orb++; break;
        case 'drb': teamStats.drb++; player.drb++; break;
        case 'ast': teamStats.ast++; player.ast++; break;
        case 'stl': teamStats.stl++; player.stl++; break;
        case 'blk': teamStats.blk++; player.blk++; break;
        case 'fdr': teamStats.fdr++; player.fdr++; break;
        case 'pf': teamStats.pf++; player.pf++; break;
    }

    // Reset flow
    pendingAction = null;
    ui.pendingActionBar.classList.add('hidden');
    gameState.currentSelection.location = null;

    // Update UI & Save
    saveState();
    updateUI();
}

function saveState() {
    localStorage.setItem('hoop_state_v1', JSON.stringify(gameState));
}

function recordShot(x, y, result, value, playerId) {
    gameState.shots.push({ x, y, result, value, playerId });
    drawCourt(); // Redraw map with new shot
    drawShots();
}

// 4. Update Stats & UI
// 4. Update Stats & UI
function updateUI() {
    // LIVE Indicator
    if (ui.liveIndicator) {
        ui.liveIndicator.classList.toggle('hidden', !!gameState.isLocked || !gameState.teams.myTeam.players.some(p => p.active));
    }

    // Scoreboard placement based on venue
    if (gameState.isHome) {
        ui.scoreHome.textContent = gameState.teams.myTeam.stats.points;
        ui.nameHome.textContent = gameState.teams.myTeam.name + ' (Me)';
        ui.scoreAway.textContent = gameState.teams.opponent.score;
        ui.nameAway.textContent = gameState.teams.opponent.name;
    } else {
        ui.scoreAway.textContent = gameState.teams.myTeam.stats.points;
        ui.nameAway.textContent = gameState.teams.myTeam.name + ' (Me)';
        ui.scoreHome.textContent = gameState.teams.opponent.score;
        ui.nameHome.textContent = gameState.teams.opponent.name;
    }

    // Lock UI Update
    if (gameState.isLocked && ui.btnLockGame) {
        ui.btnLockGame.textContent = "🔒 Match Locked";
        ui.btnLockGame.classList.add('active');
    }

    // Mini Stats Bar
    const team = gameState.teams.myTeam.stats;
    ui.miniPts.textContent = team.points;
    ui.miniReb.textContent = (team.orb || 0) + (team.drb || 0);
    ui.miniAst.textContent = team.ast || 0;
    const fgp = team.fga > 0 ? ((team.fgm / team.fga) * 100).toFixed(1) : 0;
    ui.miniFgp.textContent = fgp + '%';

    // Analytics
    const teamStats = gameState.teams.myTeam.stats;
    const factors = window.AnalyticsEngine.getFourFactors(teamStats);
    const poss = window.AnalyticsEngine.calculatePossessions(teamStats);
    const offRtg = window.AnalyticsEngine.calculateOffRtg(teamStats.points, poss);

    ui.ffEfg.textContent = factors.efg + '%';
    ui.ffTov.textContent = factors.tov + '%';
    ui.ffFtr.textContent = factors.ftr; // Already string
    ui.statOffRtg.textContent = offRtg.toFixed(1);

    // Update Stats Table (if open, or always)
    updateStatsTable();

    // Sync Season View if active
    if (!ui.viewSeason.classList.contains('hidden')) {
        renderSeasonStats();
    }
}

function updateStatsTable(customPlayers = null, customTeamStats = null) {
    const players = customPlayers || gameState.teams.myTeam.players;
    const team = customTeamStats || gameState.teams.myTeam.stats;

    // Body
    const tmPoss = window.AnalyticsEngine.calculatePossessions(team);

    ui.boxScoreBody.innerHTML = players.map(p => {
        const pro = window.AnalyticsEngine.getProStats(p, team);
        const net = window.AnalyticsEngine.calculateNetRating(p.pm || 0, tmPoss, p.min || 0);

        return `
            <tr>
                <td>#${p.number} ${p.name}</td>
                <td>${p.points}</td>
                <td>${p.fgm}/${p.fga}</td>
                <td>${pro.ts}%</td>
                <td><span class="pro-pill">${pro.gmSc}</span></td>
                <td>${p.ast}</td>
                <td>${(p.orb || 0) + (p.drb || 0)}</td>
                <td>${p.stl || 0}</td>
                <td>${p.blk || 0}</td>
                <td>${p.fdr || 0}</td>
                <td>${p.pf || 0}</td>
                <td>${p.tov}</td>
                <td><span class="pro-pill ${p.pm >= 0 ? 'info' : 'danger'}">${p.pm > 0 ? '+' : ''}${p.pm}</span></td>
                <td><span class="pro-pill ${net >= 0 ? 'info' : 'danger'}">${net > 0 ? '+' : ''}${net.toFixed(1)}</span></td>
            </tr>
        `;
    }).join('');

    ui.boxScoreFooter.innerHTML = `
        <tr>
            <td>TOTALS</td>
            <td>${team.points}</td>
            <td>${team.fgm}/${team.fga}</td>
            <td>-</td>
            <td>-</td>
            <td>${team.ast}</td>
            <td>${(team.orb || 0) + (team.drb || 0)}</td>
            <td>${team.stl || 0}</td>
            <td>${team.blk || 0}</td>
            <td>${team.fdr || 0}</td>
            <td>${team.pf || 0}</td>
            <td>${team.tov}</td>
            <td>-</td>
            <td>-</td>
        </tr>
    `;
}

// 5. Navigation
// --- Navigation & View Switching ---

const navItems = [ui.navTracker, ui.navScout, ui.navRadar, ui.navSeason, ui.navFactors];
ui.views = [ui.viewScout, ui.viewRadar, ui.viewSeason, ui.dashboard, ui.factorsView];

function showView(viewId) {
    hideAllViews();

    if (viewId === 'tracker') {
        ui.appContainer.classList.remove('hidden');
    } else if (viewId === 'scout') {
        ui.viewScout.classList.remove('hidden');
        renderTeamScout();
    } else if (viewId === 'radar') {
        ui.viewRadar.classList.remove('hidden');
        initRadarView();
    } else if (viewId === 'season') {
        ui.viewSeason.classList.remove('hidden');
        populateSeasonTeamFilter();
        // Default to leaders tab
        ui.seasonTabs.forEach(b => b.classList.remove('active'));
        const leadersTab = Array.from(ui.seasonTabs).find(b => b.dataset.seasonTab === 'leaders');
        if (leadersTab) leadersTab.classList.add('active');
        renderSeasonStats();
    } else if (viewId === 'factors') {
        ui.factorsView.classList.remove('hidden');
        renderFourFactors();
    }

    // Nav Highlight
    navItems.forEach(item => item?.classList.remove('active'));
    const activeNav = document.getElementById(`nav-${viewId}`);
    if (activeNav) activeNav.classList.add('active');
}

function populateSeasonTeamFilter() {
    if (!ui.seasonTeamFilter) return;
    const teams = window.DB.load(window.DB.KEYS.TEAMS) || [];
    const currentVal = ui.seasonTeamFilter.value;

    ui.seasonTeamFilter.innerHTML = '<option value="all">All Teams</option>';
    teams.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = t.name;
        ui.seasonTeamFilter.appendChild(opt);
    });

    if (currentVal) ui.seasonTeamFilter.value = currentVal;
}

ui.seasonTeamFilter?.addEventListener('change', () => {
    const activeTab = Array.from(ui.seasonTabs).find(b => b.classList.contains('active'))?.dataset.seasonTab;
    if (activeTab === 'leaders') renderSeasonStats();
    if (activeTab === 'history') renderGlobalGameLog();
});

ui.navTracker.addEventListener('click', () => showView('tracker'));
ui.navScout.addEventListener('click', () => showView('scout'));
ui.navRadar?.addEventListener('click', () => showView('radar'));
ui.navFactors?.addEventListener('click', () => showView('factors'));
ui.navSeason.addEventListener('click', () => {
    renderSeasonStats(); // Refresh with live data
    showView('season');
});

// Fixed Back Buttons
ui.backFromScout?.addEventListener('click', () => showView('tracker'));
ui.backFromFactors?.addEventListener('click', () => showView('tracker'));
ui.backFromRadar?.addEventListener('click', () => showView('tracker'));
ui.backFromSeason?.addEventListener('click', () => showView('scout'));
ui.backToTeams?.addEventListener('click', () => {
    ui.teamList.classList.remove('hidden');
    ui.playerManager.classList.add('hidden');
    currentlyEditingTeam = null;
});

// Season Tabs Logic
ui.seasonTabs.forEach(btn => {
    btn.addEventListener('click', () => {
        ui.seasonTabs.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.seasonTab;
        if (tab === 'leaders') renderSeasonStats();
        if (tab === 'live') renderLiveMatchStats();
        if (tab === 'history') renderGlobalGameLog();
    });
});

function renderLiveMatchStats() {
    const container = document.getElementById('season-content');
    if (!container) return;

    // We reuse the box score component but target the season-content
    container.innerHTML = `
        <div class="live-match-heading">
            <h3>Live: ${gameState.teams.myTeam.name} vs ${gameState.teams.opponent.name}</h3>
        </div>
        <div class="season-table-container">
            <table class="stats-table">
                <thead>
                    <tr>
                        <th>Player</th><th>PTS</th><th>FG</th><th>USG%</th><th>TS%</th><th>GmSc</th>
                        <th>AST</th><th>REB</th><th>STL</th><th>BLK</th><th>FDR</th><th>PF</th><th>TOV</th><th>+/-</th><th>NET</th>
                    </tr>
                </thead>
                <tbody id="live-box-body"></tbody>
                <tfoot id="live-box-footer"></tfoot>
            </table>
        </div>
    `;

    // Re-bind temporary UI refs
    const players = gameState.teams.myTeam.players;
    const team = gameState.teams.myTeam.stats;
    const body = document.getElementById('live-box-body');
    const footer = document.getElementById('live-box-footer');
    const tmPoss = window.AnalyticsEngine.calculatePossessions(team);

    if (!body || !footer) return;

    body.innerHTML = players.map(p => {
        const pro = window.AnalyticsEngine.getProStats(p, team);
        const net = window.AnalyticsEngine.calculateNetRating(p.pm || 0, tmPoss, p.min || 0);
        const usage = pro.usg;

        return `
            <tr>
                <td>#${p.number} ${p.name}</td>
                <td>${p.points}</td>
                <td>${p.fgm}/${p.fga}</td>
                <td><span class="pro-pill info">${usage}%</span></td>
                <td>${pro.ts}%</td>
                <td><span class="pro-pill">${pro.gmSc}</span></td>
                <td>${p.ast}</td>
                <td>${(p.orb || 0) + (p.drb || 0)}</td>
                <td>${p.stl || 0}</td>
                <td>${p.blk || 0}</td>
                <td>${p.fdr || 0}</td>
                <td>${p.pf || 0}</td>
                <td>${p.tov}</td>
                <td><span class="pro-pill ${p.pm >= 0 ? 'info' : 'danger'}">${p.pm > 0 ? '+' : ''}${p.pm}</span></td>
                <td><span class="pro-pill ${net >= 0 ? 'info' : 'danger'}">${net > 0 ? '+' : ''}${net.toFixed(1)}</span></td>
            </tr>
        `;
    }).join('');

    footer.innerHTML = `
        <tr>
            <td>TOTALS</td>
            <td>${team.points}</td>
            <td>${team.fgm}/${team.fga}</td>
            <td>-</td>
            <td>-</td>
            <td>${team.ast}</td>
            <td>${(team.orb || 0) + (team.drb || 0)}</td>
            <td>${team.stl || 0}</td>
            <td>${team.blk || 0}</td>
            <td>${team.fdr || 0}</td>
            <td>${team.pf || 0}</td>
            <td>${team.tov}</td>
            <td>-</td>
            <td>-</td>
        </tr>
    `;
}

function renderGlobalGameLog() {
    let games = window.DB.load(window.DB.KEYS.GAMES);
    const filterTeamId = ui.seasonTeamFilter?.value || 'all';

    // Filter games by team if a team is selected
    if (filterTeamId !== 'all') {
        games = games.filter(g => g.teamId === filterTeamId);
    }

    const body = document.getElementById('season-content');
    if (!body) return;

    body.innerHTML = `
        <div class="match-list pro-match-list compact-log">
            ${games.map(g => {
        const dateObj = new Date(g.date);
        const dateStr = dateObj.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
        const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const myScore = g.isHome ? g.score.home : g.score.away;
        const oppScore = g.isHome ? g.score.away : g.score.home;
        const isWin = myScore > oppScore;
        const opponentName = g.isHome ? g.awayTeam : g.homeTeam;

        return `
                <div class="match-card glass-panel ${isWin ? 'win-border' : 'loss-border'}">
                    <div class="match-card-header" onclick="viewMatchDetails('${g.id}')">
                        <span class="date-badge">${dateStr}</span>
                        <span class="time-label">${timeStr}</span>
                    </div>
                    <button class="delete-btn" onclick="event.stopPropagation(); deleteMatch('${g.id}')" title="Delete Match">🗑️</button>
                    <div class="match-card-teams" onclick="viewMatchDetails('${g.id}')">
                        <div class="team-side">
                            <span class="team-initials">${g.homeTeam.substring(0, 3).toUpperCase()}</span>
                            <span class="score-large ${g.score.home > g.score.away ? 'winner' : ''}">${g.score.home}</span>
                        </div>
                        <div class="score-divider">vs</div>
                        <div class="team-side away">
                            <span class="score-large ${g.score.away > g.score.home ? 'winner' : ''}">${g.score.away}</span>
                            <span class="team-initials">${g.awayTeam.substring(0, 3).toUpperCase()}</span>
                        </div>
                    </div>
                    <div class="match-card-footer" onclick="viewMatchDetails('${g.id}')">
                        <span class="opponent-name">vs ${opponentName}</span>
                        <span class="view-prompt">Tap for details →</span>
                    </div>
                </div>
            `;
    }).join('') || '<p style="text-align:center; padding:2rem; opacity:0.5;">No games recorded yet.</p>'}
        </div>
    `;
}

// Lock Game Logic (Archive & Close Acta)
ui.btnLockGame?.addEventListener('click', () => {
    if (gameState.isLocked) return;
    openClosureAssistant();
});

ui.closeMinutesModal?.addEventListener('click', () => {
    ui.modalClosure.classList.add('hidden');
});

ui.btnConfirmClosure?.addEventListener('click', () => {
    processMatchClosure();
});

function openClosureAssistant() {
    renderClosureMinutesList();
    ui.modalClosure.classList.remove('hidden');
}

function renderClosureMinutesList() {
    const players = gameState.teams.myTeam.players;
    ui.minutesList.innerHTML = players.map(p => `
        <li>
            <div class="player-info">
                <span class="player-name">${p.name}</span>
                <span class="player-num">#${p.number}</span>
            </div>
            <input type="text" class="input-minutes" data-player-id="${p.id}" placeholder="MM:SS" value="${formatMinutes(p.min || 0)}">
        </li>
    `).join('');

    // Add listeners for auto-validation
    const inputs = ui.minutesList.querySelectorAll('.input-minutes');
    inputs.forEach(input => {
        input.addEventListener('input', validateTotalMinutes);
    });
    validateTotalMinutes();
}

function formatMinutes(decimal) {
    const mins = Math.floor(decimal);
    const secs = Math.round((decimal - mins) * 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function validateTotalMinutes() {
    const inputs = Array.from(ui.minutesList.querySelectorAll('.input-minutes'));
    let total = 0;
    inputs.forEach(input => {
        total += window.AnalyticsEngine.calculatePlayerMinutes(input.value);
    });

    ui.totalMinSum.textContent = total.toFixed(1);

    // Warn if deviation > 5 mins from 200 (FIBA)
    if (Math.abs(total - 200) > 5) {
        ui.warningBox.classList.remove('hidden');
    } else {
        ui.warningBox.classList.add('hidden');
    }
}

function processMatchClosure() {
    const inputs = Array.from(ui.minutesList.querySelectorAll('.input-minutes'));
    const team = gameState.teams.myTeam;

    // Step A: Parse and Update Game Stats
    inputs.forEach(input => {
        const pId = input.dataset.playerId;
        const p = team.players.find(player => player.id === pId);
        if (p) {
            p.min = window.AnalyticsEngine.calculatePlayerMinutes(input.value);
        }
    });

    // Step B: Final USG% Recalculation
    team.players.forEach(p => {
        p.usg = window.AnalyticsEngine.calculateUsageRate(p, team.stats, p.min);
    });

    // Step C: Lock and Archive
    archiveGame();
    gameState.isLocked = true;
    ui.btnLockGame.textContent = "🔒 Acta Cerrada";
    ui.btnLockGame.classList.add('active');
    ui.modalClosure.classList.add('hidden');
    saveState();
    updateUI();

    alert("Acta cerrada correctamente. Estadísticas sincronizadas con Season Analytics.");
}

function archiveGame() {
    const team = gameState.teams.myTeam;
    const allRegisteredPlayers = window.DB.load(window.DB.KEYS.PLAYERS);

    // Accumulate Player Stats
    team.players.forEach(gamePlayer => {
        const regP = allRegisteredPlayers.find(p => p.id === gamePlayer.id);
        if (regP) {
            regP.gamesPlayed = (regP.gamesPlayed || 0) + 1;
            const keys = ['points', 'fga', 'fgm', 'fg3a', 'fg3m', 'fta', 'ftm', 'orb', 'drb', 'tov', 'ast', 'stl', 'blk', 'pf', 'fdr', 'min', 'pm'];
            keys.forEach(k => {
                regP.seasonStats[k] = (regP.seasonStats[k] || 0) + (gamePlayer[k] || 0);
            });
        }
    });

    // Save Players
    window.DB.save(window.DB.KEYS.PLAYERS, allRegisteredPlayers);

    // Record Game History
    const gameData = {
        id: 'g' + Date.now(),
        date: gameState.matchDate || new Date().toISOString(),
        teamId: wizardState.teamId,
        isHome: gameState.isHome,
        homeTeam: gameState.isHome ? gameState.teams.myTeam.name : gameState.teams.opponent.name,
        awayTeam: gameState.isHome ? gameState.teams.opponent.name : gameState.teams.myTeam.name,
        score: {
            home: gameState.isHome ? gameState.teams.myTeam.stats.points : gameState.teams.opponent.score,
            away: gameState.isHome ? gameState.teams.opponent.score : gameState.teams.myTeam.stats.points
        },
        myTeamRoster: gameState.teams.myTeam.players.map(p => ({ ...p })),
        // Expanded Rival Stats [v5.0]
        rivalStats: {
            fgm: parseInt(ui.rivalFgm.value) || 0,
            fga: parseInt(ui.rivalFga.value) || 0,
            fta: parseInt(ui.rivalFta.value) || 0,
            tov: parseInt(ui.rivalTov.value) || 0,
            drb: parseInt(ui.rivalDrb.value) || 0
        }
    };
    window.DB.saveGame(gameData);
}

// New Game Logic
const resetSession = () => {
    if (!gameState.isLocked) {
        if (!confirm("El acta no está cerrada. ¿Seguro que quieres empezar un nuevo partido sin guardar (Archivar)?")) return;
    }
    localStorage.removeItem('hoop_state_v1');
    location.reload();
};

ui.btnNewGame?.addEventListener('click', resetSession);
ui.btnNewGameDash?.addEventListener('click', resetSession);

// Dashboard / Game Stats
ui.closeDash?.addEventListener('click', () => showView('tracker'));
ui.btnBackFromGame?.addEventListener('click', () => showView('tracker'));

// --- Setup Wizard Logic ---
let wizardState = {
    teamId: null,
    opponent: '',
    matchDate: '',
    venue: 'home', // 'home' or 'away'
    selectedPlayers: []
};

ui.btnSetupGame?.addEventListener('click', () => {
    ui.setupModal.classList.remove('hidden');
    goToWizardStep(1);
    populateWizTeams();
});

ui.closeSetup?.addEventListener('click', () => ui.setupModal.classList.add('hidden'));

function goToWizardStep(step) {
    ui.wizardSteps.forEach(s => s.classList.remove('active'));
    document.getElementById(`step-${step}`).classList.add('active');
}

ui.nextBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const next = btn.dataset.next;
        if (next === '2') {
            wizardState.teamId = ui.wizTeamSelect.value;
        }
        if (next === '3') {
            wizardState.opponent = ui.wizOpponentName.value;
            wizardState.matchDate = ui.wizMatchDate.value;
            renderWizPlayerChecklist();
        }
        goToWizardStep(next);
    });
});

ui.prevBtns.forEach(btn => {
    btn.addEventListener('click', () => goToWizardStep(btn.dataset.prev));
});

ui.wizVenusToggles.forEach(btn => {
    btn.addEventListener('click', () => {
        ui.wizVenusToggles.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        wizardState.venue = btn.dataset.venue;
    });
});

function populateWizTeams() {
    const teams = window.DB.getTeams();
    ui.wizTeamSelect.innerHTML = teams.map(t => `<option value="${t.id}">${t.name}</option>`).join('')
        || '<option value="">Register teams in Scout first</option>';
}

function renderWizPlayerChecklist() {
    const players = window.DB.getPlayers(wizardState.teamId);
    ui.wizPlayerChecklist.innerHTML = players.map(p => `
        <label class="checkbox-item">
            <input type="checkbox" value="${p.id}" checked>
            <span>#${p.number} ${p.name}</span>
        </label>
    `).join('') || '<p>No players in this team.</p>';
}

ui.btnWizardStart?.addEventListener('click', () => {
    const selectedIds = Array.from(ui.wizPlayerChecklist.querySelectorAll('input:checked')).map(i => i.value);
    const allPlayers = window.DB.load(window.DB.KEYS.PLAYERS);
    const team = window.DB.getTeams().find(t => t.id === wizardState.teamId);

    if (!team || selectedIds.length === 0) {
        alert("Please select a team and at least one player.");
        return;
    }

    // Initialize New Game State
    gameState.matchDate = wizardState.matchDate || new Date().toISOString().split('T')[0];
    gameState.isHome = wizardState.venue === 'home';
    gameState.teams = {
        myTeam: {
            name: team.name,
            players: allPlayers.filter(p => selectedIds.includes(p.id)).map(p => ({
                ...p,
                points: 0, fga: 0, fgm: 0, fg3a: 0, fg3m: 0, fta: 0, ftm: 0,
                orb: 0, drb: 0, tov: 0, ast: 0, stl: 0, blk: 0, pf: 0, min: 0, pm: 0,
                active: false, subLogs: []
            })),
            stats: window.DB.getEmptyStats()
        },
        opponent: {
            name: wizardState.opponent,
            score: 0
        }
    };
    gameState.shots = [];
    gameState.currentSelection.player = gameState.teams.myTeam.players[0]?.id;

    saveState();
    updateUI();
    ui.setupModal.classList.add('hidden');
    showView('tracker');
    renderPlayerPills();
});

// End Game Flow removed (now part of Lock Match)


// --- Scouting & Match History Logic ---
let currentlyEditingTeam = null;

function renderTeamScout() {
    const teams = window.DB.getTeams();
    ui.teamList.innerHTML = teams.map(t => {
        const games = window.DB.load(window.DB.KEYS.GAMES).filter(g => g.teamId === t.id);
        return `
            <div class="team-card" onclick="editTeam('${t.id}')">
                <span>${t.name}</span>
                <div style="display:flex; gap:8px;">
                    <button class="pro-pill info" onclick="event.stopPropagation(); showMatchHistory('${t.id}')">History (${games.length})</button>
                    <span class="pro-pill">${window.DB.getPlayers(t.id).length} Players</span>
                </div>
            </div>
        `;
    }).join('') || '<p style="text-align:center; padding:2rem;">No teams registered.</p>';
}

ui.btnAddTeam.addEventListener('click', () => {
    const name = prompt("Enter Team Name:");
    if (name) {
        window.DB.saveTeam({ id: 't' + Date.now(), name });
        renderTeamScout();
    }
});

window.editTeam = (id) => {
    const team = window.DB.getTeams().find(t => t.id === id);
    currentlyEditingTeam = id;
    ui.teamList.classList.add('hidden');
    ui.playerManager.classList.remove('hidden');
    ui.editingTeamName.textContent = team.name;
    renderScoutPlayers();
};

ui.backToTeams.addEventListener('click', () => {
    ui.teamList.classList.remove('hidden');
    ui.playerManager.classList.add('hidden');
    currentlyEditingTeam = null;
});

function renderScoutPlayers() {
    const players = window.DB.getPlayers(currentlyEditingTeam);
    ui.scoutPlayerList.innerHTML = players.map(p => `
        <li class="player-list-item">
            <span>#${p.number} ${p.name}</span>
            <button class="remove-btn" onclick="deleteScoutPlayer('${p.id}')">×</button>
        </li>
    `).join('');
}

ui.btnScoutAddPlayer?.addEventListener('click', () => {
    const name = ui.scoutPlayerName.value;
    const num = ui.scoutPlayerNum.value;
    if (name && num && currentlyEditingTeam) {
        window.DB.savePlayer({
            id: 'p' + Date.now(),
            teamId: currentlyEditingTeam,
            name, number: num,
            seasonStats: window.DB.getEmptyStats(),
            gamesPlayed: 0
        });
        ui.scoutPlayerName.value = '';
        ui.scoutPlayerNum.value = '';
        renderScoutPlayers();
    }
});

window.deleteScoutPlayer = (id) => {
    if (!confirm("Are you sure you want to remove this player?")) return;
    const players = window.DB.load(window.DB.KEYS.PLAYERS).filter(p => p.id !== id);
    window.DB.save(window.DB.KEYS.PLAYERS, players);
    renderScoutPlayers();
};

// --- Season Analytics Logic (With Real-time Fusion) ---
function renderSeasonStats() {
    const container = document.getElementById('season-content');
    if (!container) return;

    // Restore table structure if switched from History
    if (!document.getElementById('season-stats-table')) {
        container.innerHTML = `
            <div class="season-table-container">
                <table class="stats-table sortable" id="season-stats-table">
                    <thead>
                        <tr>
                            <th title="Jugador">Player</th>
                            <th title="Partidos Jugados">GP</th>
                            <th data-sort="gmsc" title="Game Score: Productividad total">GmSc</th>
                            <th data-sort="pts">PTS</th>
                            <th title="Rebotes">REB</th>
                            <th title="Asistencias">AST</th>
                            <th title="Asistencias por cada balón perdido">A/TO</th>
                            <th title="Robos">STL</th>
                            <th title="Tapones">BLK</th>
                            <th title="Faltas Recibidas">FDR</th>
                            <th title="Pérdidas">TOV</th>
                            <th title="Eficiencia de tiro (ajustado por valor de 3PTS)">eFG%</th>
                            <th title="Eficiencia real (incluyendo Tiros Libres)">TS%</th>
                            <th data-sort="usg" title="Porcentaje de jugadas finalizadas">USG%</th>
                            <th title="Diferencial de puntos en pista">+/-</th>
                            <th title="Calidad del diferencial por posesión">NET</th>
                        </tr>
                    </thead>
                    <tbody id="season-stats-body"></tbody>
                </table>
            </div>
        `;
        // Re-link the dynamic selector
        ui.seasonStatsBody = document.getElementById('season-stats-body');
    }

    let allPlayers = window.DB.load(window.DB.KEYS.PLAYERS);
    const filterTeamId = ui.seasonTeamFilter?.value || 'all';

    // Filter players by team if a team is selected
    if (filterTeamId !== 'all') {
        allPlayers = allPlayers.filter(p => p.teamId === filterTeamId);
    }

    const body = ui.seasonStatsBody;
    if (!body) return;

    // Fusion: Add current session stats to calculated season stats
    const livePlayers = gameState.teams?.myTeam?.players || [];

    body.innerHTML = allPlayers.map(p => {
        // Start with permanent stats
        let s = { ...(p.seasonStats || window.DB.getEmptyStats()) };
        let gp = p.gamesPlayed || 0;

        // Add live stats if player is in current game
        const lp = livePlayers.find(liveP => liveP.id === p.id);
        if (lp) {
            gp += 1; // Count current game as played for display
            const keys = ['points', 'fga', 'fgm', 'fg3a', 'fg3m', 'fta', 'ftm', 'orb', 'drb', 'tov', 'ast', 'stl', 'blk', 'pf', 'fdr', 'min', 'pm'];
            keys.forEach(k => {
                s[k] = (s[k] || 0) + (lp[k] || 0);
            });
        }

        const dispGp = Math.max(1, gp);
        const ts = window.AnalyticsEngine.calculateTSPercent(s.points, s.fga, s.fta).toFixed(1);
        const efg = window.AnalyticsEngine.calculateEFG(s).toFixed(1);
        const astTo = window.AnalyticsEngine.calculateASTToRatio(s);
        const gmSc = (window.AnalyticsEngine.calculateGameScore(s) / dispGp).toFixed(1);
        const tmPoss = window.AnalyticsEngine.calculatePossessions(s);
        const net = window.AnalyticsEngine.calculateNetRating(s.pm || 0, tmPoss, s.min || 0, dispGp * 200);

        // AST/TO Heatmap logic
        let astToClass = '';
        if (astTo >= 2.0) astToClass = 'heatmap-green';
        else if (astTo < 1.0) astToClass = 'heatmap-red';

        // GmSc Bar logic (Max scaled to 30 for visual context)
        const gmScBarWidth = Math.min(100, (parseFloat(gmSc) / 30) * 100);

        return `
            <tr>
                <td><strong class="clickable-name" data-player-id="${p.id}">${p.name}</strong> ${lp ? '<span class="pro-pill info" style="font-size:0.6rem;">LIVE</span>' : ''}</td>
                <td>${gp}</td>
                <td class="gmsc-cell">
                    <div class="gmsc-bar" style="width: ${gmScBarWidth}%;"></div>
                    <span class="pro-pill">${gmSc}</span>
                </td>
                <td>${(s.points / dispGp).toFixed(1)}</td>
                <td>${((s.orb + s.drb) / dispGp).toFixed(1)}</td>
                <td>${(s.ast / dispGp).toFixed(1)}</td>
                <td class="${astToClass}">${astTo}</td>
                <td>${(s.stl / dispGp).toFixed(1)}</td>
                <td>${(s.blk / dispGp).toFixed(1)}</td>
                <td>${((s.fdr || 0) / dispGp).toFixed(1)}</td>
                <td>${(s.tov / dispGp).toFixed(1)}</td>
                <td>${efg}%</td>
                <td>${ts}%</td>
                <td><span class="pro-pill info">${window.AnalyticsEngine.calculateUsageRate(s, s, s.min).toFixed(1)}%</span></td>
                <td><span class="pro-pill ${s.pm >= 0 ? 'info' : 'danger'}">${(s.pm / dispGp).toFixed(1)}</span></td>
                <td><span class="pro-pill ${net >= 0 ? 'info' : 'danger'}">${net > 0 ? '+' : ''}${net.toFixed(1)}</span></td>
            </tr>
        `;
    }).join('');

    // Add event delegation for player profile clicks
    body.querySelectorAll('.clickable-name').forEach(name => {
        name.addEventListener('click', (e) => {
            const pId = e.currentTarget.dataset.playerId;
            openPlayerProfile(pId);
        });
    });
}

let profileTrendChart = null;

function openPlayerProfile(playerId) {
    const allPlayers = window.DB.load(window.DB.KEYS.PLAYERS);
    const p = allPlayers.find(player => player.id === playerId);
    if (!p) return;

    const games = window.DB.load(window.DB.KEYS.GAMES) || [];
    // Filter games where this player participated (stored in myTeamRoster)
    const playerGames = games.filter(g => (g.myTeamRoster || []).some(gp => gp.id === playerId));

    // Update Header
    ui.profileName.textContent = p.name;
    ui.profileNumber.textContent = p.number;
    ui.profileTeam.textContent = window.DB.getTeams().find(t => t.id === p.teamId)?.name || 'Sin Equipo';

    // Calculate Summary (Averages)
    const s = p.seasonStats || window.DB.getEmptyStats();
    const gp = Math.max(1, p.gamesPlayed || 0);

    ui.profPpg.textContent = (s.points / gp).toFixed(1);
    ui.profRpg.textContent = ((s.orb + s.drb) / gp).toFixed(1);
    ui.profApg.textContent = (s.ast / gp).toFixed(1);
    const usg = window.AnalyticsEngine.calculateUsageRate(s, s, s.min);
    ui.profUsg.textContent = usg.toFixed(1) + '%';

    // Efficiency Comparison [NEW]
    const ts = window.AnalyticsEngine.calculateTSPercent(s.points, s.fga, s.fta);
    const efg = window.AnalyticsEngine.calculateEFG(s);
    const delta = (ts - efg).toFixed(1);

    const effCompare = document.getElementById('eff-compare-block');
    if (effCompare) {
        effCompare.innerHTML = `
            <div class="eff-row">
                <span>eFG: <strong>${efg.toFixed(1)}%</strong></span>
                <span>TS: <strong>${ts.toFixed(1)}%</strong></span>
            </div>
            <div class="eff-delta" title="Diferencia por Tiros Libres">Delta: ${delta > 0 ? '+' : ''}${delta}</div>
        `;
    }

    // Playmaking Center [NEW]
    const astTo = window.AnalyticsEngine.calculateASTToRatio(s);
    const playTarget = document.getElementById('playmaking-block');
    if (playTarget) {
        let label = "Standard";
        let colorClass = "";
        if (astTo >= 3.0) { label = "Elite Playmaker"; colorClass = "text-success"; }
        else if (astTo < 1.0 && s.tov > 3) { label = "High Risk"; colorClass = "text-danger"; }

        playTarget.innerHTML = `
            <div class="ast-to-big">${astTo}</div>
            <div class="ast-to-label">AST/TO Ratio</div>
            <div class="ast-to-status ${colorClass}">${label}</div>
        `;
    }

    // Individual Four Factors [NEW Strict Mode]
    renderIndividualFourFactors(p);

    // Render History Table
    ui.profileHistoryBody.innerHTML = playerGames.map(g => {
        const gp = g.myTeamRoster.find(r => r.id === playerId);
        return `
            <tr>
                <td style="text-align: left;">${new Date(g.date).toLocaleDateString()} vs ${g.opponentName || 'Rival'}</td>
                <td>${gp.points}</td>
                <td>${(gp.orb || 0) + (gp.drb || 0)}</td>
                <td>${gp.ast || 0}</td>
                <td>${gp.stl || 0}</td>
                <td>${gp.blk || 0}</td>
                <td>${gp.tov || 0}</td>
            </tr>
        `;
    }).join('') || '<tr><td colspan="7" style="text-align:center;">No hay partidos registrados</td></tr>';

    // Show Modal
    ui.profileModal.classList.remove('hidden');

    // Setup Chart
    setupTrendChart(playerId, 'points');

    // Handle metric change
    ui.profileMetricSelector.onchange = (e) => {
        setupTrendChart(playerId, e.target.value);
    };
}

function setupTrendChart(playerId, metric) {
    const games = window.DB.load(window.DB.KEYS.GAMES) || [];
    const playerGames = games.filter(g => (g.myTeamRoster || []).some(gp => gp.id === playerId));

    const labels = playerGames.map((g, i) => `J${i + 1}`);
    const dataPoints = playerGames.map(g => {
        const stats = g.myTeamRoster.find(r => r.id === playerId);
        if (metric === 'pm') return stats.pm || 0;
        if (metric === 'points') return stats.points || 0;
        if (metric === 'gmSc') return window.AnalyticsEngine.calculateGameScore(stats);
        if (metric === 'ts') return window.AnalyticsEngine.calculateTSPercent(stats.points, stats.fga, stats.fta);
        return stats[metric] || 0;
    });

    if (profileTrendChart) profileTrendChart.destroy();

    const ctx = document.getElementById('trendChart').getContext('2d');
    profileTrendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: metric.toUpperCase(),
                data: dataPoints,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#3b82f6',
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#94a3b8' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8' }
                }
            }
        }
    });
}

ui.closeProfile?.addEventListener('click', () => {
    ui.profileModal.classList.add('hidden');
});

// --- Match History Logic ---
window.showMatchHistory = (teamId) => {
    const team = window.DB.getTeams().find(t => t.id === teamId);
    const games = window.DB.load(window.DB.KEYS.GAMES).filter(g => g.teamId === teamId);

    document.getElementById('team-history-layer').classList.remove('hidden');
    ui.teamList.classList.add('hidden');
    document.getElementById('history-team-name').textContent = team.name + " History";

    // Summary calculations
    let totalPoints = 0, totalWins = 0;
    games.forEach(g => {
        const myScore = g.isHome ? g.score.home : g.score.away;
        const oppScore = g.isHome ? g.score.away : g.score.home;
        totalPoints += myScore;
        if (myScore > oppScore) totalWins++;
    });

    document.getElementById('team-rec').textContent = `${totalWins}-${games.length - totalWins}`;
    document.getElementById('team-off').textContent = games.length ? (totalPoints / games.length).toFixed(1) : "0.0";

    const matchList = document.getElementById('match-list');
    matchList.innerHTML = games.map(g => {
        const isMyTeamWinner = g.isHome ? (g.score.home > g.score.away) : (g.score.away > g.score.home);
        return `
        <div class="match-item glass-panel" onclick="viewMatchDetails('${g.id}')">
            <div class="match-info">
                <strong>vs ${g.awayTeam === team.name ? g.homeTeam : g.awayTeam}</strong>
                <small>${new Date(g.date).toLocaleDateString()}</small>
            </div>
            <div class="match-score">
                <span class="${isMyTeamWinner ? 'text-success' : 'text-danger'}">${g.score.home} - ${g.score.away}</span>
            </div>
        </div>
    `;
    }).join('') || '<p style="text-align:center; padding:1rem;">No match history found.</p>';
};

document.getElementById('back-from-history')?.addEventListener('click', () => {
    document.getElementById('team-history-layer').classList.add('hidden');
    ui.teamList.classList.remove('hidden');
});

window.deleteMatch = (gameId) => {
    if (!confirm("Are you sure you want to delete this match? stats will be reverted.")) return;

    const games = window.DB.load(window.DB.KEYS.GAMES);
    const players = window.DB.load(window.DB.KEYS.PLAYERS);
    const gameIndex = games.findIndex(g => g.id === gameId);

    if (gameIndex === -1) return;
    const game = games[gameIndex];

    // Revert Player Stats
    if (game.myTeamRoster) {
        game.myTeamRoster.forEach(gameP => {
            const regP = players.find(p => p.id === gameP.id);
            if (regP && regP.seasonStats) {
                regP.gamesPlayed = Math.max(0, (regP.gamesPlayed || 0) - 1);
                const keys = ['points', 'fga', 'fgm', 'fg3a', 'fg3m', 'fta', 'ftm', 'orb', 'drb', 'tov', 'ast', 'stl', 'blk', 'pf', 'fdr', 'min', 'pm'];
                keys.forEach(k => {
                    regP.seasonStats[k] = Math.max(0, (regP.seasonStats[k] || 0) - (gameP[k] || 0));
                });
            }
        });
    }

    // Remove game
    games.splice(gameIndex, 1);

    // Save
    window.DB.save(window.DB.KEYS.GAMES, games);
    window.DB.save(window.DB.KEYS.PLAYERS, players);

    // Refresh views
    renderGlobalGameLog();
    if (ui.navSeason.classList.contains('active')) {
        renderSeasonStats();
    }
};

window.viewMatchDetails = (gameId) => {
    const game = window.DB.load(window.DB.KEYS.GAMES).find(g => g.id === gameId);
    if (!game) return;

    // Build temporary aggregate totals for the team
    const teamStats = window.DB.getEmptyStats();
    const roster = game.myTeamRoster || game.homeRoster; // backwards compatibility
    roster.forEach(p => {
        const keys = ['points', 'fga', 'fgm', 'fg3a', 'fg3m', 'fta', 'ftm', 'orb', 'drb', 'tov', 'ast', 'stl', 'blk', 'pf', 'fdr'];
        keys.forEach(k => {
            teamStats[k] = (teamStats[k] || 0) + (p[k] || 0);
        });
    });

    // Populate and show the modal directly
    updateStatsTable(roster, teamStats);

    // Add a title to the modal if possible, or just open it
    ui.statsModal.classList.remove('hidden');
    alert(`Box Score: ${game.homeTeam} vs ${game.awayTeam} \nDate: ${new Date(game.date).toLocaleDateString()} `);
};

// Full Stats Modal
ui.btnFullStats.addEventListener('click', () => {
    updateStatsTable();
    ui.statsModal.classList.remove('hidden');
});

ui.closeStats?.addEventListener('click', () => {
    ui.statsModal.classList.add('hidden');
});

// Close modal when clicking outside content
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.add('hidden');
    }
});

ui.closeDash.addEventListener('click', () => {
    ui.dashboard.classList.add('hidden');
    ui.navTracker.classList.add('active');
    ui.navStats.classList.remove('active');
});

ui.navTracker.addEventListener('click', () => {
    ui.dashboard.classList.add('hidden');
    ui.navTracker.classList.add('active');
    ui.navStats.classList.remove('active');
});

// Score Controls
// Score Controls - Venue Aware
ui.homePlus?.addEventListener('click', () => {
    if (gameState.isHome) {
        gameState.teams.myTeam.stats.points++;
        gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm++);
    } else {
        gameState.teams.opponent.score++;
        gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm--);
    }
    saveState();
    updateUI();
});

ui.homeMinus?.addEventListener('click', () => {
    if (gameState.isHome) {
        gameState.teams.myTeam.stats.points = Math.max(0, gameState.teams.myTeam.stats.points - 1);
        gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm--);
    } else {
        gameState.teams.opponent.score = Math.max(0, gameState.teams.opponent.score - 1);
        gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm++);
    }
    saveState();
    updateUI();
});

ui.awayPlus?.addEventListener('click', () => {
    if (!gameState.isHome) {
        gameState.teams.myTeam.stats.points++;
        gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm++);
    } else {
        gameState.teams.opponent.score++;
        gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm--);
    }
    saveState();
    updateUI();
});

ui.awayMinus?.addEventListener('click', () => {
    if (!gameState.isHome) {
        gameState.teams.myTeam.stats.points = Math.max(0, gameState.teams.myTeam.stats.points - 1);
        gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm--);
    } else {
        gameState.teams.opponent.score = Math.max(0, gameState.teams.opponent.score - 1);
        gameState.teams.myTeam.players.filter(p => p.active).forEach(p => p.pm++);
    }
    saveState();
    updateUI();
});



// --- Scouting Radar Logic ---
function initRadarView() {
    if (ui.radarPlayerA.options.length > 0) {
        renderRadarChart();
        return;
    }
    const allPlayers = window.DB.load(window.DB.KEYS.PLAYERS) || [];
    const leagueAvg = window.AnalyticsEngine.getLeagueAverages(allPlayers);

    // Populate Selectors
    ui.radarPlayerA.innerHTML = allPlayers.map(p => `<option value="${p.id}">${p.name} (#${p.number})</option>`).join('');
    ui.radarPlayerB.innerHTML = `
        <option value="league">Promedio de la Liga</option>
        ${allPlayers.map(p => `<option value="${p.id}">${p.name} (#${p.number})</option>`).join('')}
    `;

    renderRadarChart();
}

ui.radarPlayerA?.addEventListener('change', renderRadarChart);
ui.radarPlayerB?.addEventListener('change', renderRadarChart);
ui.backFromRadar?.addEventListener('click', () => showView('tracker'));

function renderRadarChart() {
    const allPlayers = window.DB.load(window.DB.KEYS.PLAYERS) || [];
    const idA = ui.radarPlayerA.value;
    const idB = ui.radarPlayerB.value;

    const playerA = allPlayers.find(p => p.id === idA);
    let playerB;
    if (idB === 'league') {
        playerB = window.AnalyticsEngine.getLeagueAverages(allPlayers);
    } else {
        playerB = allPlayers.find(p => p.id === idB);
    }

    const dataA = window.AnalyticsEngine.getRadarData(playerA, allPlayers);
    const dataB = window.AnalyticsEngine.getRadarData(playerB, allPlayers);

    if (!dataA) return;

    // SVG Specs
    const size = 400;
    const center = size / 2;
    const radius = 150;
    const categories = Object.values(dataA);
    const angleStep = (Math.PI * 2) / categories.length;

    // Build SVG
    let svgHtml = '';

    // 1. Draw Grid (Background Pentagons)
    for (let i = 1; i <= 5; i++) {
        const r = (radius / 5) * i;
        const pts = categories.map((_, idx) => {
            const angle = idx * angleStep - Math.PI / 2;
            return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
        }).join(' ');
        svgHtml += `<polygon points="${pts}" class="radar-grid" fill="none" />`;
    }

    // 2. Draw Axes and Labels
    categories.forEach((cat, idx) => {
        const angle = idx * angleStep - Math.PI / 2;
        const x = center + radius * Math.cos(angle);
        const y = center + radius * Math.sin(angle);
        svgHtml += `<line x1="${center}" y1="${center}" x2="${x}" y2="${y}" class="radar-axis" />`;

        // Labels
        const lx = center + (radius + 25) * Math.cos(angle);
        const ly = center + (radius + 25) * Math.sin(angle);
        svgHtml += `
            <text x="${lx}" y="${ly}" class="radar-label" text-anchor="middle" dominant-baseline="middle" 
                  onmouseover="showRadarTooltip(event, '${cat.raw}')" onmouseout="hideRadarTooltip()">
                ${cat.label}
            </text>`;
    });

    // 3. Draw Player Polygons
    const drawPoly = (data, className) => {
        if (!data) return '';
        const pts = Object.values(data).map((cat, idx) => {
            const angle = idx * angleStep - Math.PI / 2;
            const r = (cat.value / 100) * radius;
            return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
        }).join(' ');
        return `<polygon points="${pts}" class="radar-polygon ${className}" />`;
    };

    svgHtml += drawPoly(dataB, 'radar-player-b');
    svgHtml += drawPoly(dataA, 'radar-player-a');

    ui.radarSvg.innerHTML = svgHtml;

    // Update Legend
    document.getElementById('legend-name-a').textContent = playerA?.name || 'Player A';
    document.getElementById('legend-name-b').textContent = playerB?.name || 'Player B';
}

window.showRadarTooltip = (e, text) => {
    const tt = document.getElementById('radar-tooltip');
    tt.innerHTML = `<strong>Raw Data:</strong> ${text}`;
    tt.classList.remove('hidden');
    tt.style.left = `${e.clientX + 10}px`;
    tt.style.top = `${e.clientY + 10}px`;
};

window.hideRadarTooltip = () => {
    document.getElementById('radar-tooltip').classList.add('hidden');
};

function renderIndividualFourFactors(player) {
    const s = player.seasonStats || window.DB.getEmptyStats();
    const games = window.DB.load(window.DB.KEYS.GAMES) || [];

    // Aggregate Team and Opponent Context for this specific player's season
    const playerGames = games.filter(g => (g.myTeamRoster || []).some(gp => gp.id === player.id));

    const teamContext = { orb: 0 };
    const oppContext = { drb: 0 };
    let hasAllContext = true;

    playerGames.forEach(g => {
        const gameRoster = g.myTeamRoster || [];
        gameRoster.forEach(rp => teamContext.orb += (rp.orb || 0));

        if (g.opponentStats?.drb) oppContext.drb += g.opponentStats.drb;
        else hasAllContext = false;
    });

    // 1. eFG%
    updateFFCard('efg', window.AnalyticsEngine.calculateEFG(s), 50, '%', false, s);

    // 2. TOV%
    updateFFCard('tov', window.AnalyticsEngine.calculateTOVPercent(s), 15, '%', true, s);

    // 3. ORB% (Strict)
    const orbVal = window.AnalyticsEngine.calculateORBPercentStrict(player, teamContext, hasAllContext ? oppContext : null);
    updateFFCard('orb', orbVal, 30, '%', false, s);

    // 4. FTr
    updateFFCard('ftr', window.AnalyticsEngine.calculateFTR(s), 0.250, '', false, s);
}

function updateFFCard(id, value, threshold, suffix = '%', invert = false, s) {
    const el = document.getElementById('pff-' + id);
    const valSpan = el.querySelector('.val');

    el.classList.remove('missing', 'good', 'bad');
    el.title = "";

    if (value === 'DATA_MISSING') {
        el.classList.add('missing');
        valSpan.textContent = "??";
        el.title = "Se requiere el dato 'Rebotes Defensivos del Rival' para calcular esta métrica con precisión.";
        return;
    }

    const num = parseFloat(value);
    if (isNaN(num) || (id === 'efg' && (!s || s.fga === 0))) {
        valSpan.textContent = "N/A";
        return;
    }

    valSpan.textContent = num.toFixed(id === 'ftr' ? 3 : 1) + suffix;

    const isGood = invert ? (num <= threshold) : (num >= threshold);
    el.classList.add(isGood ? 'good' : 'bad');
}


function initSeasonFilter() {
    if (ui.seasonTeamFilter.options.length > 1) return; // Already populated
    const teams = window.DB.getTeams() || [];
    ui.seasonTeamFilter.innerHTML = '<option value="all">Todos los Equipos</option>' +
        teams.map(t => `<option value="${t.id}">${t.name}</option>`).join('');

    ui.seasonTeamFilter.addEventListener('change', renderSeasonStats);
}

function renderFourFactors() {
    const allGames = window.DB.load(window.DB.KEYS.GAMES) || [];
    const teamId = gameState.teams.myTeam.id;
    const teamGames = allGames.filter(g => g.teamId === teamId);

    if (teamGames.length === 0) return;

    // Aggregate Totals
    const totals = { fga: 0, fgm: 0, fg3m: 0, fta: 0, ftm: 0, tov: 0, orb: 0 };
    const oppTotals = { drb: 0 };

    teamGames.forEach(g => {
        const stats = g.teams.myTeam.stats;
        Object.keys(totals).forEach(k => totals[k] += (stats[k] || 0));
        oppTotals.drb += (g.opponentStats?.drb || 0);
    });

    const factors = window.AnalyticsEngine.getFourFactors(totals, oppTotals);

    // eFG%
    updateFactorCard('efg', factors.efg, 50, '%');
    // TOV%
    updateFactorCard('tov', factors.tov, 15, '%', true);
    // ORB%
    updateFactorCard('orb', factors.orb || 0, 30, '%');
    // FTr
    updateFactorCard('ftr', factors.ftr, 0.250, '');
}

function updateFactorCard(id, value, threshold, suffix, invert = false) {
    const card = document.getElementById('card-' + id);
    if (!card) return;
    const valEl = card.querySelector('.factor-value');
    const bar = card.querySelector('.factor-progress-bar');

    valEl.textContent = value + suffix;

    // Progress Logic (Max scales for visual context)
    let progress = 0;
    if (id === 'ftr') progress = (value / 0.5) * 100;
    else progress = value;

    bar.style.width = Math.min(100, Math.max(0, progress)) + '%';

    const isGood = invert ? (value <= threshold) : (value >= threshold);
    bar.style.background = isGood ? 'var(--accent-success)' : 'var(--accent-danger)';
}

// --- Four Factors Hub Logic [v5.0] ---
let activeHubView = 'team'; // 'team' or 'players'

function initHubListeners() {
    ui.btnViewTeam?.addEventListener('click', () => {
        activeHubView = 'team';
        updateHubTabs();
        renderFourFactorsHub();
    });
    ui.btnViewPlayers?.addEventListener('click', () => {
        activeHubView = 'players';
        updateHubTabs();
        renderFourFactorsHub();
    });
    ui.hubTeamFilter?.addEventListener('change', renderFourFactorsHub);
}

function updateHubTabs() {
    ui.btnViewTeam?.classList.toggle('active', activeHubView === 'team');
    ui.btnViewPlayers?.classList.toggle('active', activeHubView === 'players');
    ui.hubViewTeam?.classList.toggle('hidden', activeHubView !== 'team');
    ui.hubViewPlayers?.classList.toggle('hidden', activeHubView !== 'players');
}

function renderFourFactorsHub() {
    // 1. Init Filter if needed
    if (ui.hubTeamFilter.options.length <= 1) {
        const teams = window.DB.getTeams();
        ui.hubTeamFilter.innerHTML = teams.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
        // Set current team as default if available
        if (gameState.teams?.myTeam?.id) ui.hubTeamFilter.value = gameState.teams.myTeam.id;
    }

    const teamId = ui.hubTeamFilter.value;
    const allGames = window.DB.getGames() || [];
    const teamGames = allGames.filter(g => g.teamId === teamId);

    if (activeHubView === 'team') {
        renderBattleBars(teamGames, teamId);
    } else {
        renderHubPlayerHeatmap(teamId);
    }
}

function renderBattleBars(games, teamId) {
    // Totals for Team and Rival
    const teamStats = window.DB.getEmptyStats();
    const rivalStats = { fgm: 0, fga: 0, fta: 0, tov: 0, drb: 0 };

    // Check if we have a current live game that matches the filter
    const liveTeam = gameState.teams?.myTeam;
    if (liveTeam && (teamId === liveTeam.id || !teamId)) {
        window.DB.mergeStats(teamStats, liveTeam.stats);
        // Live rival data (currently only score/drb/tov if in progress, but we only show finalized battle bars or include live)
        // For simplicity, we only use archival data for the battle bars to ensure "Zero Estimation"
    }

    games.forEach(g => {
        // Aggregate Team
        const mySide = g.myTeamRoster || [];
        mySide.forEach(p => window.DB.mergeStats(teamStats, p));

        // Aggregate Rival (v5.0 expanded closure data)
        rivalStats.fgm += (g.rivalStats?.fgm || 0);
        rivalStats.fga += (g.rivalStats?.fga || 0);
        rivalStats.fta += (g.rivalStats?.fta || 0);
        rivalStats.tov += (g.rivalStats?.tov || 0);
        rivalStats.drb += (g.rivalStats?.drb || 0);
    });

    const factorsTeam = window.AnalyticsEngine.getFourFactors(teamStats, { drb: rivalStats.drb });
    const factorsRival = window.AnalyticsEngine.getFourFactors(
        { points: (rivalStats.fgm * 2), fgm: rivalStats.fgm, fga: rivalStats.fga, fta: rivalStats.fta, tov: rivalStats.tov },
        { drb: teamStats.drb }
    );

    const config = [
        { id: 'efg', label: 'eFG%', weight: '40% weight', valTeam: factorsTeam.efg, valRival: factorsRival.efg, suffix: '%' },
        { id: 'tov', label: 'TOV%', weight: '25% weight', valTeam: factorsTeam.tov, valRival: factorsRival.tov, suffix: '%', invert: true },
        { id: 'orb', label: 'ORB%', weight: '20% weight', valTeam: factorsTeam.orb, valRival: factorsRival.orb, suffix: '%' },
        { id: 'ftr', label: 'FREE THROWS', weight: '15% weight', valTeam: factorsTeam.ftr, valRival: factorsRival.ftr, suffix: '' }
    ];

    ui.battleBarsContainer.innerHTML = config.map(c => {
        const teamNum = parseFloat(c.valTeam);
        const rivalNum = parseFloat(c.valRival);
        const isWin = c.invert ? (teamNum <= rivalNum) : (teamNum >= rivalNum);

        // Normalize bar width for comparison (max 90% for contrast)
        const maxVal = Math.max(teamNum, rivalNum, 1);
        const teamWidth = (teamNum / maxVal) * 90;
        const rivalWidth = (rivalNum / maxVal) * 90;

        return `
            <div class="battle-bar-row">
                <div class="battle-value left">${teamNum.toFixed(c.id === 'ftr' ? 3 : 1)}${c.suffix}</div>
                <div class="battle-team-side left">
                    <div class="battle-fill ${isWin ? 'neon-win' : 'neon-loss'}" style="width: ${teamWidth}%"></div>
                </div>
                
                <div class="factor-label-center">
                    <span class="factor-name-top">${c.label}</span>
                    <span class="factor-weight">${c.weight}</span>
                </div>

                <div class="battle-team-side right">
                    <div class="battle-fill ${!isWin ? 'neon-win' : 'neon-loss'}" style="width: ${rivalWidth}%"></div>
                </div>
                <div class="battle-value right">${rivalNum.toFixed(c.id === 'ftr' ? 3 : 1)}${c.suffix}</div>
            </div>
        `;
    }).join('');
}

function renderHubPlayerHeatmap(teamId) {
    let players = window.DB.getPlayers(teamId);
    if (players.length === 0) {
        ui.hubPlayersBody.innerHTML = '<tr><td colspan="6">No players found for this team.</td></tr>';
        return;
    }

    ui.hubPlayersBody.innerHTML = players.map(p => {
        const s = p.seasonStats || window.DB.getEmptyStats();
        const efg = window.AnalyticsEngine.calculateEFG(s);
        const tov = window.AnalyticsEngine.calculateTOVRate(s);
        const ftr = window.AnalyticsEngine.calculateFTR(s);
        const orb = p.id ? window.AnalyticsEngine.calculateIndividualORB(s, { drb: 'MISSING' }) : 0; // Or global check

        const efgClass = efg > 50 ? 'text-success-neon' : '';
        const tovClass = tov > 20 ? 'text-danger-soft' : '';

        return `
            <tr>
                <td style="text-align: left; font-weight: 800;">#${p.number} ${p.name}</td>
                <td>${(s.min || 0).toFixed(0)}'</td>
                <td class="${efgClass}">
                    <div class="data-bar-bg" style="width: ${Math.min(100, efg)}%"></div>
                    ${efg.toFixed(1)}%
                </td>
                <td class="${tovClass}">
                    <div class="data-bar-bg" style="width: ${Math.min(100, tov)}%"></div>
                    ${tov.toFixed(1)}%
                </td>
                <td>
                    <div class="data-bar-bg" style="width: ${Math.min(100, s.orb || 0)}%"></div>
                    ${s.orb > 0 ? s.orb : '--'}
                </td>
                <td>
                    <div class="data-bar-bg" style="width: ${Math.min(100, ftr * 100)}%"></div>
                    ${ftr.toFixed(3)}
                </td>
            </tr>
        `;
    }).join('');
}

initHubListeners();
updateUI(); // Initial Text Update
renderPlayerPills();
