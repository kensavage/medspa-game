import Phaser from "phaser";
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from "../config/constants.js";
import { UPGRADE_DEFS, getUpgradeCost } from "../data/upgrades.js";
import { saveManager } from "../utils/SaveManager.js";
import { audioManager } from "../utils/AudioManager.js";
import { createTextButton, formatTips } from "../utils/ui.js";

export default class ShopScene extends Phaser.Scene {
  constructor() {
    super("ShopScene");
  }

  create(data) {
    this.fromTitle = data.fromTitle ?? false;
    this.draw();
  }

  draw() {
    this.children.removeAll();
    this.save = saveManager.get();

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.cream);
    this.add.rectangle(GAME_WIDTH / 2, 74, GAME_WIDTH, 148, COLORS.softCream);
    this.add.text(62, 42, "PERMANENT UPGRADE SHOP", {
      fontFamily: "Arial, sans-serif",
      fontSize: "42px",
      fontStyle: "900",
      color: "#20313b",
    });
    this.add.text(928, 52, `Bank: ${formatTips(this.save.bankTips)}`, {
      fontFamily: "Arial, sans-serif",
      fontSize: "28px",
      fontStyle: "900",
      color: "#d95f7a",
    });

    UPGRADE_DEFS.forEach((upgrade, index) => this.drawUpgradeRow(upgrade, index));

    createTextButton(this, 380, 668, "START NEXT RUN", () => {
      this.scene.start("GameScene");
    }, { width: 260, height: 54, fill: COLORS.rose });
    createTextButton(this, 650, 668, "TITLE", () => {
      this.scene.start("TitleScene");
    }, { width: 150, height: 54, fill: COLORS.charcoal });
  }

  drawUpgradeRow(upgrade, index) {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = 70 + col * 585;
    const y = 126 + row * 103;
    const width = 545;
    const height = 88;
    const level = this.save.upgrades[upgrade.id] ?? 0;
    const cost = getUpgradeCost(upgrade.id, level);
    const canBuy = cost !== null && this.save.bankTips >= cost;

    this.add.rectangle(x, y, width, height, COLORS.white, 0.9).setOrigin(0).setStrokeStyle(2, COLORS.gold, 0.55);
    this.add.text(x + 18, y + 12, upgrade.name, {
      fontFamily: "Arial, sans-serif",
      fontSize: "20px",
      fontStyle: "900",
      color: "#20313b",
    });
    this.add.text(x + 18, y + 40, `Lv ${level}/${upgrade.maxLevel} - ${level >= upgrade.maxLevel ? "MAXED" : upgrade.effect(level + 1)}`, {
      fontFamily: "Arial, sans-serif",
      fontSize: "16px",
      fontStyle: "700",
      color: "#51616b",
    });
    this.add.text(x + 18, y + 63, upgrade.description, {
      fontFamily: "Arial, sans-serif",
      fontSize: "13px",
      color: "#51616b",
    });

    const label = cost === null ? "MAX" : `BUY ${formatTips(cost)}`;
    createTextButton(this, x + width - 82, y + 45, label, () => {
      const result = saveManager.buyUpgrade(upgrade.id);
      if (result.ok) {
        audioManager.play("tip");
      } else {
        audioManager.play("fail");
      }
      this.draw();
    }, {
      width: 132,
      height: 42,
      fontSize: 15,
      fill: canBuy ? COLORS.sage : COLORS.slate,
      hoverFill: COLORS.teal,
      disabled: cost === null,
      textColor: canBuy ? "#20313b" : "#fff8f1",
    });
  }
}
