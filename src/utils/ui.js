import { COLORS } from "../config/constants.js";
import { audioManager } from "./AudioManager.js";

export function createTextButton(scene, x, y, label, onClick, options = {}) {
  const width = options.width ?? 220;
  const height = options.height ?? 54;
  const fill = options.fill ?? COLORS.charcoal;
  const stroke = options.stroke ?? COLORS.gold;
  const textColor = options.textColor ?? "#fff8f1";
  const fontSize = options.fontSize ?? 22;
  const radius = options.radius ?? 8;
  const disabled = options.disabled ?? false;

  const container = scene.add.container(x, y);
  const bg = scene.add
    .rectangle(0, 0, width, height, fill, disabled ? 0.42 : 1)
    .setStrokeStyle(2, stroke, disabled ? 0.35 : 1);
  bg.setInteractive({ useHandCursor: !disabled });
  const text = scene.add
    .text(0, 0, label, {
      fontFamily: "Arial, sans-serif",
      fontSize: `${fontSize}px`,
      fontStyle: "700",
      color: disabled ? "#d6cec6" : textColor,
      align: "center",
    })
    .setOrigin(0.5);

  container.add([bg, text]);
  container.setSize(width, height);

  bg.on("pointerover", () => {
    if (!disabled) {
      bg.setFillStyle(options.hoverFill ?? COLORS.rose);
    }
  });
  bg.on("pointerout", () => {
    bg.setFillStyle(fill, disabled ? 0.42 : 1);
  });
  bg.on("pointerdown", () => {
    if (disabled) {
      return;
    }
    audioManager.unlock();
    audioManager.play("click");
    bg.setScale(0.98);
  });
  bg.on("pointerup", () => {
    if (disabled) {
      return;
    }
    bg.setScale(1);
    onClick?.();
  });

  container.bg = bg;
  container.label = text;
  return container;
}

export function createPanel(scene, x, y, width, height, options = {}) {
  const fill = options.fill ?? 0xffffff;
  const alpha = options.alpha ?? 0.92;
  const stroke = options.stroke ?? COLORS.gold;
  return scene.add
    .rectangle(x, y, width, height, fill, alpha)
    .setStrokeStyle(options.strokeWidth ?? 2, stroke, options.strokeAlpha ?? 0.85);
}

export function formatTips(value) {
  return `$${Math.max(0, Math.floor(value))}`;
}

export function addWrappedText(scene, x, y, text, width, options = {}) {
  return scene.add.text(x, y, text, {
    fontFamily: "Arial, sans-serif",
    fontSize: `${options.fontSize ?? 18}px`,
    color: options.color ?? "#20313b",
    lineSpacing: options.lineSpacing ?? 6,
    wordWrap: { width },
    align: options.align ?? "left",
    fontStyle: options.fontStyle ?? "",
  });
}
