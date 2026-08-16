import Phaser from 'phaser';
import { COLOR, FONT, hex, getPaletteColor } from '../core/theme';
import { getGame } from '../core/GameManager';
import { makeButton } from '../ui/uiKit';
import { VIEW } from '../core/constants';
import { bus } from '../core/bus';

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

  constructor() {
    super('Settings');
  }

  init(data: any): void {
    this.returnTo = data?.returnTo || 'Menu';
    this.settings = getGame().save.get().settings;
    this.selectedIndex = 0;
    this.rows = [];
  }

  create(): void {
    const { width, height } = VIEW;

    // FULLY OPAQUE backdrop so the paused caller scene (Menu/Game) is hidden,
    // not bleeding through. Sits behind all settings UI.
    this.add
      .rectangle(width / 2, height / 2, width, height, COLOR.bg, 1)
      .setScrollFactor(0)
      .setDepth(-100);

    // Title
    this.add.text(width / 2, 45, 'SETTINGS', {
      fontFamily: FONT.display,
      fontSize: '34px',
      color: hex(getPaletteColor(COLOR.text)),
    })
      .setOrigin(0.5)
      .setLetterSpacing(8);

    const labels = [
      'MASTER VOLUME',
      'MUSIC VOLUME',
      'SFX VOLUME',
      'SCREEN SHAKE',
      'REDUCED MOTION',
      'HAPTICS',
      'COLORBLIND MODE',
      'TEXT SCALE',
    ];

    const startY = 105;
    const gap = 38;

    labels.forEach((labelStr, i) => {
      const y = startY + i * gap;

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

      this.rows.push({ label, prevBtn, valText, nextBtn });
    });

    // BACK button at the bottom
    this.backBtnObj = makeButton(this, width / 2, 465, 'BACK', () => this.goBack());
    this.backBtnObj.container.on('pointerover', () => {
      this.selectedIndex = 8;
      this.highlightIndex(8);
    });

    this.refreshRowTexts();
    this.highlightIndex(0);

    // Keyboard controls
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        this.selectedIndex = (this.selectedIndex - 1 + 9) % 9;
        this.highlightIndex(this.selectedIndex);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        this.selectedIndex = (this.selectedIndex + 1) % 9;
        this.highlightIndex(this.selectedIndex);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (this.selectedIndex < 8) {
          this.adjustSetting(this.selectedIndex, -1);
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (this.selectedIndex < 8) {
          this.adjustSetting(this.selectedIndex, 1);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (this.selectedIndex === 8) {
          this.goBack();
        } else {
          // For booleans or cycle options, space/enter toggles or cycles
          this.adjustSetting(this.selectedIndex, 1);
        }
      } else if (e.key === 'Escape') {
        this.goBack();
      }
    });
  }

  private highlightIndex(idx: number): void {
    // Normal rows
    this.rows.forEach((row, i) => {
      const active = i === idx;
      row.label.setColor(hex(active ? COLOR.interactive : COLOR.text2));
      row.prevBtn.setColor(hex(active ? COLOR.interactive : COLOR.textMuted));
      row.nextBtn.setColor(hex(active ? COLOR.interactive : COLOR.textMuted));
      row.valText.setColor(hex(active ? COLOR.interactive : COLOR.text));
      row.label.setScale(active ? 1.05 : 1);
    });

    // BACK button
    if (this.backBtnObj) {
      this.backBtnObj.setEnabled(true); // reset
      if (idx === 8) {
        // highlight state
        this.backBtnObj.container.emit('pointerover');
      } else {
        // idle state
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
      settings.screenShake = !settings.screenShake;
    } else if (index === 4) {
      settings.reducedMotion = !settings.reducedMotion;
    } else if (index === 5) {
      settings.haptics = !settings.haptics;
    } else if (index === 6) {
      const modes = ['none', 'protanopia', 'deuteranopia', 'tritanopia'] as const;
      let mIdx = modes.indexOf(settings.colorblind);
      mIdx = (mIdx + dir + modes.length) % modes.length;
      settings.colorblind = modes[mIdx];
    } else if (index === 7) {
      settings.textScale = Phaser.Math.Clamp(settings.textScale + dir * 0.1, 0.8, 1.6);
    }

    this.settings = settings;
    getGame().save.update({ settings });
    bus.emit('settings:change', settings);
    this.refreshRowTexts();
    this.highlightIndex(index);

    // Dynamic haptic click if enabled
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
      else if (i === 3) valStr = this.settings.screenShake ? 'ON' : 'OFF';
      else if (i === 4) valStr = this.settings.reducedMotion ? 'ON' : 'OFF';
      else if (i === 5) valStr = this.settings.haptics ? 'ON' : 'OFF';
      else if (i === 6) valStr = this.settings.colorblind.toUpperCase();
      else if (i === 7) valStr = this.settings.textScale.toFixed(1) + 'x';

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
