import Phaser from "phaser";
import { COLORS, GAME_HEIGHT, GAME_WIDTH, LANES } from "../config/constants.js";
import { saveManager } from "../utils/SaveManager.js";
import { audioManager } from "../utils/AudioManager.js";
import { addWrappedText, createPanel, createTextButton, formatTips } from "../utils/ui.js";

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super("TitleScene");
  }

  create() {
    this.save = saveManager.get();
    this.drawBackground();
    this.createTitle();
    this.createActions();
    this.createAudioUnlocks();
  }

  drawBackground() {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.cream);
    this.add.rectangle(GAME_WIDTH / 2, 70, GAME_WIDTH, 140, COLORS.softCream);
    this.add.rectangle(GAME_WIDTH / 2, 650, GAME_WIDTH, 140, COLORS.mint, 0.28);

    for (const [index, lane] of LANES.entries()) {
      const y = 220 + index * 106;
      this.add
        .rectangle(GAME_WIDTH / 2 + 50, y, 1030, 70, lane.color, 0.55)
        .setStrokeStyle(2, lane.accent, 0.35);
      this.add.text(102, y - 16, lane.shortName, {
        fontFamily: "Arial, sans-serif",
        fontSize: "19px",
        fontStyle: "700",
        color: "#20313b",
      });
      this.add.image(1090, y, lane.serviceTexture).setScale(1.2);
    }

    this.add.image(240, 432, "owner").setScale(1.65);
    this.add.image(810, 220, "client_vip").setScale(1.18);
    this.add.image(940, 326, "client_influencer").setScale(1.08);
    this.add.image(760, 432, "client_nervous").setScale(1.1);
    this.add.image(1010, 538, "client_impatient").setScale(1.08);
  }

  createTitle() {
    this.add.text(84, 66, "GLOWLINE RUSH", {
      fontFamily: "Arial, sans-serif",
      fontSize: "66px",
      fontStyle: "900",
      color: "#20313b",
    });
    this.add.text(90, 132, "Luxury med spa arcade chaos", {
      fontFamily: "Arial, sans-serif",
      fontSize: "24px",
      fontStyle: "700",
      color: "#d95f7a",
    });
    this.add.text(90, 176, `Banked tips: ${formatTips(this.save.bankTips)}`, {
      fontFamily: "Arial, sans-serif",
      fontSize: "22px",
      fontStyle: "700",
      color: "#20313b",
    });

    if (!saveManager.storageAvailable) {
      this.add.text(90, 208, "Storage unavailable: upgrades work until this tab closes.", {
        fontFamily: "Arial, sans-serif",
        fontSize: "15px",
        color: "#51616b",
      });
    }
  }

  createActions() {
    createPanel(this, 790, 462, 460, 228, { fill: COLORS.white, alpha: 0.9 });
    this.add.text(586, 370, "Quick Controls", {
      fontFamily: "Arial, sans-serif",
      fontSize: "24px",
      fontStyle: "900",
      color: "#20313b",
    });
    addWrappedText(
      this,
      586,
      408,
      "Move between rooms with W/S or arrow keys. Slide along a room with A/D or left/right. Press Space or Enter to send a treatment, clear a disruption, or catch nearby returns. Grab tips when the lane is safe.",
      396,
      { fontSize: 17, color: "#20313b", lineSpacing: 7 },
    );

    createTextButton(this, 246, 622, "START RUN", () => this.scene.start("GameScene"), {
      width: 245,
      height: 60,
      fontSize: 24,
      fill: COLORS.rose,
      hoverFill: COLORS.coral,
    });
    createTextButton(this, 518, 622, "UPGRADES", () => this.scene.start("ShopScene", { fromTitle: true }), {
      width: 220,
      height: 60,
      fontSize: 22,
      fill: COLORS.charcoal,
    });

    this.sfxButton = createTextButton(this, 836, 622, this.sfxLabel(), () => {
      audioManager.toggleSfx();
      this.sfxButton.label.setText(this.sfxLabel());
    }, {
      width: 150,
      height: 48,
      fontSize: 18,
      fill: COLORS.teal,
      hoverFill: COLORS.sage,
    });
    this.musicButton = createTextButton(this, 1002, 622, this.musicLabel(), () => {
      audioManager.toggleMusic();
      this.musicButton.label.setText(this.musicLabel());
    }, {
      width: 165,
      height: 48,
      fontSize: 18,
      fill: COLORS.gold,
      hoverFill: COLORS.coral,
      textColor: "#20313b",
    });
  }

  createAudioUnlocks() {
    this.input.keyboard?.once("keydown", () => {
      audioManager.unlock();
      audioManager.startMusic();
    });
    this.input.once("pointerdown", () => {
      audioManager.unlock();
      audioManager.startMusic();
    });
  }

  sfxLabel() {
    return audioManager.sfxMuted ? "SFX OFF" : "SFX ON";
  }

  musicLabel() {
    return audioManager.musicMuted ? "MUSIC OFF" : "MUSIC ON";
  }
}
