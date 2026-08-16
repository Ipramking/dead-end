import { bus } from '../core/bus';
import { getGame } from '../core/GameManager';

class ColorblindSystem {
  constructor() {
    bus.on('settings:change', () => {
      this.applyFilter();
    });

    bus.on('level:start', () => {
      this.applyFilter();
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('DOMContentLoaded', () => this.applyFilter());
      // Run immediately if DOM is already parsed
      if (document.readyState === 'complete' || document.readyState === 'interactive') {
        this.applyFilter();
      }
    }
  }

  private applyFilter() {
    if (typeof document === 'undefined') return;

    const game = getGame();
    if (!game || !game.save) return;

    const settings = game.save.get().settings;
    const mode = settings.colorblind || 'none';

    this.ensureFiltersInjected();

    const canvas = document.querySelector('canvas');
    if (!canvas) {
      // Retry shortly if the Phaser game is still mounting
      setTimeout(() => this.applyFilter(), 80);
      return;
    }

    if (mode === 'none') {
      canvas.style.filter = 'none';
    } else {
      canvas.style.filter = `url(#${mode}-filter)`;
    }
  }

  private ensureFiltersInjected() {
    if (document.getElementById('colorblind-svg-filters')) return;

    const svgContainer = document.createElement('div');
    svgContainer.id = 'colorblind-svg-filters';
    svgContainer.style.position = 'absolute';
    svgContainer.style.width = '0';
    svgContainer.style.height = '0';
    svgContainer.style.overflow = 'hidden';
    svgContainer.style.pointerEvents = 'none';

    // SVG matrices for Protanopia, Deuteranopia, and Tritanopia color blindness simulation/correction.
    svgContainer.innerHTML = `
      <svg version="1.1" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="protanopia-filter">
            <feColorMatrix type="matrix" values="
              0.567, 0.433, 0,     0, 0
              0.558, 0.442, 0,     0, 0
              0,     0.242, 0.758, 0, 0
              0,     0,     0,     1, 0" />
          </filter>
          <filter id="deuteranopia-filter">
            <feColorMatrix type="matrix" values="
              0.625, 0.375, 0,   0, 0
              0.7,   0.3,   0,   0, 0
              0,     0.3,   0.7, 0, 0
              0,     0,     0,   1, 0" />
          </filter>
          <filter id="tritanopia-filter">
            <feColorMatrix type="matrix" values="
              0.95,  0.05,  0,     0, 0
              0,     0.433, 0.567, 0, 0
              0,     0.475, 0.525, 0, 0
              0,     0,     0,     1, 0" />
          </filter>
        </defs>
      </svg>
    `;

    document.body.appendChild(svgContainer);
  }
}

new ColorblindSystem();
export { ColorblindSystem };
