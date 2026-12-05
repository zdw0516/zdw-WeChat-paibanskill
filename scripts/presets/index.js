const financeNavy = require('./finance-navy/index');
const broadsheet = require('./broadsheet/index');
const minimalElegant = require('./minimal-elegant/index');
const academic = require('./academic/index');
const goldBronze = require('./gold-bronze/index');
const slateFormal = require('./slate-formal/index');
const westudioPresets = require('../westudio/preset-manifest');

const DEFAULT_PRESET_ID = 'ink-chapter';
const PRESETS = {
  'finance-navy': financeNavy,
  'broadsheet': broadsheet,
  'minimal-elegant': minimalElegant,
  'academic': academic,
  'gold-bronze': goldBronze,
  'slate-formal': slateFormal,
  ...westudioPresets,
};

function getPreset(id) {
  return PRESETS[id] || null;
}

function listPresets() {
  return Object.values(PRESETS)
    .map(p => ({
      id: p.id,
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      suitableFor: p.suitableFor,
      meta: p.meta,
    }))
    .sort((a, b) => {
      if (a.id === DEFAULT_PRESET_ID) return -1;
      if (b.id === DEFAULT_PRESET_ID) return 1;
      return 0;
    });
}

module.exports = { PRESETS, getPreset, listPresets };
