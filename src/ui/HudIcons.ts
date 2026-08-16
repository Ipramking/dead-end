import Phaser from 'phaser';
import { COLOR, hex } from '../core/theme';

export class HudIcons {
  static initialized = false;

  static init(scene: Phaser.Scene) {
    if (this.initialized) return;
    this.initialized = true;

    // Heart (Full)
    this.createCanvasTexture(scene, 'hud-heart', 24, 24, (ctx) => {
      ctx.fillStyle = hex(COLOR.danger);
      ctx.beginPath();
      ctx.moveTo(12, 6);
      ctx.bezierCurveTo(12, 3, 5, 3, 5, 9);
      ctx.bezierCurveTo(5, 15, 12, 21, 12, 21);
      ctx.bezierCurveTo(12, 21, 19, 15, 19, 9);
      ctx.bezierCurveTo(19, 3, 12, 3, 12, 6);
      ctx.fill();
    });

    // Heart (Empty)
    this.createCanvasTexture(scene, 'hud-heart-empty', 24, 24, (ctx) => {
      ctx.strokeStyle = hex(COLOR.danger);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(12, 6);
      ctx.bezierCurveTo(12, 3, 5, 3, 5, 9);
      ctx.bezierCurveTo(5, 15, 12, 21, 12, 21);
      ctx.bezierCurveTo(12, 21, 19, 15, 19, 9);
      ctx.bezierCurveTo(19, 3, 12, 3, 12, 6);
      ctx.stroke();
    });

    // Heart (Left Half for shattering FX)
    this.createCanvasTexture(scene, 'hud-heart-left', 24, 24, (ctx) => {
      ctx.fillStyle = hex(COLOR.danger);
      ctx.beginPath();
      ctx.moveTo(12, 6);
      ctx.bezierCurveTo(12, 3, 5, 3, 5, 9);
      ctx.bezierCurveTo(5, 15, 12, 21, 12, 21);
      ctx.lineTo(12, 6);
      ctx.fill();
    });

    // Heart (Right Half for shattering FX)
    this.createCanvasTexture(scene, 'hud-heart-right', 24, 24, (ctx) => {
      ctx.fillStyle = hex(COLOR.danger);
      ctx.beginPath();
      ctx.moveTo(12, 6);
      ctx.lineTo(12, 21);
      ctx.bezierCurveTo(12, 21, 19, 15, 19, 9);
      ctx.bezierCurveTo(19, 3, 12, 3, 12, 6);
      ctx.fill();
    });

    // Skull
    this.createCanvasTexture(scene, 'hud-skull', 24, 24, (ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(12, 10, 8, 0, Math.PI, true); // top dome
      ctx.lineTo(8, 20);
      ctx.lineTo(16, 20);
      ctx.closePath();
      ctx.fill();
      // Teeth
      ctx.fillStyle = '#000000';
      ctx.fillRect(10, 16, 1, 4);
      ctx.fillRect(12, 16, 1, 4);
      ctx.fillRect(14, 16, 1, 4);
      // Eyes
      ctx.beginPath();
      ctx.arc(9, 11, 2, 0, Math.PI * 2);
      ctx.arc(15, 11, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Clock
    this.createCanvasTexture(scene, 'hud-clock', 24, 24, (ctx) => {
      ctx.strokeStyle = hex(COLOR.accent);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(12, 12, 8, 0, Math.PI * 2);
      ctx.stroke();
      // Hands
      ctx.beginPath();
      ctx.moveTo(12, 12);
      ctx.lineTo(12, 7);
      ctx.moveTo(12, 12);
      ctx.lineTo(16, 12);
      ctx.stroke();
    });

    // Flag
    this.createCanvasTexture(scene, 'hud-flag', 24, 24, (ctx) => {
      ctx.strokeStyle = hex(COLOR.success);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, 22);
      ctx.lineTo(6, 4);
      ctx.stroke();

      ctx.fillStyle = hex(COLOR.success);
      ctx.beginPath();
      ctx.moveTo(7, 4);
      ctx.lineTo(18, 9);
      ctx.lineTo(7, 14);
      ctx.closePath();
      ctx.fill();
    });

    // Portal
    this.createCanvasTexture(scene, 'hud-portal', 24, 24, (ctx) => {
      ctx.strokeStyle = hex(COLOR.interactive);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 40; i++) {
        const angle = 0.2 * i;
        const x = 12 + angle * Math.cos(angle);
        const y = 12 + angle * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  }

  private static createCanvasTexture(
    scene: Phaser.Scene,
    key: string,
    width: number,
    height: number,
    drawFn: (ctx: CanvasRenderingContext2D) => void
  ) {
    if (scene.textures.exists(key)) return;
    const canvas = scene.textures.createCanvas(key, width, height);
    if (canvas) {
      const ctx = canvas.context;
      drawFn(ctx);
      canvas.refresh();
    }
  }
}
