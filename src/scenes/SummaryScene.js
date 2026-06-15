import Phaser from "phaser";
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from "../config/constants.js";
import { saveManager } from "../utils/SaveManager.js";
import { createTextButton, formatTips } from "../utils/ui.js";
import { audioManager } from "../utils/AudioManager.js";

export default class SummaryScene extends Phaser.Scene {
  constructor() {
    super("SummaryScene");
  }

  create(data) {
    this.stats = data.stats ?? {
      score: 0,
      levelReached: 1,
      clientsServed: 0,
      tipsCollected: 0,
      bestCombo: 0,
    };
    this.save = saveManager.depositRun(this.stats);
    this.registry.set("save", this.save);
    audioManager.play("combo");

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.cream);
    this.add.rectangle(0, 0, GAME_WIDTH, 114, COLORS.mint, 0.34).setOrigin(0);
    this.add.rectangle(GAME_WIDTH / 2, 410, 820, 420, COLORS.white, 0.93).setStrokeStyle(3, COLORS.gold);

    this.add.text(GAME_WIDTH / 2, 74, "RUN SUMMARY", {
      fontFamily: "Arial, sans-serif",
      fontSize: "54px",
      fontStyle: "900",
      color: "#20313b",
    }).setOrigin(0.5);

    const rows = [
      ["Score", this.stats.score],
      ["Level reached", this.stats.levelReached],
      ["Clients served", this.stats.clientsServed],
      ["Tips collected this run", formatTips(this.stats.tipsCollected)],
      ["Best combo", `x${this.stats.bestCombo}`],
      ["New bank total", formatTips(this.save.bankTips)],
    ];

    rows.forEach(([label, value], index) => {
      const y = 238 + index * 48;
      this.add.text(360, y, label, {
        fontFamily: "Arial, sans-serif",
        fontSize: "24px",
        fontStyle: "700",
        color: "#51616b",
      });
      this.add.text(850, y, String(value), {
        fontFamily: "Arial, sans-serif",
        fontSize: "25px",
        fontStyle: "900",
        color: "#20313b",
      }).setOrigin(1, 0);
    });

    createTextButton(this, 470, 624, "UPGRADE SHOP", () => {
      this.scene.start("ShopScene", { fromSummary: true });
    }, { width: 260, height: 60, fill: COLORS.rose });

    createTextButton(this, 772, 624, "NEXT RUN", () => {
      this.scene.start("GameScene");
    }, { width: 220, height: 60, fill: COLORS.charcoal });
  }
}
