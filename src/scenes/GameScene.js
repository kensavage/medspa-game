import Phaser from "phaser";
import {
  CLIENT_FAIL_X,
  CLIENT_TYPES,
  COLORS,
  COMBO,
  DISRUPTIONS,
  GAME_HEIGHT,
  GAME_WIDTH,
  LANES,
  LANE_END_X,
  LANE_START_X,
  LEVEL_CONFIG,
  PLAYER_MAX_X,
  PLAYER_MIN_X,
  SERVICE_END_X,
} from "../config/constants.js";
import { getUpgradeEffects } from "../data/upgrades.js";
import { saveManager } from "../utils/SaveManager.js";
import { audioManager } from "../utils/AudioManager.js";
import { createPanel, createTextButton, formatTips } from "../utils/ui.js";

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  create() {
    this.save = saveManager.get();
    this.effects = getUpgradeEffects(this.save.upgrades);
    this.level = 1;
    this.score = 0;
    this.reputation = 5;
    this.combo = 0;
    this.bestCombo = 0;
    this.clientsServed = 0;
    this.tipsCollected = 0;
    this.servedThisLevel = 0;
    this.currentLane = 0;
    this.lastDispatchAt = -1000;
    this.spawnTimer = 1250;
    this.hazardTimer = 14000;
    this.comboExpiresAt = 0;
    this.levelTarget = this.getLevelTarget();
    this.isPaused = false;
    this.isRunOver = false;
    this.intermission = false;
    this.tutorialActive = true;

    this.clients = [];
    this.services = [];
    this.returns = [];
    this.tips = [];
    this.hazards = [];

    this.drawWorld();
    this.createPlayer();
    this.createHud();
    this.createInput();
    this.createTouchControls();
    this.createTutorialOverlay();
    audioManager.startMusic();
  }

  drawWorld() {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.cream);
    this.add.rectangle(GAME_WIDTH / 2, 42, GAME_WIDTH, 84, COLORS.softCream);
    this.add.rectangle(68, 380, 136, 572, COLORS.white, 0.78).setStrokeStyle(2, COLORS.gold, 0.5);
    this.add.rectangle(1092, 380, 156, 548, COLORS.white, 0.42).setStrokeStyle(2, COLORS.gold, 0.28);

    this.add.text(24, 98, "Reception", {
      fontFamily: "Arial, sans-serif",
      fontSize: "16px",
      fontStyle: "900",
      color: "#51616b",
    });
    this.add.text(1030, 98, "Treatment wing", {
      fontFamily: "Arial, sans-serif",
      fontSize: "16px",
      fontStyle: "900",
      color: "#51616b",
    });

    for (const lane of LANES) {
      this.add.rectangle(GAME_WIDTH / 2 + 32, lane.y, 1070, 86, lane.color, 0.45);
      this.add.rectangle(GAME_WIDTH / 2 + 32, lane.y + 42, 1070, 3, lane.accent, 0.22);
      this.add.rectangle(1072, lane.y, 120, 56, lane.color, 0.88).setStrokeStyle(2, lane.accent, 0.7);
      this.add.image(1110, lane.y, lane.serviceTexture).setScale(1.05);
      this.add.text(24, lane.y - 18, lane.shortName, {
        fontFamily: "Arial, sans-serif",
        fontSize: "18px",
        fontStyle: "900",
        color: "#20313b",
      });
      this.add.text(24, lane.y + 8, lane.serviceName, {
        fontFamily: "Arial, sans-serif",
        fontSize: "13px",
        color: "#51616b",
      });
    }

    this.add.rectangle((LANE_START_X + LANE_END_X) / 2, 604, LANE_END_X - LANE_START_X, 3, COLORS.gold, 0.45);
  }

  createPlayer() {
    this.player = this.add.container(170, LANES[this.currentLane].y);
    this.playerRig = this.add.image(0, 0, "assistant_rig").setVisible((this.save.upgrades.multiArmRig ?? 0) > 0);
    this.playerSprite = this.add.image(0, 0, "owner");
    this.player.add([this.playerRig, this.playerSprite]);
    this.player.setDepth(30);
    this.targetX = this.player.x;
  }

  createHud() {
    const textStyle = {
      fontFamily: "Arial, sans-serif",
      fontSize: "20px",
      fontStyle: "900",
      color: "#20313b",
    };
    this.scoreText = this.add.text(22, 17, "", textStyle);
    this.repText = this.add.text(214, 17, "", textStyle);
    this.levelText = this.add.text(382, 17, "", textStyle);
    this.comboText = this.add.text(516, 17, "", textStyle);
    this.tipText = this.add.text(682, 17, "", textStyle);
    this.bankText = this.add.text(878, 17, "", textStyle);
    this.statusText = this.add.text(22, 50, "", {
      fontFamily: "Arial, sans-serif",
      fontSize: "15px",
      fontStyle: "700",
      color: "#51616b",
    });
    this.updateHud();
  }

  createInput() {
    this.keys = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      p: Phaser.Input.Keyboard.KeyCodes.P,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
    });

    this.input.keyboard.on("keydown", () => {
      audioManager.unlock();
    });
    this.input.on("pointerdown", (pointer) => {
      audioManager.unlock();
      if (this.tutorialActive || this.isPaused || pointer.y > 620 || pointer.y < 88) {
        return;
      }
      this.selectLane(this.getNearestLaneIndex(pointer.y));
      this.targetX = Phaser.Math.Clamp(pointer.x, PLAYER_MIN_X, PLAYER_MAX_X);
    });
  }

  createTouchControls() {
    const baseY = 674;
    createTextButton(this, 78, baseY, "UP", () => this.selectLane(this.currentLane - 1), {
      width: 116,
      height: 46,
      fontSize: 17,
      fill: COLORS.sage,
      hoverFill: COLORS.teal,
      textColor: "#20313b",
    });
    createTextButton(this, 206, baseY, "DOWN", () => this.selectLane(this.currentLane + 1), {
      width: 128,
      height: 46,
      fontSize: 17,
      fill: COLORS.sage,
      hoverFill: COLORS.teal,
      textColor: "#20313b",
    });
    createTextButton(this, 1080, baseY, "SERVICE", () => this.handleAction(), {
      width: 158,
      height: 50,
      fontSize: 18,
      fill: COLORS.rose,
      hoverFill: COLORS.coral,
    });
    createTextButton(this, 1234, baseY, "II", () => this.togglePause(), {
      width: 70,
      height: 50,
      fontSize: 19,
      fill: COLORS.charcoal,
    });
  }

  createTutorialOverlay() {
    this.tutorialGroup = this.add.container(0, 0).setDepth(100);
    const shade = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.charcoal, 0.58);
    const panel = createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 760, 440, {
      fill: COLORS.cream,
      alpha: 0.98,
      stroke: COLORS.gold,
      strokeWidth: 4,
    });
    const title = this.add.text(GAME_WIDTH / 2, 174, "Owner Orientation", {
      fontFamily: "Arial, sans-serif",
      fontSize: "42px",
      fontStyle: "900",
      color: "#20313b",
    }).setOrigin(0.5);
    const body = this.add.text(GAME_WIDTH / 2, 304, [
      "Serve clients before they reach reception.",
      "Catch returning forms, trays, cards, and carts.",
      "Collect tips in the lane when it is worth the risk.",
      "Clear pop-up spa chaos before reputation drops.",
      "Build combos for bigger scores and better tip chances.",
    ], {
      fontFamily: "Arial, sans-serif",
      fontSize: "21px",
      color: "#20313b",
      lineSpacing: 12,
      align: "center",
    }).setOrigin(0.5);
    const button = createTextButton(this, GAME_WIDTH / 2, 506, "LET'S GLOW", () => this.closeTutorial(), {
      width: 230,
      height: 58,
      fill: COLORS.rose,
    });
    this.tutorialGroup.add([shade, panel, title, body, button]);

    this.input.keyboard.once("keydown-SPACE", () => this.closeTutorial());
    this.input.keyboard.once("keydown-ENTER", () => this.closeTutorial());
  }

  closeTutorial() {
    if (!this.tutorialActive) {
      return;
    }
    this.tutorialActive = false;
    this.tutorialGroup.destroy(true);
    this.statusText.setText("Level 1: ease them in, then make it sparkle.");
    this.spawnTimer = 550;
  }

  update(time, delta) {
    if (this.isPaused || this.isRunOver || this.tutorialActive) {
      return;
    }

    this.handleKeyboard(delta);
    this.updatePlayer(delta);
    this.updateSpawning(delta);
    this.updateServices(delta);
    this.updateClients(delta);
    this.updateReturns(delta);
    this.updateTips(delta);
    this.updateHazards(delta);
    this.updateCombo(time);
    this.checkLevelComplete();
    this.updateHud();
  }

  handleKeyboard(delta) {
    if (Phaser.Input.Keyboard.JustDown(this.keys.up) || Phaser.Input.Keyboard.JustDown(this.keys.w)) {
      this.selectLane(this.currentLane - 1);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.down) || Phaser.Input.Keyboard.JustDown(this.keys.s)) {
      this.selectLane(this.currentLane + 1);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.space) || Phaser.Input.Keyboard.JustDown(this.keys.enter)) {
      this.handleAction();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.p) || Phaser.Input.Keyboard.JustDown(this.keys.esc)) {
      this.togglePause();
    }

    const left = this.keys.left.isDown || this.keys.a.isDown;
    const right = this.keys.right.isDown || this.keys.d.isDown;
    if (left !== right) {
      const direction = right ? 1 : -1;
      this.targetX = Phaser.Math.Clamp(
        this.targetX + direction * this.effects.moveSpeed * (delta / 1000),
        PLAYER_MIN_X,
        PLAYER_MAX_X,
      );
    }
  }

  updatePlayer(delta) {
    const laneY = LANES[this.currentLane].y;
    const lerp = Math.min(1, delta / 75);
    this.player.x = Phaser.Math.Linear(this.player.x, this.targetX, lerp);
    this.player.y = Phaser.Math.Linear(this.player.y, laneY, lerp);
    this.playerSprite.setFlipX(this.targetX < this.player.x);
  }

  updateSpawning(delta) {
    if (this.intermission) {
      return;
    }

    this.spawnTimer -= delta;
    if (this.spawnTimer <= 0) {
      this.spawnClient();
      this.spawnTimer = this.getSpawnDelay();
    }

    this.hazardTimer -= delta;
    if (this.hazardTimer <= 0) {
      this.spawnDisruption();
      this.hazardTimer = Phaser.Math.Between(7600, 11800) - Math.min(4200, this.level * 520);
    }
  }

  updateServices(delta) {
    for (let index = this.services.length - 1; index >= 0; index -= 1) {
      const service = this.services[index];
      service.prevX = service.x;
      service.x += service.speed * (delta / 1000);
      service.sprite.x = service.x;

      const target = this.clients
        .filter((client) => client.laneIndex === service.laneIndex && !client.leaving)
        .sort((a, b) => a.x - b.x)
        .find((client) => client.x >= service.prevX - 20 && client.x <= service.x + 48);

      if (target) {
        this.hitClientWithService(target, service);
        this.destroyService(service, index);
        continue;
      }

      if (service.x >= SERVICE_END_X) {
        this.destroyService(service, index);
        this.loseReputation(1, "Wrong service sent");
      }
    }
  }

  updateClients(delta) {
    for (let index = this.clients.length - 1; index >= 0; index -= 1) {
      const client = this.clients[index];
      if (client.leaving) {
        continue;
      }

      let speed = client.speed;
      if (client.type.id === "impatient" && client.x < 620) {
        speed *= 1.28;
      }

      client.x -= speed * (delta / 1000);
      client.container.x = client.x;

      const distanceProgress = Phaser.Math.Clamp((client.x - CLIENT_FAIL_X) / (LANE_END_X - CLIENT_FAIL_X), 0, 1);
      client.patienceBar.width = Math.max(8, 48 * distanceProgress);
      if (client.x < 290) {
        client.warning.setVisible(true);
      }

      if (client.x <= CLIENT_FAIL_X) {
        this.clients.splice(index, 1);
        client.container.destroy();
        this.loseReputation(client.type.reputationLoss, `${client.type.name} reached reception`);
      }
    }
  }

  updateReturns(delta) {
    for (let index = this.returns.length - 1; index >= 0; index -= 1) {
      const item = this.returns[index];
      item.x -= item.speed * (delta / 1000);
      item.sprite.x = item.x;

      if (item.laneIndex === this.currentLane && Math.abs(item.x - this.player.x) < this.effects.tipPickupRadius) {
        this.catchReturn(item, index);
        continue;
      }

      if (item.x <= CLIENT_FAIL_X) {
        const rescued = Math.random() < this.effects.autoCatchChance;
        this.destroyReturn(item, index);
        if (rescued) {
          this.addFloatingText(CLIENT_FAIL_X + 50, LANES[item.laneIndex].y - 30, "Auto-caught", COLORS.teal);
          this.addScore(60);
          audioManager.play("clear");
        } else {
          this.loseReputation(1, "Return item missed");
        }
      }
    }
  }

  updateTips(delta) {
    for (let index = this.tips.length - 1; index >= 0; index -= 1) {
      const tip = this.tips[index];
      tip.age += delta;
      tip.x -= tip.speed * (delta / 1000);
      tip.sprite.x = tip.x;
      tip.sprite.rotation = Math.sin(tip.age / 240) * 0.07;
      tip.sprite.setAlpha(tip.age > 6600 ? 0.55 : 1);

      if (tip.laneIndex === this.currentLane && Math.abs(tip.x - this.player.x) < this.effects.tipPickupRadius) {
        this.collectTip(tip, index);
        continue;
      }
      if (tip.age > 8600 || tip.x < CLIENT_FAIL_X) {
        this.destroyTip(tip, index);
      }
    }
  }

  updateHazards(delta) {
    for (let index = this.hazards.length - 1; index >= 0; index -= 1) {
      const hazard = this.hazards[index];
      hazard.remaining -= delta;
      hazard.sprite.rotation = Math.sin(this.time.now / 180) * 0.04;
      hazard.timerBar.width = Math.max(4, 54 * (hazard.remaining / hazard.duration));

      if (hazard.remaining <= 0) {
        this.destroyHazard(hazard, index);
        this.loseReputation(1, `${hazard.name} ignored`);
      }
    }
  }

  updateCombo(time) {
    if (this.combo > 0 && time > this.comboExpiresAt) {
      this.combo = 0;
    }
  }

  handleAction() {
    if (this.tutorialActive) {
      this.closeTutorial();
      return;
    }
    if (this.isPaused || this.isRunOver || this.intermission) {
      return;
    }

    const returnIndex = this.returns.findIndex(
      (item) => item.laneIndex === this.currentLane && Math.abs(item.x - this.player.x) < this.effects.tipPickupRadius + 18,
    );
    if (returnIndex >= 0) {
      this.catchReturn(this.returns[returnIndex], returnIndex);
      return;
    }

    const hazardIndex = this.hazards.findIndex(
      (hazard) => hazard.laneIndex === this.currentLane && Math.abs(hazard.x - this.player.x) < 88,
    );
    if (hazardIndex >= 0) {
      this.clearHazard(this.hazards[hazardIndex], hazardIndex);
      return;
    }

    this.dispatchService();
  }

  dispatchService() {
    const now = this.time.now;
    if (now - this.lastDispatchAt < this.effects.dispatchCooldown) {
      return;
    }
    if (this.services.length >= this.effects.maxOutgoing) {
      this.addFloatingText(this.player.x, this.player.y - 58, "Rig busy", COLORS.slate);
      audioManager.play("fail");
      return;
    }

    const blocked = this.hazards.find((hazard) => hazard.laneIndex === this.currentLane && hazard.blocking);
    if (blocked) {
      this.loseReputation(1, `${blocked.name} blocked the service`);
      return;
    }

    const lane = LANES[this.currentLane];
    const sprite = this.add.image(this.player.x + 34, lane.y, lane.serviceTexture).setDepth(20);
    const service = {
      sprite,
      laneIndex: this.currentLane,
      x: sprite.x,
      prevX: sprite.x,
      speed: LEVEL_CONFIG.baseServiceSpeed * this.effects.serviceSpeedMod,
    };
    this.services.push(service);
    this.lastDispatchAt = now;
    audioManager.play("service");
  }

  hitClientWithService(client) {
    client.hitsRemaining -= 1;
    this.addSparkles(client.x, LANES[client.laneIndex].y);

    if (client.hitsRemaining > 0) {
      client.speed *= 0.74;
      client.hitDots[client.hitsRemaining]?.setFillStyle(COLORS.gold, 1);
      this.addFloatingText(client.x, LANES[client.laneIndex].y - 48, "Reassured", COLORS.teal);
      this.addScore(55);
      this.increaseCombo();
      return;
    }

    this.completeClient(client);
  }

  completeClient(client) {
    client.leaving = true;
    this.clientsServed += 1;
    this.servedThisLevel += 1;
    this.addScore(client.type.score);
    this.increaseCombo();
    audioManager.play(this.combo > 0 && this.combo % 5 === 0 ? "combo" : "service");
    this.addFloatingText(client.x, LANES[client.laneIndex].y - 48, `+${client.type.score}`, COLORS.success);

    if (Math.random() < this.getTipChance(client)) {
      this.spawnTip(client.laneIndex, client.x, client.type.tipValue);
    }
    if (Math.random() < this.getReturnChance(client)) {
      this.spawnReturn(client.laneIndex, Math.min(LANE_END_X - 70, client.x + 50));
    }
    if (client.type.id === "influencer" && Math.random() < 0.34) {
      this.spawnDisruption("review", client.laneIndex, Math.max(280, client.x - 60));
    }

    this.tweens.add({
      targets: client.container,
      x: LANE_END_X + 90,
      alpha: 0,
      duration: 430,
      ease: "Sine.easeIn",
      onComplete: () => {
        const index = this.clients.indexOf(client);
        if (index >= 0) {
          this.clients.splice(index, 1);
        }
        client.container.destroy();
      },
    });
  }

  spawnClient() {
    const maxClients = Math.min(12, 3 + this.level + Math.floor(this.level / 2));
    if (this.clients.length >= maxClients) {
      return;
    }

    const laneIndex = this.pickLaneForClient();
    const type = this.pickClientType();
    const lane = LANES[laneIndex];
    const x = LANE_END_X + Phaser.Math.Between(42, 130);
    const speed =
      (LEVEL_CONFIG.baseClientSpeed + (this.level - 1) * LEVEL_CONFIG.speedPerLevel) *
      type.speedMod *
      this.effects.clientSpeedMod;

    const container = this.add.container(x, lane.y).setDepth(12);
    const sprite = this.add.image(0, 0, type.texture);
    const barBg = this.add.rectangle(0, -43, 52, 6, COLORS.charcoal, 0.3).setOrigin(0.5);
    const patienceBar = this.add.rectangle(-24, -43, 48, 6, COLORS.success, 1).setOrigin(0, 0.5);
    const warning = this.add.text(0, -66, "!", {
      fontFamily: "Arial, sans-serif",
      fontSize: "26px",
      fontStyle: "900",
      color: "#e24d5c",
    }).setOrigin(0.5).setVisible(false);

    const hitDots = [];
    for (let dot = 0; dot < type.serviceHits; dot += 1) {
      const pip = this.add.circle(-10 + dot * 20, 38, 5, COLORS.white, 1).setStrokeStyle(2, COLORS.gold);
      hitDots.push(pip);
      container.add(pip);
    }
    container.add([sprite, barBg, patienceBar, warning]);

    this.clients.push({
      type,
      laneIndex,
      container,
      sprite,
      patienceBar,
      warning,
      hitDots,
      x,
      speed,
      hitsRemaining: type.serviceHits,
      leaving: false,
    });
  }

  spawnReturn(laneIndex, x) {
    const lane = LANES[laneIndex];
    const sprite = this.add.image(x, lane.y + 2, lane.returnTexture).setDepth(16);
    this.returns.push({
      sprite,
      laneIndex,
      x,
      speed:
        (LEVEL_CONFIG.baseReturnSpeed + (this.level - 1) * LEVEL_CONFIG.returnSpeedPerLevel) *
        this.effects.returnSpeedMod,
    });
  }

  spawnTip(laneIndex, x, baseValue) {
    const lane = LANES[laneIndex];
    const value = Math.floor(baseValue + this.effects.tipValueBonus + Math.max(0, this.comboMultiplier() - 1) * 2);
    const sprite = this.add.image(x, lane.y + 22, "tip").setDepth(15);
    this.tips.push({
      sprite,
      laneIndex,
      x,
      value,
      speed: 22 + this.level * 2,
      age: 0,
    });
  }

  spawnDisruption(forcedId = null, forcedLane = null, forcedX = null) {
    if (this.level === 1 && this.time.now < 18000 && !forcedId) {
      return;
    }
    if (this.hazards.length > 3 + Math.floor(this.level / 3)) {
      return;
    }

    const pool = DISRUPTIONS.filter((item) => this.level > 1 || ["touchup", "spill", "review"].includes(item.id));
    const def = forcedId ? DISRUPTIONS.find((item) => item.id === forcedId) : Phaser.Utils.Array.GetRandom(pool);
    const laneIndex =
      forcedLane ??
      (def.laneId ? LANES.findIndex((lane) => lane.id === def.laneId) : Phaser.Math.Between(0, LANES.length - 1));
    const lane = LANES[laneIndex];
    const x = forcedX ?? Phaser.Math.Between(250, 560);
    const duration = Math.max(3200, def.duration - this.level * 260);

    const sprite = this.add.image(x, lane.y - 1, def.texture).setDepth(17);
    const label = this.add.text(x, lane.y - 49, def.name, {
      fontFamily: "Arial, sans-serif",
      fontSize: "13px",
      fontStyle: "900",
      color: "#20313b",
      backgroundColor: "#fff8f1",
      padding: { x: 5, y: 2 },
    }).setOrigin(0.5);
    const timerBg = this.add.rectangle(x, lane.y + 38, 58, 5, COLORS.charcoal, 0.24).setOrigin(0.5);
    const timerBar = this.add.rectangle(x - 27, lane.y + 38, 54, 5, COLORS.fail, 1).setOrigin(0, 0.5);

    this.hazards.push({
      ...def,
      laneIndex,
      x,
      sprite,
      label,
      timerBg,
      timerBar,
      duration,
      remaining: duration,
    });

    if (def.id === "double") {
      this.spawnClient();
    }
  }

  clearHazard(hazard, index) {
    this.addFloatingText(hazard.x, LANES[hazard.laneIndex].y - 58, "Handled", COLORS.teal);
    this.addScore(hazard.score);
    this.increaseCombo();
    audioManager.play("clear");
    this.destroyHazard(hazard, index);
  }

  catchReturn(item, index) {
    this.addFloatingText(this.player.x, LANES[item.laneIndex].y - 50, "+return", COLORS.teal);
    this.addScore(80);
    this.increaseCombo();
    audioManager.play("clear");
    this.destroyReturn(item, index);
  }

  collectTip(tip, index) {
    this.tipsCollected += tip.value;
    this.addScore(30 + tip.value);
    this.increaseCombo();
    this.addFloatingText(tip.x, LANES[tip.laneIndex].y - 44, `+$${tip.value}`, COLORS.gold);
    audioManager.play("tip");
    this.destroyTip(tip, index);
  }

  selectLane(index) {
    this.currentLane = Phaser.Math.Clamp(index, 0, LANES.length - 1);
  }

  togglePause() {
    if (this.tutorialActive || this.isRunOver) {
      return;
    }

    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.pauseGroup = this.add.container(0, 0).setDepth(120);
      const shade = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.charcoal, 0.52);
      const panel = createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 470, 320, {
        fill: COLORS.cream,
        alpha: 0.98,
        stroke: COLORS.gold,
        strokeWidth: 4,
      });
      const title = this.add.text(GAME_WIDTH / 2, 270, "PAUSED", {
        fontFamily: "Arial, sans-serif",
        fontSize: "48px",
        fontStyle: "900",
        color: "#20313b",
      }).setOrigin(0.5);
      const resume = createTextButton(this, GAME_WIDTH / 2, 356, "RESUME", () => this.togglePause(), {
        width: 220,
        height: 56,
        fill: COLORS.rose,
      });
      const quit = createTextButton(this, GAME_WIDTH / 2, 428, "END RUN", () => {
        this.isPaused = false;
        this.endRun();
      }, {
        width: 220,
        height: 56,
        fill: COLORS.charcoal,
      });
      this.pauseGroup.add([shade, panel, title, resume, quit]);
    } else if (this.pauseGroup) {
      this.pauseGroup.destroy(true);
    }
  }

  checkLevelComplete() {
    if (
      this.intermission ||
      this.servedThisLevel < this.levelTarget ||
      this.clients.length > 0 ||
      this.services.length > 0 ||
      this.returns.length > 0
    ) {
      return;
    }

    this.intermission = true;
    this.addScore(400 + this.level * 100);
    const overlay = this.add.container(0, 0).setDepth(90);
    const banner = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 640, 210, COLORS.white, 0.96)
      .setStrokeStyle(4, COLORS.gold);
    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 44, `LEVEL ${this.level} COMPLETE`, {
      fontFamily: "Arial, sans-serif",
      fontSize: "42px",
      fontStyle: "900",
      color: "#20313b",
    }).setOrigin(0.5);
    const subtitle = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 18, "The next wave is less relaxed.", {
      fontFamily: "Arial, sans-serif",
      fontSize: "23px",
      fontStyle: "700",
      color: "#d95f7a",
    }).setOrigin(0.5);
    overlay.add([banner, title, subtitle]);
    audioManager.play("combo");

    this.time.delayedCall(1950, () => {
      overlay.destroy(true);
      this.level += 1;
      this.servedThisLevel = 0;
      this.levelTarget = this.getLevelTarget();
      this.spawnTimer = 700;
      this.hazardTimer = Math.max(4600, 11600 - this.level * 760);
      this.intermission = false;
      this.statusText.setText(`Level ${this.level}: ${this.getLevelQuip()}`);
    });
  }

  getLevelTarget() {
    return LEVEL_CONFIG.baseTarget + (this.level - 1) * LEVEL_CONFIG.targetPerLevel;
  }

  getSpawnDelay() {
    const chaos = LEVEL_CONFIG.baseSpawnDelay - (this.level - 1) * 138;
    return Math.max(LEVEL_CONFIG.minSpawnDelay, chaos + Phaser.Math.Between(-220, 180));
  }

  pickLaneForClient() {
    const counts = LANES.map((_, laneIndex) => this.clients.filter((client) => client.laneIndex === laneIndex).length);
    const min = Math.min(...counts);
    const candidates = counts
      .map((count, index) => ({ count, index }))
      .filter((item) => item.count === min || Math.random() < 0.22);
    return Phaser.Utils.Array.GetRandom(candidates).index;
  }

  pickClientType() {
    const pool = [];
    const add = (id, count) => {
      const type = CLIENT_TYPES.find((client) => client.id === id);
      for (let index = 0; index < count; index += 1) {
        pool.push(type);
      }
    };
    add("standard", 8);
    add("nervous", this.level >= 1 ? 3 : 0);
    add("impatient", this.level >= 2 ? 4 + this.level : 0);
    add("vip", this.level >= 2 ? 2 + Math.floor(this.level / 2) : 0);
    add("influencer", this.level >= 3 ? 3 + Math.floor(this.level / 2) : 0);
    return Phaser.Utils.Array.GetRandom(pool);
  }

  getTipChance(client) {
    return Phaser.Math.Clamp(client.type.tipChance + this.effects.tipChanceBonus + this.comboMultiplier() * 0.015, 0.05, 0.92);
  }

  getReturnChance(client) {
    return Phaser.Math.Clamp(client.type.returnChance + this.level * 0.025, 0.2, 0.82);
  }

  comboMultiplier() {
    return Math.min(COMBO.maxMultiplier, 1 + Math.floor(this.combo / COMBO.scoreStep));
  }

  increaseCombo() {
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.comboExpiresAt = this.time.now + COMBO.windowMs;
  }

  breakCombo() {
    this.combo = 0;
    this.comboExpiresAt = 0;
  }

  addScore(base) {
    this.score += Math.floor(base * this.comboMultiplier() * this.effects.scoreMod);
  }

  loseReputation(amount, reason) {
    if (this.isRunOver) {
      return;
    }
    this.reputation = Math.max(0, this.reputation - amount);
    this.breakCombo();
    this.cameras.main.shake(140, 0.006);
    this.addFloatingText(260, 82, `-${amount} rep: ${reason}`, COLORS.fail);
    audioManager.play("fail");
    if (this.reputation <= 0) {
      this.endRun();
    }
  }

  endRun() {
    if (this.isRunOver) {
      return;
    }
    this.isRunOver = true;
    const stats = {
      score: this.score,
      levelReached: this.level,
      clientsServed: this.clientsServed,
      tipsCollected: this.tipsCollected,
      bestCombo: this.bestCombo,
    };
    this.time.delayedCall(450, () => {
      this.scene.start("GameOverScene", { stats });
    });
  }

  updateHud() {
    this.scoreText.setText(`Score ${this.score}`);
    this.repText.setText(`Rep ${this.reputation}/5`);
    this.levelText.setText(`Level ${this.level}`);
    this.comboText.setText(`Combo x${this.comboMultiplier()} (${this.combo})`);
    this.tipText.setText(`Run tips ${formatTips(this.tipsCollected)}`);
    this.bankText.setText(`Bank ${formatTips(this.save.bankTips)}`);
    if (!this.intermission && !this.tutorialActive) {
      this.statusText.setText(`Serve ${this.servedThisLevel}/${this.levelTarget} clients - ${LANES[this.currentLane].name}`);
    }
  }

  addFloatingText(x, y, text, color) {
    const label = this.add.text(x, y, text, {
      fontFamily: "Arial, sans-serif",
      fontSize: "18px",
      fontStyle: "900",
      color: Phaser.Display.Color.IntegerToColor(color).rgba,
      stroke: "#fff8f1",
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(80);
    this.tweens.add({
      targets: label,
      y: y - 36,
      alpha: 0,
      duration: 820,
      ease: "Sine.easeOut",
      onComplete: () => label.destroy(),
    });
  }

  addSparkles(x, y) {
    for (let index = 0; index < 6; index += 1) {
      const sparkle = this.add.image(
        x + Phaser.Math.Between(-18, 18),
        y + Phaser.Math.Between(-20, 20),
        "sparkle",
      ).setTint(Phaser.Utils.Array.GetRandom([COLORS.gold, COLORS.rose, COLORS.teal, COLORS.white])).setDepth(40);
      this.tweens.add({
        targets: sparkle,
        x: sparkle.x + Phaser.Math.Between(-34, 34),
        y: sparkle.y + Phaser.Math.Between(-34, 18),
        alpha: 0,
        scale: 1.6,
        duration: 520,
        onComplete: () => sparkle.destroy(),
      });
    }
  }

  getNearestLaneIndex(y) {
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    LANES.forEach((lane, index) => {
      const distance = Math.abs(lane.y - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });
    return bestIndex;
  }

  getLevelQuip() {
    return Phaser.Utils.Array.GetRandom([
      "the phones are enthusiastic.",
      "every room wants a signature scent.",
      "VIPs have discovered the cucumber water.",
      "the glow goals are ambitious.",
      "the schedule is pretending to be fine.",
    ]);
  }

  destroyService(service, index) {
    service.sprite.destroy();
    this.services.splice(index, 1);
  }

  destroyReturn(item, index) {
    item.sprite.destroy();
    this.returns.splice(index, 1);
  }

  destroyTip(tip, index) {
    tip.sprite.destroy();
    this.tips.splice(index, 1);
  }

  destroyHazard(hazard, index) {
    hazard.sprite.destroy();
    hazard.label.destroy();
    hazard.timerBg.destroy();
    hazard.timerBar.destroy();
    this.hazards.splice(index, 1);
  }
}
