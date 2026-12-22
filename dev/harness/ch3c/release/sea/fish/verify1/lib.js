const L = require('../../../../part7/lib.js'); const path = require('path');
const SEA = (process.env.GAME_ROOT || '').includes('/sea/'); const TAG = (SEA ? 'sea' : 'base') + (process.argv.includes('--mobile') ? '-m' : '');
module.exports = { ...L, SEA, TAG, mob: process.argv.includes('--mobile'), OUT: path.join(__dirname, 'logs'), SHOTS: path.join(__dirname, 'shots') };
