export const UPGRADE_COSTS = [100, 220, 480, 950, 1900];

export const UPGRADE_DEFS = [
  {
    id: "sprintTraining",
    name: "Sprint Training",
    maxLevel: 5,
    description: "Owner movement speed rises each level.",
    effect: (level) => `Move speed +${level * 9}%`,
  },
  {
    id: "fasterHands",
    name: "Faster Hands",
    maxLevel: 5,
    description: "Service dispatch cooldown gets shorter.",
    effect: (level) => `Dispatch delay -${level * 8}%`,
  },
  {
    id: "multiArmRig",
    name: "Multi-Arm Assistant Rig",
    maxLevel: 5,
    description: "A premium comedy rig lets more service actions fly at once.",
    effect: (level) => `${getMaxOutgoingActions(level)} outgoing actions`,
  },
  {
    id: "tipMagnet",
    name: "Tip Magnet",
    maxLevel: 5,
    description: "Tips appear more often and are easier to grab.",
    effect: (level) => `Tip chance +${level * 4}%, pickup +${level * 18}px`,
  },
  {
    id: "calmingPresence",
    name: "Calming Presence",
    maxLevel: 5,
    description: "Clients drift in more calmly.",
    effect: (level) => `Client speed -${level * 5}%`,
  },
  {
    id: "roomEfficiency",
    name: "Room Efficiency",
    maxLevel: 5,
    description: "Outgoing trays move faster and rooms reset cleaner.",
    effect: (level) => `Service speed +${level * 6}%`,
  },
  {
    id: "autoCatchReflex",
    name: "Auto-Catch Reflex",
    maxLevel: 5,
    description: "Missed returns sometimes get rescued at the last second.",
    effect: (level) => `${level * 12}% missed-return save chance`,
  },
  {
    id: "luxuryBranding",
    name: "Luxury Branding",
    maxLevel: 5,
    description: "Every clean interaction scores a little richer.",
    effect: (level) => `Score bonus +${level * 6}%`,
  },
  {
    id: "productUpsell",
    name: "Product Upsell",
    maxLevel: 5,
    description: "Collected tips are worth more.",
    effect: (level) => `Tip value +$${level * 2}`,
  },
  {
    id: "recoveryCartWheels",
    name: "Recovery Cart Wheels",
    maxLevel: 5,
    description: "Returns roll back more slowly.",
    effect: (level) => `Return speed -${level * 6}%`,
  },
];

export function createDefaultUpgradeLevels() {
  return Object.fromEntries(UPGRADE_DEFS.map((upgrade) => [upgrade.id, 0]));
}

export function getUpgradeById(id) {
  return UPGRADE_DEFS.find((upgrade) => upgrade.id === id);
}

export function getUpgradeCost(id, currentLevel) {
  const upgrade = getUpgradeById(id);
  if (!upgrade || currentLevel >= upgrade.maxLevel) {
    return null;
  }
  return UPGRADE_COSTS[currentLevel] ?? UPGRADE_COSTS.at(-1) * (currentLevel - UPGRADE_COSTS.length + 2);
}

export function getMaxOutgoingActions(level) {
  if (level <= 0) {
    return 1;
  }
  if (level < 4) {
    return 2;
  }
  return 3;
}

export function getUpgradeEffects(levels) {
  return {
    moveSpeed: 260 * (1 + getLevel(levels, "sprintTraining") * 0.09),
    dispatchCooldown: Math.max(170, 470 * (1 - getLevel(levels, "fasterHands") * 0.08)),
    maxOutgoing: getMaxOutgoingActions(getLevel(levels, "multiArmRig")),
    tipChanceBonus: getLevel(levels, "tipMagnet") * 0.04,
    tipPickupRadius: 46 + getLevel(levels, "tipMagnet") * 18,
    clientSpeedMod: Math.max(0.65, 1 - getLevel(levels, "calmingPresence") * 0.05),
    serviceSpeedMod: 1 + getLevel(levels, "roomEfficiency") * 0.06,
    autoCatchChance: getLevel(levels, "autoCatchReflex") * 0.12,
    scoreMod: 1 + getLevel(levels, "luxuryBranding") * 0.06,
    tipValueBonus: getLevel(levels, "productUpsell") * 2,
    returnSpeedMod: Math.max(0.55, 1 - getLevel(levels, "recoveryCartWheels") * 0.06),
  };
}

function getLevel(levels, id) {
  return levels?.[id] ?? 0;
}
