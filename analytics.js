/**
 * HoopAnalytics Pro - Analytics Engine
 * Implements APBRmetrics and Dean Oliver's Four Factors
 */

const AnalyticsEngine = {
    /**
     * Calculate Estimate Possessions
     * Formula: 0.5 * ((Tm FGA + 0.4 * Tm FTA - 1.07 * (Tm ORB / (Tm ORB + Opp DRB)) * (Tm FGA - Tm FG) + Tm TOV) + (Opp ...))
     * Simplified for MVP live tracking: FGA + 0.44*FTA + TOV - ORB
     */
    calculatePossessions: (stats) => {
        const { fga, fta, tov, orb } = stats;
        // Basic possession formula for single-team tracking context
        // Poss = FGA - ORB + TOV + (0.44 * FTA)
        let poss = fga - orb + tov + (0.44 * fta);
        return Math.max(poss, 1); // Avoid division by zero
    },

    /**
     * Calculate Effective Field Goal Percentage (eFG%)
     * Formula: (FGM + 0.5 * 3PM) / FGA
     */
    calculateEFG: (stats) => {
        if (stats.fga === 0) return 0;
        return ((stats.fgm + 0.5 * stats.fg3m) / stats.fga) * 100;
    },

    /**
     * Calculate Turnover Percentage (TOV%)
     * Formula: 100 * TOV / (FGA + 0.44 * FTA + TOV)
     */
    calculateTOVPercent: (stats) => {
        const denom = (stats.fga || 0) + (0.44 * (stats.fta || 0)) + (stats.tov || 0);
        if (denom === 0) return 0;
        return (stats.tov / denom) * 100;
    },

    /**
     * Alias for TOV%
     */
    calculateTOVRate: (stats) => AnalyticsEngine.calculateTOVPercent(stats),

    /**
     * Calculate Assist to Turnover Ratio (AST/TO)
     * Robust handling: If TOV is 0, returns AST value as a "perfect" ratio.
     */
    calculateASTToRatio: (stats) => {
        const ast = stats.ast || 0;
        const tov = stats.tov || 0;
        if (tov === 0) return ast; // No turnovers = "Perfect" decision making
        return parseFloat((ast / tov).toFixed(1));
    },

    /**
     * Calculate Free Throw Rate (FTR)
     * Formula: FTA / FGA
     */
    calculateFTR: (stats) => {
        if (stats.fga === 0) return 0;
        return stats.fta / stats.fga;
    },

    /**
     * Calculate Offensive Rating (OffRtg)
     * Formula: 100 * (Points / Possessions)
     */
    calculateOffRtg: (points, possessions) => {
        if (possessions === 0) return 0;
        return 100 * (points / possessions);
    },

    calculateTSPercent: (pts, fga, fta) => {
        const denom = 2 * (fga + 0.44 * fta);
        if (denom === 0) return 0;
        return (pts / denom) * 100;
    },

    /**
     * Calculate Game Score (GmSc)
     * Formula: PTS + 0.4 * FG - 0.7 * FGA - 0.4 * (FTA - FT) + 0.7 * ORB + 0.3 * DRB + STL + 0.7 * AST + 0.7 * BLK - 0.4 * PF - TOV
     */
    calculateGameScore: (p) => {
        return (p.points || 0) +
            (0.4 * (p.fgm || 0)) -
            (0.7 * (p.fga || 0)) -
            (0.4 * ((p.fta || 0) - (p.ftm || 0))) +
            (0.7 * (p.orb || 0)) +
            (0.3 * (p.drb || 0)) +
            (p.stl || 0) +
            (0.7 * (p.ast || 0)) +
            (0.7 * (p.blk || 0)) -
            (0.4 * (p.pf || 0)) -
            (p.tov || 0);
    },

    /**
     * Paso 0: Calcular Minutos en Pista (Time Parser)
     * Handles 'MM:SS' strings or substitution logs. Capped at 40 min (FIBA).
     */
    calculatePlayerMinutes: (input) => {
        let totalMinutes = 0;

        if (typeof input === 'string' && input.includes(':')) {
            // Case A: clock format 'MM:SS'
            const [mm, ss] = input.split(':').map(Number);
            totalMinutes = mm + (ss / 60);
        } else if (Array.isArray(input)) {
            // Case B: Substitution logs [{in, out}, ...]
            input.forEach(log => {
                const timeIn = typeof log.in === 'string' ? AnalyticsEngine.calculatePlayerMinutes(log.in) : log.in;
                const timeOut = typeof log.out === 'string' ? AnalyticsEngine.calculatePlayerMinutes(log.out) : log.out;
                totalMinutes += Math.abs((timeOut || 0) - (timeIn || 0));
            });
        } else if (typeof input === 'number') {
            totalMinutes = input;
        }

        // Validation: FIBA Max 40 min
        return Math.min(40, Math.max(0, totalMinutes));
    },

    /**
     * Refined USG% calculation (Dean Oliver / FIBA)
     */
    calculateUsageRate: (p, tmStats, playerTimeInput) => {
        const pMinDecimal = AnalyticsEngine.calculatePlayerMinutes(playerTimeInput || p.min || 0);

        // Paso 1: Posesiones del Equipo (Dean Oliver)
        // Team_Possessions = 0.96 * (Team_FGA - Team_ORB + Team_TOV + (0.44 * Team_FTA))
        const tmPoss = 0.96 * ((tmStats.fga || 0) - (tmStats.orb || 0) + (tmStats.tov || 0) + (0.44 * (tmStats.fta || 0)));

        // Paso 2: Jugadas Individuales (Individual Plays)
        // Player_Plays = Player_FGA + Player_TOV + (0.44 * Player_FTA)
        const pPlays = (p.fga || 0) + (p.tov || 0) + (0.44 * (p.fta || 0));

        // Paso 3: USG% Final
        // USG% = 100 * ( (Player_Plays * (Team_Minutes / 5)) / (Player_Minutes_Decimal * Team_Possessions) )
        // Team_Minutes = 200 (FIBA 40x5)
        const tmMinutesTotal = 200;

        if (pMinDecimal === 0 || tmPoss === 0) return 0;

        const usg = 100 * ((pPlays * (tmMinutesTotal / 5)) / (pMinDecimal * tmPoss));

        return parseFloat(usg.toFixed(1));
    },

    /**
     * Calculate Simplified Player Efficiency Rating (uPER)
     * A basic version of John Hollinger's PER
     */
    calculatePER: (p) => {
        // Simplified weights: 
        // (FGM*85.9 + STL*53.9 + 3PM*30 + FTM*33.3 + AST*38.6 + ORB*39.7 + DRB*17 - TOV*53.9 - (FGA-FGM)*39.1 - (FTA-FTM)*19.4) / MIN
        // Here we use a scaled version for MVP
        let score = (p.fgm * 2) + (p.fg3m * 1) + (p.ftm * 1) + (p.ast * 1.5) + (p.orb * 1.2) + (p.drb * 0.8) - (p.tov * 1.5) - ((p.fga - p.fgm) * 1);
        return score;
    },

    /**
     * Calculate Offensive Rebounding Percentage (ORB%) - Strict Mode
     * Formula: (Player_ORB * (Tm_Minutes / 5)) / (Player_Min * (Tm_ORB + Opp_DRB))
     */
    calculateORBPercentStrict: (p, tmStats, oppStats) => {
        const oppDrb = oppStats?.drb;
        if (oppDrb === undefined || oppDrb === null || oppDrb === 0 || oppDrb === 'MISSING') return 'DATA_MISSING';

        const pMin = AnalyticsEngine.calculatePlayerMinutes(p.min || 0);
        if (pMin === 0) return 0;

        const tmOrb = tmStats.orb || 0;
        const tmMinutesTotal = 200; // FIBA

        const denom = pMin * (tmOrb + oppDrb);
        if (denom === 0) return 0;

        const orbPct = 100 * ((p.orb * (tmMinutesTotal / 5)) / denom);
        return parseFloat(orbPct.toFixed(1));
    },

    /**
     * Simplified Team ORB%
     */
    calculateORBPercent: (tmOrb, oppDrb) => {
        if (!tmOrb || !oppDrb || oppDrb === 'MISSING') return 0;
        const denom = tmOrb + oppDrb;
        if (denom === 0) return 0;
        return (tmOrb / denom) * 100;
    },

    /**
     * Individual ORB Alias
     */
    calculateIndividualORB: (p, oppStats) => {
        // Fallback to simple ratio if complex data missing
        if (!oppStats || oppStats.drb === 'MISSING') return p.orb || 0;
        // In a real scenario we'd need team stats too, but for heatmap causa we use simple raw or ratio
        return p.orb || 0;
    },

    /**
     * Get Four Factors Bundle
     */
    getFourFactors: (teamStats, oppStats = {}) => {
        return {
            efg: parseFloat(AnalyticsEngine.calculateEFG(teamStats).toFixed(1)),
            tov: parseFloat(AnalyticsEngine.calculateTOVPercent(teamStats).toFixed(1)),
            ftr: parseFloat(AnalyticsEngine.calculateFTR(teamStats).toFixed(3)),
            orb: oppStats.drb !== undefined ?
                parseFloat(AnalyticsEngine.calculateORBPercent(teamStats.orb, oppStats.drb).toFixed(1)) :
                null
        };
    },

    /**
     * Calculate Net Rating (NetRtg)
     * Normalized to 100 possessions.
     * Estimated player possessions = Team Possessions * (Min / Total Team Min)
     */
    calculateNetRating: (pm, teamPoss, playerMin, totalTeamMin = 200) => {
        if (teamPoss === 0 || playerMin === 0) return 0;
        const playerPoss = teamPoss * (playerMin / totalTeamMin);
        if (playerPoss === 0) return 0;
        return (pm / playerPoss) * 100;
    },

    getProStats: (p, tmStats) => {
        return {
            ts: AnalyticsEngine.calculateTSPercent(p.points, p.fga, p.fta).toFixed(1),
            efg: AnalyticsEngine.calculateEFG(p).toFixed(1),
            gmSc: AnalyticsEngine.calculateGameScore(p).toFixed(1),
            usg: AnalyticsEngine.calculateUsageRate(p, tmStats || {}, p.min).toFixed(1)
        };
    },

    /**
     * Aggregate Team Seasonal Stats
     */
    /**
     * Get Radar Data for a Player
     * Aggregates stats into 5 categories and calculates percentiles
     */
    getRadarData: (player, allPlayers) => {
        if (!player || !allPlayers || allPlayers.length === 0) return null;

        const categories = {
            scoring: { label: "Scoring", value: 0, raw: "" },
            playmaking: { label: "Playmaking", value: 0, raw: "" },
            rebounding: { label: "Rebounding", value: 0, raw: "" },
            defense: { label: "Defense", value: 0, raw: "" },
            impact: { label: "Impact", value: 0, raw: "" }
        };

        const s = player.seasonStats || AnalyticsEngine.getEmptyStats();
        const gp = player.gamesPlayed || 1;
        const dGp = Math.max(1, gp);

        // Raw metrics for percentile comparison
        const metrics = {
            ppg: (s.points / dGp),
            efg: AnalyticsEngine.calculateEFG(s),
            ast: (s.ast / dGp),
            astTo: s.tov > 0 ? (s.ast / s.tov) : s.ast,
            reb: (s.orb + s.drb) / dGp,
            stl: (s.stl / dGp),
            blk: (s.blk / dGp),
            fdr: (s.fdr || 0) / dGp,
            usg: AnalyticsEngine.calculateUsageRate(player, s, s.min),
            pm: (s.pm || 0) / dGp
        };

        // Calculate percentiles against all players
        const percentiles = AnalyticsEngine.calculatePercentiles(metrics, allPlayers);

        // Aggregate into categories (Average of percentiles)
        categories.scoring.value = (percentiles.ppg + percentiles.efg) / 2;
        categories.scoring.raw = `${metrics.ppg.toFixed(1)} PPG | ${metrics.efg.toFixed(1)}% eFG`;

        categories.playmaking.value = (percentiles.ast + percentiles.astTo) / 2;
        categories.playmaking.raw = `${metrics.ast.toFixed(1)} AST | ${metrics.astTo.toFixed(1)} A/TO`;

        categories.rebounding.value = percentiles.reb;
        categories.rebounding.raw = `${metrics.reb.toFixed(1)} REB`;

        categories.defense.value = (percentiles.stl + percentiles.blk) / 2;
        categories.defense.raw = `${metrics.stl.toFixed(1)} STL | ${metrics.blk.toFixed(1)} BLK`;

        categories.impact.value = (percentiles.usg + percentiles.pm + percentiles.fdr) / 3;
        categories.impact.raw = `${metrics.usg.toFixed(1)}% USG | ${metrics.pm.toFixed(1)} +/-`;

        return categories;
    },

    calculatePercentiles: (playerMetrics, allPlayers) => {
        const results = {};
        const keys = Object.keys(playerMetrics);

        keys.forEach(key => {
            const values = allPlayers.map(p => {
                const s = p.seasonStats || AnalyticsEngine.getEmptyStats();
                const dGp = Math.max(1, p.gamesPlayed || 0);
                if (key === 'ppg') return s.points / dGp;
                if (key === 'efg') return AnalyticsEngine.calculateEFG(s);
                if (key === 'ast') return s.ast / dGp;
                if (key === 'astTo') return s.tov > 0 ? (s.ast / s.tov) : s.ast;
                if (key === 'reb') return (s.orb + s.drb) / dGp;
                if (key === 'stl') return s.stl / dGp;
                if (key === 'blk') return s.blk / dGp;
                if (key === 'fdr') return (s.fdr || 0) / dGp;
                if (key === 'usg') return AnalyticsEngine.calculateUsageRate(p, s, s.min);
                if (key === 'pm') return (s.pm || 0) / dGp;
                return 0;
            }).sort((a, b) => a - b);

            const val = playerMetrics[key];
            const rank = values.filter(v => v < val).length;
            results[key] = (rank / Math.max(1, values.length)) * 100;
        });

        return results;
    },

    getLeagueAverages: (allPlayers) => {
        if (!allPlayers || allPlayers.length === 0) return null;
        const total = allPlayers.length;
        // Mock a "League Average" player for comparison
        return {
            name: "League Average",
            isLeagueAvg: true,
            seasonStats: {
                points: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.points || 0), 0) / total,
                fga: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.fga || 0), 0) / total,
                fgm: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.fgm || 0), 0) / total,
                fg3m: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.fg3m || 0), 0) / total,
                ast: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.ast || 0), 0) / total,
                tov: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.tov || 0), 0) / total,
                orb: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.orb || 0), 0) / total,
                drb: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.drb || 0), 0) / total,
                stl: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.stl || 0), 0) / total,
                blk: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.blk || 0), 0) / total,
                pm: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.pm || 0), 0) / total,
                fdr: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.fdr || 0), 0) / total,
                fta: allPlayers.reduce((acc, p) => acc + (p.seasonStats?.fta || 0), 0) / total,
            },
            gamesPlayed: 1
        };
    }
};

// Export to window for simple non-module usage
window.AnalyticsEngine = AnalyticsEngine;
