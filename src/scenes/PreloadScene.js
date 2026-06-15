import Phaser from "phaser";
import { COLORS, LANES } from "../config/constants.js";

export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super("PreloadScene");
  }

  create() {
    this.createPlayerTextures();
    this.createClientTextures();
    this.createServiceTextures();
    this.createReturnTextures();
    this.createPickupAndHazardTextures();
    this.scene.start("TitleScene");
  }

  createPlayerTextures() {
    const g = this.add.graphics();
    g.fillStyle(COLORS.charcoal, 1);
    g.fillRoundedRect(19, 26, 30, 38, 8);
    g.fillStyle(0xf6c7a8, 1);
    g.fillCircle(34, 17, 13);
    g.fillStyle(COLORS.rose, 1);
    g.fillRoundedRect(24, 40, 20, 16, 4);
    g.fillStyle(COLORS.gold, 1);
    g.fillCircle(43, 18, 3);
    g.fillStyle(COLORS.sage, 1);
    g.fillRoundedRect(8, 34, 16, 8, 4);
    g.fillRoundedRect(44, 34, 16, 8, 4);
    g.generateTexture("owner", 68, 72);
    g.clear();

    g.lineStyle(5, COLORS.gold, 1);
    g.beginPath();
    g.moveTo(10, 38);
    g.lineTo(28, 30);
    g.lineTo(42, 30);
    g.lineTo(60, 38);
    g.strokePath();
    g.lineStyle(4, COLORS.teal, 1);
    g.beginPath();
    g.moveTo(5, 50);
    g.lineTo(26, 40);
    g.moveTo(63, 50);
    g.lineTo(42, 40);
    g.strokePath();
    g.generateTexture("assistant_rig", 68, 72);
    g.destroy();
  }

  createClientTextures() {
    const specs = [
      ["client_standard", 0x7fa7d9, COLORS.sage, "standard"],
      ["client_vip", COLORS.gold, COLORS.rose, "vip"],
      ["client_impatient", COLORS.coral, COLORS.charcoal, "impatient"],
      ["client_influencer", COLORS.lavender, COLORS.teal, "influencer"],
      ["client_nervous", 0xa7d9ce, COLORS.blue, "nervous"],
    ];

    for (const [key, bodyColor, accentColor, kind] of specs) {
      const g = this.add.graphics();
      g.fillStyle(0xf4c7ab, 1);
      g.fillCircle(34, 18, 13);
      g.fillStyle(bodyColor, 1);
      g.fillRoundedRect(14, 32, 40, 32, 9);
      g.fillStyle(accentColor, 1);
      g.fillRoundedRect(20, 38, 28, 8, 4);
      g.fillStyle(COLORS.charcoal, 1);
      g.fillCircle(30, 17, 2);
      g.fillCircle(39, 17, 2);

      if (kind === "vip") {
        g.fillStyle(COLORS.gold, 1);
        g.fillTriangle(21, 7, 27, 0, 32, 7);
        g.fillTriangle(31, 7, 37, 0, 43, 7);
        g.fillRect(21, 7, 22, 4);
      } else if (kind === "impatient") {
        g.lineStyle(3, COLORS.fail, 1);
        g.strokeCircle(56, 14, 8);
      } else if (kind === "influencer") {
        g.fillStyle(COLORS.charcoal, 1);
        g.fillRoundedRect(50, 23, 10, 16, 2);
        g.fillStyle(COLORS.white, 1);
        g.fillCircle(55, 31, 2);
      } else if (kind === "nervous") {
        g.fillStyle(COLORS.white, 1);
        g.fillCircle(15, 18, 3);
        g.fillCircle(51, 18, 3);
      }

      g.generateTexture(key, 68, 70);
      g.destroy();
    }
  }

  createServiceTextures() {
    for (const lane of LANES) {
      const g = this.add.graphics();
      g.fillStyle(lane.accent, 1);
      g.fillRoundedRect(2, 7, 60, 20, 8);
      g.fillStyle(COLORS.white, 0.94);
      g.fillRoundedRect(10, 11, 34, 11, 4);
      g.fillStyle(COLORS.gold, 1);
      g.fillCircle(50, 17, 6);
      g.generateTexture(lane.serviceTexture, 64, 34);
      g.destroy();
    }
  }

  createReturnTextures() {
    const returns = [
      ["return_form", COLORS.white, COLORS.blue],
      ["return_card", 0xfff2c9, COLORS.coral],
      ["return_basket", 0xcde9d5, COLORS.sage],
      ["return_cart", 0xd5e4f7, COLORS.blue],
    ];

    for (const [key, fill, accent] of returns) {
      const g = this.add.graphics();
      g.fillStyle(fill, 1);
      g.fillRoundedRect(4, 8, 44, 26, 6);
      g.lineStyle(3, accent, 1);
      g.strokeRoundedRect(4, 8, 44, 26, 6);
      g.lineStyle(2, COLORS.charcoal, 0.55);
      g.beginPath();
      g.moveTo(13, 17);
      g.lineTo(38, 17);
      g.moveTo(13, 25);
      g.lineTo(33, 25);
      g.strokePath();
      if (key === "return_cart") {
        g.fillStyle(COLORS.charcoal, 1);
        g.fillCircle(14, 37, 3);
        g.fillCircle(38, 37, 3);
      }
      g.generateTexture(key, 54, 42);
      g.destroy();
    }
  }

  createPickupAndHazardTextures() {
    const g = this.add.graphics();
    g.fillStyle(COLORS.gold, 1);
    g.fillRoundedRect(4, 8, 44, 26, 7);
    g.fillStyle(0xfff6b7, 1);
    g.fillCircle(26, 21, 9);
    g.lineStyle(3, COLORS.charcoal, 0.45);
    g.strokeRoundedRect(4, 8, 44, 26, 7);
    g.generateTexture("tip", 52, 42);
    g.clear();

    const hazards = [
      ["hazard_touchup", COLORS.rose, COLORS.gold],
      ["hazard_cooldown", COLORS.coral, COLORS.charcoal],
      ["hazard_spill", COLORS.teal, COLORS.white],
      ["hazard_prep", COLORS.blue, COLORS.gold],
      ["hazard_phone", COLORS.charcoal, COLORS.gold],
      ["hazard_double", COLORS.lavender, COLORS.charcoal],
      ["hazard_review", COLORS.gold, COLORS.rose],
    ];

    for (const [key, fill, accent] of hazards) {
      g.clear();
      g.fillStyle(fill, 1);
      g.fillRoundedRect(4, 4, 48, 48, 10);
      g.lineStyle(4, accent, 1);
      g.strokeRoundedRect(4, 4, 48, 48, 10);
      g.fillStyle(accent, 1);
      g.fillCircle(28, 28, 8);
      g.generateTexture(key, 56, 56);
    }

    g.clear();
    g.fillStyle(COLORS.white, 1);
    g.fillCircle(8, 8, 8);
    g.generateTexture("sparkle", 16, 16);
    g.destroy();
  }
}
