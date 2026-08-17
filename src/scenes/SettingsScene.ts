import Phaser from 'phaser';
import { COLOR, FONT, hex, getPaletteColor } from '../core/theme';
import { getGame } from '../core/GameManager';
import { makeButton, veil } from '../ui/uiKit';
import { VIEW } from '../core/constants';
import { bus } from '../core/bus';
import '../core/types-extension';

export class SettingsScene extends Phaser.Scene {
  private returnTo = 'Menu';
  private settings = getGame().save.get().settings;
  
  private selectedIndex = 0;
  private rows: Array<{
    label: Phaser.GameObjects.Text;
    prevBtn: Phaser.GameObjects.Text;
    valText: Phaser.GameObjects.Text;
    nextBtn: Phaser.GameObjects.Text;
  }> = [];

  private backBtnObj: any = null;
  private listContainer: Phaser.GameObjects.Container | null = null;
  private highlightBar: Phaser.GameObjects.Graphics | null = null;

  // Scrolling state
  private scrollOffset = 0;
  private maxScroll = 0;
  private startY = 125;
  private gap = 52;
  private minY = 100;
  private maxY = 445;

  constructor() {
    super('Settings');
  }

  init(data: any): void {
    this.returnTo = data?.returnTo || 'Menu';
    this.settings = getGame().save.get().settings;
    this.selectedIndex = 0;
    this.rows = [];
    this.scrollOffset = 0;
  }

  create(): void {
    const { width } = VIEW;

    // FULLY OPAQUE backdrop so the paused caller scene (Menu/Game) is hidden,
    // not bleeding through. veil() sits at depth 1000; push it far BEHIND the
    // settings UI (default depth 0) or it paints an opaque black wall over
    // everything — the "black screen" bug.
    veil(this, 1.0).setDepth(-100);

    // Title Header
    const title = this.add.text(width / 2, 45, 'SETTINGS', {
      fontFamily: FONT.display,
      fontSize: '34px',
      color: hex(getPaletteColor(COLOR.text)),
    })
      .setOrigin(0.5)
      .setLetterSpacing(8);

    // Scale title to fit if screen width is very small
    const maxTextWidth = width - 40;
    if (title.width > maxTextWidth) {
      title.setScale(maxTextWidth / title.width);
    }

    // Divider line below header
    const headerLine = this.add.graphics();
    headerLine.lineStyle(1.5, getPaletteColor(COLOR.surface), 0.8);
    headerLine.lineBetween(width / 2 - 320, 80, width / 2 + 320, 80);

    // Create the scrollable list container
    this.listContainer = this.add.container(0, 0);

    // Selected row highlight background bar
    this.highlightBar = this.add.graphics();
    this.listContainer.add(this.highlightBar);

    const labels = [
      'MASTER VOLUME',
      'MUSIC VOLUME',
      'SFX VOLUME',
      'DIALOGUE VOLUME',
      'SCREEN SHAKE',
      'REDUCED MOTION',
      'HAPTICS',
      'COLORBLIND MODE',
      'TEXT SCALE',
    ];

    labels.forEach((labelStr, i) => {
      const y = this.startY + i * this.gap;

      // Label (right-aligned to column separator)
      const label = this.add.text(width / 2 - 40, y, labelStr, {
        fontFamily: FONT.display,
        fontSize: '16px',
        color: hex(COLOR.text2),
      })
        .setOrigin(1, 0.5)
        .setLetterSpacing(2);

      // Decrement button
      const prevBtn = this.add.text(width / 2 + 25, y, '[ - ]', {
        fontFamily: FONT.mono,
        fontSize: '16px',
        color: hex(COLOR.textMuted),
      })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      // Value text
      const valText = this.add.text(width / 2 + 105, y, '', {
        fontFamily: FONT.mono,
        fontSize: '16px',
        color: hex(COLOR.text),
      })
        .setOrigin(0.5);

      // Increment button
      const nextBtn = this.add.text(width / 2 + 185, y, '[ + ]', {
        fontFamily: FONT.mono,
        fontSize: '16px',
        color: hex(COLOR.textMuted),
      })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      // Expand mobile touch hit targets programmatically
      prevBtn.setInteractive(new Phaser.Geom.Rectangle(-16, -14, prevBtn.width + 32, prevBtn.height + 28), Phaser.Geom.Rectangle.Contains);
      nextBtn.setInteractive(new Phaser.Geom.Rectangle(-16, -14, nextBtn.width + 32, nextBtn.height + 28), Phaser.Geom.Rectangle.Contains);

      // Set up click handlers
      prevBtn.on('pointerdown', () => this.adjustSetting(i, -1));
      nextBtn.on('pointerdown', () => this.adjustSetting(i, 1));

      // Pointer hover highlights row index
      [label, prevBtn, nextBtn].forEach((obj) => {
        obj.on('pointerover', () => {
          this.selectedIndex = i;
          this.highlightIndex(i);
        });
      });

      this.listContainer!.add([label, prevBtn, valText, nextBtn]);
      this.rows.push({ label, prevBtn, valText, nextBtn });
    });

    // Viewport Clipping Mask for Settings Rows
    const maskShape = this.make.graphics({});
    maskShape.fillStyle(0xffffff);
    maskShape.fillRect(width / 2 - 340, this.minY, 680, this.maxY - this.minY);
    const mask = maskShape.createGeometryMask();
    this.listContainer.setMask(mask);

    // Calculate maximum scroll range
    const totalListHeight = (labels.length - 1) * this.gap + this.startY - this.minY + 30;
    const viewportHeight = this.maxY - this.minY;
    this.maxScroll = Math.max(0, totalListHeight - viewportHeight + 15);

    // BACK button at the bottom (outside the scrollable container)
    this.backBtnObj = makeButton(this, width / 2, 485, 'BACK', () => this.goBack());
    this.backBtnObj.container.on('pointerover', () => {
      this.selectedIndex = 9;
      this.highlightIndex(9);
    });

    this.refreshRowTexts();
    this.highlightIndex(0);

    // Mouse scroll & drag inputs
    this.input.on('wheel', (_pointer: any, _gameObjects: any, _dx: number, dy: number) => {
      this.scrollOffset = Phaser.Math.Clamp(this.scrollOffset + dy * 0.4, 0, this.maxScroll);
      this.updateScroll();
    });

    let isDragging = false;
    this.input.on('pointerdown', () => {
      isDragging = true;
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (isDragging && pointer.isDown) {
        const dy = pointer.y - pointer.prevPosition.y;
        this.scrollOffset = Phaser.Math.Clamp(this.scrollOffset - dy, 0, this.maxScroll);
        this.updateScroll();
      }
    });
    this.input.on('pointerup', () => {
      isDragging = false;
    });

    // Keyboard controls
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        this.selectedIndex = (this.selectedIndex - 1 + 10) % 10;
        this.highlightIndex(this.selectedIndex);
        this.scrollToRow(this.selectedIndex);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        this.selectedIndex = (this.selectedIndex + 1) % 10;
        this.highlightIndex(this.selectedIndex);
        this.scrollToRow(this.selectedIndex);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (this.selectedIndex < 9) {
          this.adjustSetting(this.selectedIndex, -1);
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (this.selectedIndex < 9) {
          this.adjustSetting(this.selectedIndex, 1);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (this.selectedIndex === 9) {
          this.goBack();
        } else {
          this.adjustSetting(this.selectedIndex, 1);
        }
      } else if (e.key === 'Escape') {
        this.goBack();
      }
    });
  }

  private updateScroll() {
    if (this.listContainer) {
      this.listContainer.y = -this.scrollOffset;
    }
  }

  private scrollToRow(idx: number) {
    if (idx >= 9) return; // BACK button is static

    const rowY = this.startY + idx * this.gap;
    const relY = rowY - this.scrollOffset;

    let targetScroll = this.scrollOffset;
    if (relY < this.minY + 25) {
      targetScroll = rowY - this.minY - 25;
    } else if (relY > this.maxY - 25) {
      targetScroll = rowY - this.maxY + 25;
    }

    targetScroll = Phaser.Math.Clamp(targetScroll, 0, this.maxScroll);

    if (targetScroll !== this.scrollOffset) {
      this.tweens.add({
        targets: this,
        scrollOffset: targetScroll,
        duration: 150,
        ease: 'Sine.easeOut',
        onUpdate: () => this.updateScroll()
      });
    }
  }

  private highlightIndex(idx: number): void {
    const { width } = VIEW;

    // Normal rows
    this.rows.forEach((row, i) => {
      const active = i === idx;
      row.label.setColor(hex(active ? COLOR.interactive : COLOR.text2));
      row.prevBtn.setColor(hex(active ? COLOR.interactive : COLOR.textMuted));
      row.nextBtn.setColor(hex(active ? COLOR.interactive : COLOR.textMuted));
      row.valText.setColor(hex(active ? COLOR.interactive : COLOR.text));
      row.label.setScale(active ? 1.05 : 1);
    });

    // Draw active row highlight background bar
    if (this.highlightBar) {
      this.highlightBar.clear();
      if (idx < 9) {
        const rowY = this.startY + idx * this.gap;
        
        // Dynamic colorblind tinting on selection bar outline
        const highlightColor = getPaletteColor(COLOR.surface);
        const outlineColor = getPaletteColor(COLOR.interactive);

        this.highlightBar.fillStyle(highlightColor, 0.35);
        this.highlightBar.lineStyle(1.5, outlineColor, 0.8);
        this.highlightBar.fillRoundedRect(width / 2 - 330, rowY - 22, 660, 44, 4);
        this.highlightBar.strokeRoundedRect(width / 2 - 330, rowY - 22, 660, 44, 4);
      }
    }

    // BACK button
    if (this.backBtnObj) {
      this.backBtnObj.setEnabled(true);
      if (idx === 9) {
        this.backBtnObj.container.emit('pointerover');
      } else {
        this.backBtnObj.container.emit('pointerout');
      }
    }
  }

  private adjustSetting(index: number, dir: -1 | 1): void {
    const settings = { ...this.settings };
    
    if (index === 0) {
      settings.masterVolume = Phaser.Math.Clamp(settings.masterVolume + dir * 0.1, 0, 1);
    } else if (index === 1) {
      settings.musicVolume = Phaser.Math.Clamp(settings.musicVolume + dir * 0.1, 0, 1);
    } else if (index === 2) {
      settings.sfxVolume = Phaser.Math.Clamp(settings.sfxVolume + dir * 0.1, 0, 1);
    } else if (index === 3) {
      settings.dialogueVolume = Phaser.Math.Clamp((settings.dialogueVolume ?? 1) + dir * 0.1, 0, 1);
    } else if (index === 4) {
      settings.screenShake = !settings.screenShake;
    } else if (index === 5) {
      settings.reducedMotion = !settings.reducedMotion;
    } else if (index === 6) {
      settings.haptics = !settings.haptics;
    } else if (index === 7) {
      const modes = ['none', 'protanopia', 'deuteranopia', 'tritanopia'] as const;
      let mIdx = modes.indexOf(settings.colorblind);
      mIdx = (mIdx + dir + modes.length) % modes.length;
      settings.colorblind = modes[mIdx];
    } else if (index === 8) {
      settings.textScale = Phaser.Math.Clamp(settings.textScale + dir * 0.1, 0.8, 1.6);
    }

    this.settings = settings;
    getGame().save.update({ settings });
    bus.emit('settings:change', settings);
    this.refreshRowTexts();
    this.highlightIndex(index);

    // Dynamic haptic click
    if (settings.haptics && window.navigator.vibrate) {
      window.navigator.vibrate(12);
    }
  }

  private refreshRowTexts(): void {
    this.rows.forEach((row, i) => {
      let valStr = '';
      if (i === 0) valStr = Math.round(this.settings.masterVolume * 100) + '%';
      else if (i === 1) valStr = Math.round(this.settings.musicVolume * 100) + '%';
      else if (i === 2) valStr = Math.round(this.settings.sfxVolume * 100) + '%';
      else if (i === 3) valStr = Math.round((this.settings.dialogueVolume ?? 1) * 100) + '%';
      else if (i === 4) valStr = this.settings.screenShake ? 'ON' : 'OFF';
      else if (i === 5) valStr = this.settings.reducedMotion ? 'ON' : 'OFF';
      else if (i === 6) valStr = this.settings.haptics ? 'ON' : 'OFF';
      else if (i === 7) valStr = this.settings.colorblind.toUpperCase();
      else if (i === 8) valStr = this.settings.textScale.toFixed(1) + 'x';

      row.valText.setText(valStr);
    });
  }

  private goBack(): void {
    this.scene.stop();
    const caller = this.scene.get(this.returnTo);
    if (caller) {
      caller.scene.resume();
    }
  }
}
