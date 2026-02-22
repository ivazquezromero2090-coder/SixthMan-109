const fs = require('fs');

// Mock window to load the browser-targeted analytics.js
const window = {};

// Read and eval analytics.js
const analyticsCode = fs.readFileSync('analytics.js', 'utf8');
eval(analyticsCode);

const Engine = window.AnalyticsEngine;

console.log("Running Analytics Engine Tests...");

// Test CAse 1: Perfect Shooting
const perfectGame = {
    fga: 10, fgm: 10, fg3a: 5, fg3m: 5, // 5/5 2pt, 5/5 3pt. Total Pts: 10 + 15 = 25
    fta: 0, ftm: 0,
    orb: 0, drb: 10, tov: 0
};
// eFG% = (10 + 0.5 * 5) / 10 = 12.5 / 10 = 1.25 -> 125%
const efg = Engine.calculateEFG(perfectGame);
console.log(`Test 1 (Perfect Shooting) eFG%: Expected 125, Got ${efg}`);
if (efg !== 125) throw new Error("eFG calculation failed");

// Test Case 2: Possessions (Simplified)
// Poss = FGA - ORB + TOV + 0.44*FTA
const possStats = {
    fga: 100, orb: 10, tov: 10, fta: 10 // 100 - 10 + 10 + 4.4 = 104.4
};
const poss = Engine.calculatePossessions(possStats);
console.log(`Test 2 (Possessions) Value: Expected 104.4, Got ${poss}`);
if (Math.abs(poss - 104.4) > 0.01) throw new Error("Possession calculation failed");

// Test Case 3: Four Factors format
const factors = Engine.getFourFactors(possStats);
console.log("Test 3 (Four Factors Output):", factors);
if (!factors.efg || !factors.tov) throw new Error("Four Factors output missing keys");

console.log("ALL TESTS PASSED");
