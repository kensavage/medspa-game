import { createDefaultUpgradeLevels, getUpgradeById, getUpgradeCost } from "../data/upgrades.js";

const SAVE_KEY = "glowline-rush-save-v1";

const defaultSave = {
  bankTips: 0,
  totalTipsEarned: 0,
  runs: 0,
  bestScore: 0,
  bestLevel: 1,
  bestCombo: 0,
  upgrades: createDefaultUpgradeLevels(),
};

class SaveManager {
  constructor() {
    this.storageAvailable = false;
    this.memorySave = structuredClone(defaultSave);
    this.save = this.load();
  }

  load() {
    try {
      const storage = window.localStorage;
      const testKey = `${SAVE_KEY}-test`;
      storage.setItem(testKey, "1");
      storage.removeItem(testKey);
      this.storageAvailable = true;

      const raw = storage.getItem(SAVE_KEY);
      if (!raw) {
        return structuredClone(defaultSave);
      }

      return this.normalize(JSON.parse(raw));
    } catch (error) {
      this.storageAvailable = false;
      return structuredClone(this.memorySave);
    }
  }

  normalize(candidate) {
    return {
      ...structuredClone(defaultSave),
      ...candidate,
      upgrades: {
        ...createDefaultUpgradeLevels(),
        ...(candidate?.upgrades ?? {}),
      },
    };
  }

  get() {
    return structuredClone(this.save);
  }

  getUpgradeLevels() {
    return structuredClone(this.save.upgrades);
  }

  persist() {
    this.memorySave = structuredClone(this.save);
    if (!this.storageAvailable) {
      return false;
    }
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
      return true;
    } catch (error) {
      this.storageAvailable = false;
      return false;
    }
  }

  depositRun(stats) {
    const tips = Math.max(0, Math.floor(stats.tipsCollected ?? 0));
    this.save.bankTips += tips;
    this.save.totalTipsEarned += tips;
    this.save.runs += 1;
    this.save.bestScore = Math.max(this.save.bestScore, Math.floor(stats.score ?? 0));
    this.save.bestLevel = Math.max(this.save.bestLevel, Math.floor(stats.levelReached ?? 1));
    this.save.bestCombo = Math.max(this.save.bestCombo, Math.floor(stats.bestCombo ?? 0));
    this.persist();
    return this.get();
  }

  canBuy(id) {
    const level = this.save.upgrades[id] ?? 0;
    const cost = getUpgradeCost(id, level);
    return cost !== null && this.save.bankTips >= cost;
  }

  buyUpgrade(id) {
    const upgrade = getUpgradeById(id);
    if (!upgrade) {
      return { ok: false, reason: "Unknown upgrade" };
    }

    const currentLevel = this.save.upgrades[id] ?? 0;
    if (currentLevel >= upgrade.maxLevel) {
      return { ok: false, reason: "Max level" };
    }

    const cost = getUpgradeCost(id, currentLevel);
    if (this.save.bankTips < cost) {
      return { ok: false, reason: "Not enough tips" };
    }

    this.save.bankTips -= cost;
    this.save.upgrades[id] = currentLevel + 1;
    this.persist();
    return { ok: true, save: this.get(), cost };
  }

  reset() {
    this.save = structuredClone(defaultSave);
    this.persist();
  }
}

export const saveManager = new SaveManager();
