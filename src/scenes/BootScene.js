import Phaser from "phaser";
import { saveManager } from "../utils/SaveManager.js";

export default class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  create() {
    this.registry.set("save", saveManager.get());
    this.registry.set("storageAvailable", saveManager.storageAvailable);
    this.scene.start("PreloadScene");
  }
}
