/**
 * HoopAnalytics Pro - Data Layer (db.js)
 * Manages persistent storage for Teams, Players, and Games.
 */

const DB = {
    KEYS: {
        TEAMS: 'hoop_teams_v2',
        PLAYERS: 'hoop_players_v2',
        GAMES: 'hoop_games_v2',
        SETTINGS: 'hoop_settings_v2'
    },

    // --- Core Operations ---
    save: (key, data) => localStorage.setItem(key, JSON.stringify(data)),
    load: (key, defaultVal = []) => {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : defaultVal;
    },

    // --- Teams ---
    getTeams: () => DB.load(DB.KEYS.TEAMS),
    saveTeam: (team) => {
        const teams = DB.getTeams();
        const index = teams.findIndex(t => t.id === team.id);
        if (index > -1) teams[index] = team;
        else teams.push(team);
        DB.save(DB.KEYS.TEAMS, teams);
    },

    // --- Players ---
    getPlayers: (teamId) => {
        const players = DB.load(DB.KEYS.PLAYERS);
        return teamId ? players.filter(p => p.teamId === teamId) : players;
    },
    savePlayer: (player) => {
        const players = DB.load(DB.KEYS.PLAYERS);
        const index = players.findIndex(p => p.id === player.id);
        if (index > -1) players[index] = player;
        else players.push(player);
        DB.save(DB.KEYS.PLAYERS, players);
    },

    // --- Games ---
    getGames: () => DB.load(DB.KEYS.GAMES),
    saveGame: (game) => {
        const games = DB.getGames();
        games.push(game);
        DB.save(DB.KEYS.GAMES, games);
        DB.updateSeasonalStats(game);
    },

    // --- Seasonal Accumulation ---
    updateSeasonalStats: (game) => {
        const players = DB.load(DB.KEYS.PLAYERS);
        const roster = game.myTeamRoster || game.homeRoster; // backwards compatibility
        if (!roster) return;

        // Update stats from game roster
        roster.forEach(gamePlayer => {
            const seasonalPlayer = players.find(p => p.id === gamePlayer.id);
            if (seasonalPlayer) {
                if (!seasonalPlayer.seasonStats) seasonalPlayer.seasonStats = DB.getEmptyStats();
                // In v2, stats are direct properties of the player
                DB.mergeStats(seasonalPlayer.seasonStats, gamePlayer);
                seasonalPlayer.gamesPlayed = (seasonalPlayer.gamesPlayed || 0) + 1;
            }
        });

        DB.save(DB.KEYS.PLAYERS, players);
    },

    getEmptyStats: () => ({
        points: 0, fga: 0, fgm: 0, fg3a: 0, fg3m: 0, fta: 0, ftm: 0,
        orb: 0, drb: 0, ast: 0, tov: 0, stl: 0, blk: 0, pf: 0, fdr: 0, min: 0
    }),

    mergeStats: (target, source) => {
        Object.keys(source).forEach(key => {
            if (typeof source[key] === 'number') {
                target[key] = (target[key] || 0) + source[key];
            }
        });
    }
};

window.DB = DB;
