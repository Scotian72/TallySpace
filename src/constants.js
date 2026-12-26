export const GAME_VERSION = 'v3.6.102';
export const SAVE_VERSION = 3;
export const SAVE_KEY = 'tallyspace.save.v3';
// Older keys we look in (newest first) when there's no current save.
// (v1.0 saves under 'tallyspace.v1.save' predate save versioning and can't load.)
export const LEGACY_SAVE_KEYS = ['tallyspace.save.v2'];
export const OBSOLETE_SAVE_KEYS = ['tallyspace.v1.save'];
export const BOT_SEED = 424242;
