import Phaser from "phaser";
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from "../config/constants.js";
import { createTextButton, formatTips } from "../utils/ui.js";
import { audioManager } from "../utils/AudioManager.js";

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOverScene");
  }

  create(data) {
    this.stats = data.stats;
    audioManager.play("fail");

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.charcoal);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 850, 500, COLORS.cream, 0.97).setStrokeStyle(4, COLORS.gold);
    this.add.text(GAME_WIDTH / 2, 174, "GAME OVER", {
      fontFamily: "Arial, sans-serif",
      fontSize: "60px",
      fontStyle: "900",
      color: "#d95f7a",
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 246, "The lobby survived. Barely.", {
      fontFamily: "Arial, sans-serif",
      fontSize: "24px",
      fontStyle: "700",
      color: "#20313b",
    }).setOrigin(0.5);

    const lines = [
      `Score: ${this.stats.score}`,
      `Level reached: ${this.stats.levelReached}`,
      `Clients served: ${this.stats.clientsServed}`,
      `Tips collected: ${formatTips(this.stats.tipsCollected)}`,
      `Best combo: x${this.stats.bestCombo}`,
    ];
    lines.forEach((line, index) => {
      this.add.text(GAME_WIDTH / 2, 304 + index * 34, line, {
        fontFamily: "Arial, sans-serif",
        fontSize: "23px",
        color: "#20313b",
      }).setOrigin(0.5);
    });

    createTextButton(this, GAME_WIDTH / 2 - 135, 552, "RUN SUMMARY", () => {
      this.scene.start("SummaryScene", { stats: this.stats });
    }, { width: 250, height: 58, fill: COLORS.rose });

    createTextButton(this, GAME_WIDTH / 2 + 150, 552, "TRY AGAIN", () => {
      this.scene.start("GameScene");
    }, { width: 220, height: 58, fill: COLORS.charcoal });
  }
}
