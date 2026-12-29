import { SAVE_KEY, LEGACY_SAVE_KEYS, OBSOLETE_SAVE_KEYS } from '../constants.js';

export const BACKUP_KEY = SAVE_KEY + '.previous';

export function localSaves(openStorage, loadSession, tabBackup = null) {
  // A file opened offline can briefly lose its local storage on reload.
  // Only use this tab's copy when all persistent slots are empty.
  const forgetTab=()=>{
    try { tabBackup?.storage().removeItem(tabBackup.key); } catch { /* optional */ }
  };

  let knownPrimary = null;
  let knownLegacy = null;
  const open = () => {
    const store = openStorage();
    if (!store) throw new Error('Browser storage is unavailable.');
    return store;
  };

  return {
    forgetTab,
    read() {
      let store;
      try { store = open(); } catch { return { unavailable: true }; }
      let corrupt = false;
      for (const key of [SAVE_KEY, BACKUP_KEY, ...LEGACY_SAVE_KEYS]) {
        let raw;
        try { raw = store.getItem(key); } catch { return { unavailable: true }; }
        if (raw === null) continue;
        try {
          const save = JSON.parse(raw);
          const session = loadSession(save);
          if (key === SAVE_KEY) knownPrimary = raw;
          else if (key !== BACKUP_KEY) knownLegacy = raw;
          return { save, session, recovered: key !== SAVE_KEY && corrupt };
        } catch {
          corrupt = true;
        }
      }
      if(!corrupt && tabBackup){
        try {
          const raw=tabBackup.storage().getItem(tabBackup.key);
          if(raw){
            const save=JSON.parse(raw);
            return {save,session:loadSession(save),tabRestored:true};
          }
        } catch { forgetTab(); }
      }
      return { corrupt };
    },

    write(save) {
      const store = open();
      const raw = JSON.stringify(save);
      const previous = store.getItem(SAVE_KEY);
      // Keep the verified fallback intact when replacing a corrupt primary.
      const fallback = previous !== null && previous === knownPrimary ? previous : knownLegacy;
      if (fallback && fallback !== raw && store.getItem(BACKUP_KEY) !== fallback) {
        store.setItem(BACKUP_KEY, fallback);
      }
      store.setItem(SAVE_KEY, raw);
      try { tabBackup?.storage().setItem(tabBackup.key,raw); } catch { forgetTab(); }
      knownPrimary = raw;
      knownLegacy = null;
      for (const key of [...LEGACY_SAVE_KEYS, ...OBSOLETE_SAVE_KEYS]) {
        try { if (store.getItem(key) !== null) store.removeItem(key); } catch { /* primary committed */ }
      }
    },

    clear() {
      forgetTab();
      const store = open();
      for (const key of [SAVE_KEY, BACKUP_KEY, ...LEGACY_SAVE_KEYS]) store.removeItem(key);
      knownPrimary = null;
      knownLegacy = null;
    }
  };
}
