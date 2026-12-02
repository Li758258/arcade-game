// Keyboard, mouse and touch input, reduced to one small state object the
// world reads each step: which way the ship should move, whether to fire,
// and the pointer position for mouse/touch steering.
export class Input {
  constructor(canvas, onAction) {
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.firing = false;
    this.pointerX = null;
    this.pointerY = null;
    this.pointerActive = false;
    this.onAction = onAction; // (action) => void for start/pause/restart/mute
    this._bind(canvas);
  }

  _bind(canvas) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': this.left = true; break;
        case 'ArrowRight': case 'KeyD': this.right = true; break;
        case 'ArrowUp': case 'KeyW': this.up = true; break;
        case 'ArrowDown': case 'KeyS': this.down = true; break;
        case 'Space': this.firing = true; break;
        case 'Enter': this.onAction('start'); break;
        case 'KeyP': this.onAction('pause'); break;
        case 'KeyM': this.onAction('mute'); break;
        case 'KeyR': this.onAction('restart'); break;
        default: break;
      }
    });
    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': this.left = false; break;
        case 'ArrowRight': case 'KeyD': this.right = false; break;
        case 'ArrowUp': case 'KeyW': this.up = false; break;
        case 'ArrowDown': case 'KeyS': this.down = false; break;
        case 'Space': this.firing = false; break;
        default: break;
      }
    });
    const track = (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.pointerY = ((e.clientY - rect.top) / rect.height) * canvas.height;
      this.pointerActive = true;
    };
    canvas.addEventListener('mousemove', track);
    canvas.addEventListener('mousedown', (e) => { track(e); this.firing = true; this.onAction('start'); });
    window.addEventListener('mouseup', () => { this.firing = false; });
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); track(e.touches[0]); this.firing = true; this.onAction('start'); }, { passive: false });
    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); track(e.touches[0]); }, { passive: false });
    canvas.addEventListener('touchend', () => { this.firing = false; this.pointerActive = false; });
    window.addEventListener('blur', () => { this.left = this.right = this.up = this.down = this.firing = false; });
  }

  /** -1/0/1 horizontal steering from keys, or null when the pointer steers. */
  steerX() {
    if (this.pointerActive) return null;
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  }

  steerY() {
    if (this.pointerActive) return null;
    return (this.down ? 1 : 0) - (this.up ? 1 : 0);
  }
}
