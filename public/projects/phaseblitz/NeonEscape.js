// =========================================================================
// Responsive Viewport Scaler (fits desktop embeds, fullscreen & phones)
// =========================================================================
function FitNeonViewport() {
    const wrapper = document.getElementById('game-wrapper');
    const slot = document.getElementById('game-stage-slot');
    if (!wrapper || !slot) return;

    const vv = window.visualViewport;
    const vw = Math.max(200, Math.round(vv ? vv.width : window.innerWidth));
    const vh = Math.max(200, Math.round(vv ? vv.height : window.innerHeight));
    const isPortrait = vh > vw * 1.05;
    const isCompact = vw < 820 || vh < 620;

    document.body.classList.toggle('is-portrait', isPortrait);
    document.body.classList.toggle('is-compact', isCompact);

    const hasTouchDock = document.body.classList.contains('touch-enabled') &&
        isPortrait &&
        document.body.classList.contains('is-playing');
    const dockH = hasTouchDock ? Math.min(176, Math.max(132, Math.round(vh * 0.24))) : 0;
    const pad = isCompact ? 6 : 12;
    const availW = Math.max(160, vw - pad);
    const availH = Math.max(140, vh - pad - dockH);

    const baseW = isCompact ? 804 : 808;
    const baseH = isCompact ? 604 : 608;
    let scale = Math.min(availW / baseW, availH / baseH);
    if (!isCompact && !document.fullscreenElement && vw <= 920 && vh <= 700) {
        scale = 1;
    }

    wrapper.style.transform = `scale(${scale.toFixed(4)})`;
    slot.style.width = `${Math.floor(baseW * scale)}px`;
    slot.style.height = `${Math.floor(baseH * scale)}px`;
}

// =========================================================================
// Unified Input Layer: Keyboard + Safe Gamepad API + Virtual Touch Controls
// =========================================================================
const NeonControls = {
    touch: {
        left: false, right: false, jump: false, dash: false,
        slam: false, shoot: false, item: false
    },
    prevTouch: {
        left: false, right: false, jump: false, dash: false,
        slam: false, shoot: false, item: false
    },
    gpState: {
        left: false, right: false, jump: false, dash: false,
        slam: false, shoot: false, item: false, pause: false, confirm: false
    },
    prevGpState: {
        left: false, right: false, jump: false, dash: false,
        slam: false, shoot: false, item: false, pause: false, confirm: false
    },
    _touchWired: false,

    ResetTouchInputs() {
        Object.keys(this.touch).forEach((k) => { this.touch[k] = false; });
        document.querySelectorAll('[data-touch-btn].pressed').forEach((el) => el.classList.remove('pressed'));
    },

    WireTouchUI() {
        if (this._touchWired) return;
        this._touchWired = true;

        const enableTouchUI = () => {
            if (!document.body.classList.contains('touch-enabled')) {
                document.body.classList.add('touch-enabled');
                const wrapper = document.getElementById('game-wrapper');
                if (wrapper) wrapper.classList.add('touch-enabled');
                FitNeonViewport();
            }
        };

        const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
            (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
        if (isTouchDevice) {
            enableTouchUI();
        } else {
            window.addEventListener('touchstart', enableTouchUI, { passive: true, once: true });
        }

        window.addEventListener('blur', () => this.ResetTouchInputs());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.ResetTouchInputs();
        });

        const btns = document.querySelectorAll('[data-touch-btn]');
        btns.forEach((btn) => {
            const key = btn.getAttribute('data-touch-btn');
            if (!key || !(key in this.touch)) return;
            const setDown = (e) => {
                e.preventDefault();
                enableTouchUI();
                this.touch[key] = true;
                btn.classList.add('pressed');
            };
            const setUp = (e) => {
                e.preventDefault();
                this.touch[key] = false;
                btn.classList.remove('pressed');
            };
            btn.addEventListener('pointerdown', setDown);
            btn.addEventListener('pointerup', setUp);
            btn.addEventListener('pointercancel', setUp);
            btn.addEventListener('pointerleave', setUp);
        });

        window.addEventListener('resize', FitNeonViewport);
        window.addEventListener('orientationchange', () => window.setTimeout(FitNeonViewport, 120));
        document.addEventListener('fullscreenchange', FitNeonViewport);
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', FitNeonViewport);
        }
        FitNeonViewport();
    },

    Poll() {
        Object.assign(this.prevGpState, this.gpState);
        const next = {
            left: false, right: false, jump: false, dash: false,
            slam: false, shoot: false, item: false, pause: false, confirm: false
        };
        const pads = (navigator.getGamepads ? navigator.getGamepads() : null) || [];
        for (let i = 0; i < pads.length; i++) {
            const gp = pads[i];
            if (!gp || !gp.connected) continue;
            const ax0 = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
            const ax1 = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;
            const b = (idx) => Boolean(gp.buttons && gp.buttons[idx] && gp.buttons[idx].pressed);
            if (ax0 < -0.28 || b(14)) next.left = true;
            if (ax0 > 0.28 || b(15)) next.right = true;
            if (b(0)) { next.jump = true; next.confirm = true; }
            if (b(2) || b(5) || b(7)) next.dash = true;
            if (b(3) || b(13) || ax1 > 0.65) next.slam = true;
            if (b(1)) next.shoot = true;
            if (b(4)) next.item = true;
            if (b(9)) { next.pause = true; next.confirm = true; }
        }
        this.gpState = next;
    },

    PostFrame() {
        Object.assign(this.prevTouch, this.touch);
    },

    GetMoveDir() {
        let dir = 0;
        if (Input.IsKeyPressed(KEY_A) || Input.IsKeyPressed(KEY_LEFT) || this.touch.left || this.gpState.left) dir -= 1;
        if (Input.IsKeyPressed(KEY_D) || Input.IsKeyPressed(KEY_RIGHT) || this.touch.right || this.gpState.right) dir += 1;
        return dir;
    },

    IsJumpDown() {
        return Input.IsKeyDown(KEY_SPACE) || Input.IsKeyDown(KEY_W) || Input.IsKeyDown(KEY_UP) ||
            (this.touch.jump && !this.prevTouch.jump) || (this.gpState.jump && !this.prevGpState.jump);
    },

    IsJumpUp() {
        return Input.IsKeyUp(KEY_SPACE) || Input.IsKeyUp(KEY_W) || Input.IsKeyUp(KEY_UP) ||
            (!this.touch.jump && this.prevTouch.jump) || (!this.gpState.jump && this.prevGpState.jump);
    },

    IsDashDown() {
        return Input.IsKeyDown(KEY_LSHIFT) || Input.IsKeyDown(KEY_K_CODE) ||
            (this.touch.dash && !this.prevTouch.dash) || (this.gpState.dash && !this.prevGpState.dash);
    },

    IsSlamDown() {
        return Input.IsKeyDown(KEY_S) || Input.IsKeyDown(KEY_DOWN) ||
            (this.touch.slam && !this.prevTouch.slam) || (this.gpState.slam && !this.prevGpState.slam);
    },

    IsShootDown() {
        return Input.IsKeyDown(KEY_F) ||
            (this.touch.shoot && !this.prevTouch.shoot) || (this.gpState.shoot && !this.prevGpState.shoot);
    },

    IsItemDown() {
        return Input.IsKeyDown(KEY_E) ||
            (this.touch.item && !this.prevTouch.item) || (this.gpState.item && !this.prevGpState.item);
    },

    IsPauseDown() {
        return Input.IsKeyDown(KEY_ESCAPE) || (this.gpState.pause && !this.prevGpState.pause);
    },

    IsConfirmDown() {
        return Input.IsKeyDown(KEY_ENTER) || Input.IsKeyDown(KEY_SPACE) ||
            (this.gpState.confirm && !this.prevGpState.confirm);
    }
};

function CheckOverlap(a, b) {
    let ax = a.position.x - a.width / 2;
    let ay = a.position.y - a.height / 2;
    let bx = b.position.x - b.width / 2;
    let by = b.position.y - b.height / 2;
    return (ax < bx + b.width && ax + a.width > bx && ay < by + b.height && ay + a.height > by);
}

function CheckOverlapRect(a, bx, by, bw, bh) {
    let ax = a.position.x - a.width / 2;
    let ay = a.position.y - a.height / 2;
    return (ax < bx + bw && ax + a.width > bx && ay < by + bh && ay + a.height > by);
}

class NeonCamera extends FollowCamera {
    constructor(position, target, minX, maxX, minY, maxY, smoothingSpeed = 6.5) {
        super(position, target, minX, maxX, minY, maxY, smoothingSpeed, Vector2.Zero());
        this.lookAheadX = 70;
        this.isLocked = false;
        this.lockX = 0;
        this.lockY = 0;
    }

    SetLock(lockX, lockY) {
        this.isLocked = true;
        this.lockX = lockX;
        this.lockY = lockY;
    }

    Unlock() {
        this.isLocked = false;
    }

    Start() {
        this.lookAheadX = this.target.facingRight ? 70 : -70;
        this.position.Set(
            Math.max(this.minX, Math.min(this.maxX, this.target.position.x - canvas.width / 2 + this.lookAheadX)),
            Math.max(this.minY, Math.min(this.maxY, this.target.position.y - canvas.height / 2 - 20))
        );
    }

    Update(deltaTime) {
        if (this.isLocked) {
            this.targetPosition.x = this.lockX;
            this.targetPosition.y = this.lockY;
        } else {
            const desiredLook = this.target.facingRight ? 75 : -75;
            this.lookAheadX += (desiredLook - this.lookAheadX) * Math.min(1, 5.2 * deltaTime);

            this.targetPosition.x = this.target.position.x - canvas.width / 2 + this.lookAheadX;
            this.targetPosition.y = this.target.position.y - canvas.height / 2 - 24;

            if (this.targetPosition.x < this.minX) this.targetPosition.x = this.minX;
            if (this.targetPosition.x > this.maxX) this.targetPosition.x = this.maxX;
            if (this.targetPosition.y < this.minY) this.targetPosition.y = this.minY;
            if (this.targetPosition.y > this.maxY) this.targetPosition.y = this.maxY;
        }

        this.shakingValue.Set(0, 0);
        if (this.shakingTime > 0) {
            this.shakingTime -= deltaTime;
            const decay = Math.max(0, this.shakingTime / Math.max(0.01, this.shakingDuration || 0.15));
            this.shakingValue.x = Math.cos(this.shakeInitRandom.x + this.shakingTime * this.shakingSpeed) * this.shakingSize * decay;
            this.shakingValue.y = Math.sin(this.shakeInitRandom.y + this.shakingTime * this.shakingSpeed) * this.shakingSize * decay;
        }

        const smoothStep = Math.min(1, this.smoothingSpeed * deltaTime);
        this.position.x += ((this.targetPosition.x - this.position.x) * smoothStep) + this.shakingValue.x;
        this.position.y += ((this.targetPosition.y - this.position.y) * smoothStep) + this.shakingValue.y;
    }

    Shake(time, speed, size) {
        this.shakingDuration = time;
        super.Shake(time, speed, size);
    }
}

class NeonPlatform extends RectangleGO {
    constructor(x, y, w, h, colorStr, isGoal, moveX = 0, moveY = 0, speed = 0, isCrumble = false, isWall = false, goalLocked = false) {
        super(new Vector2(x, y), w, h, colorStr);
        this.neonColor = colorStr || "#00f3ff";
        this.isGoal = Boolean(isGoal);
        this.goalLocked = Boolean(goalLocked);
        this.isCrumble = Boolean(isCrumble);
        this.isWall = Boolean(isWall);

        this.startX = x;
        this.startY = y;
        this.moveX = moveX;
        this.moveY = moveY;
        this.speed = speed;
        this.time = 0;
        this.dx = 0;
        this.dy = 0;

        this.crumbleState = 'solid';
        this.crumbleTimer = 0;
        this.reformFlash = 0;
    }

    get isSolid() {
        return this.crumbleState !== 'fallen';
    }

    TriggerCrumble() {
        if (!this.isCrumble || this.crumbleState !== 'solid') return;
        this.crumbleState = 'shaking';
        this.crumbleTimer = 0.55;
        if (typeof game !== 'undefined' && game && game.SpawnBurst) {
            game.SpawnBurst(this.position.x, this.position.y - this.height / 2, "#ffaa00", 6, { speed: 90, size: 3 });
        }
    }

    ResetCrumble() {
        this.crumbleState = 'solid';
        this.crumbleTimer = 0;
        this.reformFlash = 0;
    }

    Update(deltaTime) {
        if (this.reformFlash > 0) this.reformFlash = Math.max(0, this.reformFlash - deltaTime);

        if (this.isCrumble) {
            if (this.crumbleState === 'shaking') {
                this.crumbleTimer -= deltaTime;
                if (this.crumbleTimer <= 0) {
                    this.crumbleState = 'fallen';
                    this.crumbleTimer = 2.6;
                    if (typeof game !== 'undefined' && game) {
                        if (game.PlaySynth) game.PlaySynth('crumble');
                        if (game.SpawnBurst) {
                            game.SpawnBurst(this.position.x, this.position.y, this.neonColor, 16, { speed: 200, size: 4 });
                        }
                    }
                }
            } else if (this.crumbleState === 'fallen') {
                this.crumbleTimer -= deltaTime;
                if (this.crumbleTimer <= 0) {
                    this.crumbleState = 'solid';
                    this.reformFlash = 0.35;
                }
            }
        }

        if (this.speed > 0 && this.isSolid) {
            this.time += deltaTime;
            let oldX = this.position.x;
            let oldY = this.position.y;

            this.position.x = this.startX + Math.sin(this.time * this.speed) * this.moveX;
            this.position.y = this.startY + Math.sin(this.time * this.speed) * this.moveY;

            this.dx = this.position.x - oldX;
            this.dy = this.position.y - oldY;
        } else {
            this.dx = 0;
            this.dy = 0;
        }
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const shakeX = this.crumbleState === 'shaking' ? (Math.random() - 0.5) * 6 : 0;
        const shakeY = this.crumbleState === 'shaking' ? (Math.random() - 0.5) * 3 : 0;
        const left = this.position.x - this.width / 2 + shakeX;
        const top = this.position.y - this.height / 2 + shakeY;

        ctx.save();

        if (this.crumbleState === 'fallen') {
            ctx.strokeStyle = this.neonColor;
            ctx.globalAlpha = 0.25;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 7]);
            ctx.strokeRect(left + 0.5, top + 0.5, this.width - 1, this.height - 1);
            ctx.setLineDash([]);
            ctx.restore();
            return;
        }

        // Solid climbable vertical wall styling
        if (this.isWall) {
            ctx.fillStyle = "#0b1022";
            ctx.fillRect(left, top, this.width, this.height);

            // Diagonal structural braces inside wall
            ctx.fillStyle = "rgba(0, 243, 255, 0.08)";
            for (let sy = top + 12; sy < top + this.height - 10; sy += 22) {
                ctx.fillRect(left + 4, sy, Math.max(4, this.width - 8), 8);
            }

            // Neon grip rails on left & right edges so players recognize wall-jumps immediately
            ctx.fillStyle = this.neonColor;
            ctx.shadowColor = this.neonColor;
            ctx.shadowBlur = 10;
            ctx.fillRect(left, top, 3.5, this.height);
            ctx.fillRect(left + this.width - 3.5, top, 3.5, this.height);

            ctx.shadowBlur = 0;
            ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
            for (let gy = top + 16; gy < top + this.height - 12; gy += 28) {
                ctx.fillRect(left + 1, gy, 2, 10);
                ctx.fillRect(left + this.width - 3, gy, 2, 10);
            }

            ctx.strokeStyle = this.neonColor;
            ctx.lineWidth = 1;
            ctx.strokeRect(left + 0.5, top + 0.5, this.width - 1, this.height - 1);
            ctx.restore();
            return;
        }

        // Motion guide rail for moving platforms
        if (this.speed > 0) {
            const ax = this.startX - this.moveX;
            const ay = this.startY - this.moveY;
            const bx = this.startX + this.moveX;
            const by = this.startY + this.moveY;

            ctx.strokeStyle = this.neonColor;
            ctx.globalAlpha = 0.28;
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 8]);
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = this.neonColor;
            ctx.globalAlpha = 0.45;
            ctx.beginPath();
            ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
            ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        // Animated exit portal beam on Goal platform (locked crimson vs unlocked neon green)
        if (this.isGoal) {
            const portalColor = this.goalLocked ? "#ff2a55" : "#08ff10";
            const pulse = 0.2 + Math.sin(performance.now() * 0.006) * 0.08;
            const beamGrad = ctx.createLinearGradient(0, top - 280, 0, top);
            beamGrad.addColorStop(0, this.goalLocked ? "rgba(255, 42, 85, 0)" : "rgba(8, 255, 16, 0)");
            beamGrad.addColorStop(1, this.goalLocked ? `rgba(255, 42, 85, ${pulse * 0.7})` : `rgba(8, 255, 16, ${pulse + 0.18})`);
            ctx.fillStyle = beamGrad;
            ctx.fillRect(left + 24, top - 280, Math.max(20, this.width - 48), 280);

            ctx.fillStyle = portalColor;
            ctx.shadowColor = portalColor;
            ctx.shadowBlur = 14;
            ctx.fillRect(left + 22, top - 90, 6, 90);
            ctx.fillRect(left + this.width - 28, top - 90, 6, 90);

            ctx.font = "9px 'Press Start 2P', monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = "#ffffff";
            const exitLabel = this.goalLocked ? "LOCKED" : "ESCAPE EXIT";
            ctx.fillText(exitLabel, this.position.x, top - 108 + Math.sin(performance.now() * 0.005) * 4);
            ctx.shadowBlur = 0;
        }

        const edgeColor = this.goalLocked
            ? "#ff2a55"
            : (this.crumbleState === 'shaking' ? "#ff2a55" : (this.reformFlash > 0 ? "#ffffff" : this.neonColor));
        ctx.fillStyle = this.isCrumble ? "#16111c" : "#0b0d18";
        ctx.fillRect(left, top, this.width, this.height);

        if (this.isCrumble) {
            ctx.fillStyle = this.crumbleState === 'shaking' ? "rgba(255, 42, 85, 0.35)" : "rgba(255, 170, 0, 0.24)";
            for (let sx = left + 8; sx < left + this.width - 10; sx += 24) {
                ctx.fillRect(sx, top + 6, 10, Math.max(2, this.height - 9));
            }
        } else {
            ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
            for (let sx = left + 16; sx < left + this.width - 10; sx += 28) {
                ctx.fillRect(sx, top + 8, 12, Math.max(2, this.height - 12));
            }
        }

        ctx.fillStyle = edgeColor;
        ctx.shadowColor = edgeColor;
        ctx.shadowBlur = 12;
        ctx.fillRect(left, top, this.width, 4);
        ctx.shadowBlur = 0;

        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(left + 0.5, top + 0.5, this.width - 1, this.height - 1);

        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.fillRect(left + 2, top + 1, this.width - 4, 1.5);

        ctx.restore();
    }
}

class NeonEnemy extends RectangleGO {
    constructor(x, y, patrolWidth, speed, img) {
        super(new Vector2(x, y), 32, 32, "#ff0000");
        this.neonColor = "#ff2a55";
        this.killScore = 100;
        this.startX = x;
        this.patrolWidth = patrolWidth;
        this.speed = speed;
        this.direction = 1;

        this.img = img;
        this.frames = 6;
        this.cols = 5;
        this.rows = 2;
        this.currentFrame = 0;
        this.frameTimer = 0;
        this.animSpeed = 0.1;

        this.spriteScale = 1.8;
        this.spriteOffsetY = -4;
    }

    Update(deltaTime) {
        const dt = deltaTime * GetEnemyScale();
        this.position.x += this.speed * this.direction * dt;

        if (this.position.x > this.startX + this.patrolWidth / 2) {
            this.position.x = this.startX + this.patrolWidth / 2;
            this.direction = -1;
        } else if (this.position.x < this.startX - this.patrolWidth / 2) {
            this.position.x = this.startX - this.patrolWidth / 2;
            this.direction = 1;
        }

        if (this.img) {
            this.frameTimer += dt;
            if (this.frameTimer >= this.animSpeed) {
                this.frameTimer = 0;
                this.currentFrame++;
                if (this.currentFrame >= this.frames) this.currentFrame = 0;
            }
        }
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);

        ctx.save();
        ctx.fillStyle = "rgba(255, 42, 85, 0.25)";
        ctx.beginPath();
        ctx.ellipse(this.position.x, this.position.y + this.height / 2 + 1, 18, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (this.img && this.img.complete && this.img.naturalWidth !== 0) {
            ctx.imageSmoothingEnabled = false;
            let frameWidth = this.img.width / this.cols;
            let frameHeight = this.img.height / this.rows;
            let col = this.currentFrame % this.cols;
            let row = Math.floor(this.currentFrame / this.cols);

            let sourceX = col * frameWidth;
            let sourceY = row * frameHeight;
            let destWidth = frameWidth * this.spriteScale;
            let destHeight = frameHeight * this.spriteScale;
            let destX = this.position.x - destWidth / 2;
            let destY = (this.position.y - destHeight / 2) + this.spriteOffsetY;

            ctx.save();
            if (this.direction === -1) {
                ctx.translate(this.position.x * 2, 0);
                ctx.scale(-1, 1);
            }
            ctx.drawImage(this.img, sourceX, sourceY, frameWidth, frameHeight, destX, destY, destWidth, destHeight);
            ctx.restore();
        } else {
            renderer.DrawFillBasicRectangle(this.position.x - this.width / 2, this.position.y - this.height / 2, this.width, this.height, this.neonColor);
        }
    }
}

class EnemyProjectile extends RectangleGO {
    constructor(x, y, vx, vy) {
        super(new Vector2(x, y), 12, 12, "#ff2a55");
        this.vx = vx;
        this.vy = vy;
        this.life = 2.6;
        this.expired = false;
        this.phased = false;
    }

    Update(deltaTime) {
        const dt = deltaTime * GetEnemyScale();
        this.position.x += this.vx * dt;
        this.position.y += this.vy * dt;
        this.life -= dt;
        if (this.life <= 0) this.expired = true;
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        ctx.save();
        ctx.shadowColor = this.phased ? "#00f3ff" : "#ff2a55";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = this.phased ? "#00f3ff" : "#ff2a55";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#fff1c1";
        ctx.fill();
        ctx.restore();
    }
}

class HoverDrone extends RectangleGO {
    constructor(x, y, patrolWidth, speed, img) {
        super(new Vector2(x, y), 38, 32, "#00f3ff");
        this.killScore = 150;
        this.startX = x;
        this.baseY = y;
        this.patrolWidth = patrolWidth;
        this.speed = speed;
        this.direction = 1;
        this.hoverPhase = Math.random() * Math.PI * 2;
        this.img = img;
        this.currentFrame = 0;
        this.frameTimer = 0;

        this.fireCooldown = 2.4;
        this.cooldownTimer = 0.8 + Math.random() * 0.8;
        this.aimTimer = 0;
        this.targetX = x;
        this.targetY = y + 80;
    }

    Update(deltaTime) {
        const dt = deltaTime * GetEnemyScale();
        this.hoverPhase += dt * 3.5;
        this.position.y = this.baseY + Math.sin(this.hoverPhase) * 14;

        this.frameTimer += dt;
        if (this.frameTimer >= 0.09) {
            this.frameTimer = 0;
            this.currentFrame = (this.currentFrame + 1) % 4;
        }

        if (this.aimTimer > 0) {
            this.aimTimer -= dt;
            if (this.aimTimer <= 0 && typeof game !== 'undefined' && game && game.player && !game.player.hidden) {
                const dx = this.targetX - this.position.x;
                const dy = this.targetY - this.position.y;
                const len = Math.max(1, Math.hypot(dx, dy));
                const projSpeed = 310;
                game.SpawnEnemyProjectile(this.position.x, this.position.y + 8, (dx / len) * projSpeed, (dy / len) * projSpeed);
                game.PlaySynth('droneFire');
                this.cooldownTimer = this.fireCooldown;
            }
            return;
        }

        this.position.x += this.speed * this.direction * dt;
        if (this.position.x > this.startX + this.patrolWidth / 2) {
            this.position.x = this.startX + this.patrolWidth / 2;
            this.direction = -1;
        } else if (this.position.x < this.startX - this.patrolWidth / 2) {
            this.position.x = this.startX - this.patrolWidth / 2;
            this.direction = 1;
        }

        if (this.cooldownTimer > 0) {
            this.cooldownTimer -= dt;
        } else if (typeof game !== 'undefined' && game && game.player && !game.player.hidden) {
            const dx = game.player.position.x - this.position.x;
            const dy = game.player.position.y - this.position.y;
            if (Math.abs(dx) < 360 && Math.abs(dy) < 250) {
                this.targetX = game.player.position.x;
                this.targetY = game.player.position.y;
                this.aimTimer = 0.5;
            }
        }
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);

        if (this.aimTimer > 0) {
            ctx.save();
            ctx.strokeStyle = this.aimTimer < 0.18 ? "#ff2a55" : "#facc15";
            ctx.globalAlpha = 0.65;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(this.position.x, this.position.y + 4);
            ctx.lineTo(this.targetX, this.targetY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        if (this.img && this.img.complete && this.img.naturalWidth !== 0) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            const fw = this.img.width / 4;
            const fh = this.img.height;
            ctx.drawImage(this.img, this.currentFrame * fw, 0, fw, fh, this.position.x - fw / 2, this.position.y - fh / 2, fw, fh);
            ctx.restore();
        } else {
            renderer.DrawFillBasicRectangle(this.position.x - 18, this.position.y - 12, 36, 24, "#00f3ff");
        }
    }
}

class LaserTurret extends RectangleGO {
    constructor(x, surfaceY, dir = -1, beamLength = 220, cycleOffset = 0, img = null) {
        super(new Vector2(x, surfaceY - 18), 36, 36, "#f59e0b");
        this.killScore = 150;
        this.surfaceY = surfaceY;
        this.dir = dir >= 0 ? 1 : -1;
        this.beamLength = beamLength;
        this.img = img;

        this.cycleDuration = 3.0;
        this.timer = cycleOffset % this.cycleDuration;
        this.prevState = 'idle';
        this.state = 'idle';
    }

    GetBeamRect() {
        const beamY = this.position.y - 8;
        const beamH = 10;
        const beamX = this.dir < 0 ? (this.position.x - 16 - this.beamLength) : (this.position.x + 16);
        return { x: beamX, y: beamY, w: this.beamLength, h: beamH };
    }

    Update(deltaTime) {
        const dt = deltaTime * GetEnemyScale();
        this.timer = (this.timer + dt) % this.cycleDuration;
        this.prevState = this.state;

        if (this.timer < 1.6) this.state = 'idle';
        else if (this.timer < 2.15) this.state = 'warn';
        else this.state = 'firing';

        if (this.prevState !== 'firing' && this.state === 'firing') {
            if (typeof game !== 'undefined' && game && game.player && Math.abs(game.player.position.x - this.position.x) < 620) {
                game.PlaySynth('turretZap');
            }
        }
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const beam = this.GetBeamRect();
        const beamMidY = beam.y + beam.h / 2;

        if (this.state === 'warn') {
            ctx.save();
            ctx.strokeStyle = Math.floor(this.timer * 20) % 2 === 0 ? "#ff2a55" : "#fef08a";
            ctx.globalAlpha = 0.78;
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(this.dir < 0 ? beam.x + beam.w : beam.x, beamMidY);
            ctx.lineTo(this.dir < 0 ? beam.x : beam.x + beam.w, beamMidY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        } else if (this.state === 'firing') {
            ctx.save();
            ctx.shadowColor = "#ff2a55";
            ctx.shadowBlur = 16;
            ctx.fillStyle = "rgba(255, 42, 85, 0.9)";
            ctx.fillRect(beam.x, beam.y - 1, beam.w, beam.h + 2);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(beam.x, beamMidY - 2, beam.w, 4);
            ctx.restore();
        }

        if (this.img && this.img.complete && this.img.naturalWidth !== 0) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            const fw = this.img.width / 2;
            const fh = this.img.height;
            const frame = this.state === 'firing' ? 1 : 0;
            ctx.translate(this.position.x, this.surfaceY);
            if (this.dir > 0) ctx.scale(-1, 1);
            ctx.drawImage(this.img, frame * fw, 0, fw, fh, -fw / 2, -fh + 2, fw, fh);
            ctx.restore();
        } else {
            renderer.DrawFillBasicRectangle(this.position.x - 16, this.position.y - 16, 32, 32, this.state === 'firing' ? "#ff2a55" : "#f59e0b");
        }
    }
}

class CyberCharger extends RectangleGO {
    constructor(x, surfaceY, patrolWidth, speed, img) {
        super(new Vector2(x, surfaceY - 20), 42, 38, "#ff2e88");
        this.killScore = 150;
        this.surfaceY = surfaceY;
        this.startX = x;
        this.patrolWidth = patrolWidth;
        this.baseSpeed = speed;
        this.direction = -1;
        this.img = img;
        this.currentFrame = 0;
        this.frameTimer = 0;

        this.state = 'patrol';
        this.stateTimer = 0;
    }

    Update(deltaTime) {
        const dt = deltaTime * GetEnemyScale();
        const animStep = this.state === 'charge' ? 0.05 : 0.12;
        if (this.state !== 'windup') {
            this.frameTimer += dt;
            if (this.frameTimer >= animStep) {
                this.frameTimer = 0;
                this.currentFrame = (this.currentFrame + 1) % 4;
            }
        }

        const minX = this.startX - this.patrolWidth / 2;
        const maxX = this.startX + this.patrolWidth / 2;

        if (this.state === 'patrol') {
            this.position.x += this.baseSpeed * this.direction * dt;
            if (this.position.x >= maxX) {
                this.position.x = maxX;
                this.direction = -1;
            } else if (this.position.x <= minX) {
                this.position.x = minX;
                this.direction = 1;
            }

            if (typeof game !== 'undefined' && game && game.player && !game.player.hidden) {
                const dx = game.player.position.x - this.position.x;
                const dy = Math.abs(game.player.position.y - this.position.y);
                if (Math.abs(dx) < 270 && dy < 72) {
                    this.direction = dx >= 0 ? 1 : -1;
                    this.state = 'windup';
                    this.stateTimer = 0.36;
                    game.PlaySynth('chargerAlert');
                }
            }
        } else if (this.state === 'windup') {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) {
                this.state = 'charge';
                this.stateTimer = 0.72;
                if (typeof game !== 'undefined' && game && game.SpawnDust) {
                    game.SpawnDust(this.position.x, this.surfaceY, 6, "#ff2e88");
                }
            }
        } else if (this.state === 'charge') {
            this.stateTimer -= dt;
            this.position.x += this.baseSpeed * 2.6 * this.direction * dt;
            if (this.position.x >= maxX) {
                this.position.x = maxX;
                this.state = 'recover';
                this.stateTimer = 0.7;
            } else if (this.position.x <= minX) {
                this.position.x = minX;
                this.state = 'recover';
                this.stateTimer = 0.7;
            } else if (this.stateTimer <= 0) {
                this.state = 'recover';
                this.stateTimer = 0.65;
            }
        } else if (this.state === 'recover') {
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) this.state = 'patrol';
        }
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);

        if (this.state === 'windup') {
            ctx.save();
            ctx.font = "12px 'Press Start 2P', monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = "#ffff00";
            ctx.shadowColor = "#ff2e88";
            ctx.shadowBlur = 12;
            ctx.fillText("!", this.position.x, this.position.y - 32);
            ctx.restore();
        }

        if (this.img && this.img.complete && this.img.naturalWidth !== 0) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            const fw = this.img.width / 4;
            const fh = this.img.height;
            const scale = 1.15;
            const dw = fw * scale;
            const dh = fh * scale;
            ctx.translate(this.position.x, this.surfaceY);
            if (this.direction < 0) ctx.scale(-1, 1);
            if (this.state === 'charge') {
                ctx.shadowColor = "#ff2e88";
                ctx.shadowBlur = 14;
            }
            ctx.drawImage(this.img, this.currentFrame * fw, 0, fw, fh, -dw / 2, -dh + 6, dw, dh);
            ctx.restore();
        } else {
            renderer.DrawFillBasicRectangle(this.position.x - 21, this.position.y - 19, 42, 38, "#ff2e88");
        }
    }
}

class Bullet extends RectangleGO {
    constructor(pos, rotation) {
        super(pos, 18, 6, "#00f3ff");
        this.speed = 860;
        this.rotation = rotation;
        this.life = 1.1;
        this.expired = false;
    }

    Update(deltaTime) {
        this.position.x += Math.cos(this.rotation) * this.speed * deltaTime;
        this.life -= deltaTime;
        if (this.life <= 0) this.expired = true;
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const dir = Math.cos(this.rotation) >= 0 ? 1 : -1;

        ctx.save();
        ctx.shadowColor = "#00f3ff";
        ctx.shadowBlur = 12;

        const trailGrad = ctx.createLinearGradient(
            this.position.x - dir * 34,
            this.position.y,
            this.position.x + dir * 10,
            this.position.y
        );
        trailGrad.addColorStop(0, "rgba(0, 243, 255, 0)");
        trailGrad.addColorStop(1, "rgba(255, 255, 160, 0.95)");

        ctx.fillStyle = trailGrad;
        const left = dir > 0 ? this.position.x - 34 : this.position.x - 10;
        ctx.fillRect(left, this.position.y - 2.5, 44, 5);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(this.position.x - 6, this.position.y - 2, 12, 4);
        ctx.restore();
    }
}

class PowerUp extends RectangleGO {
    constructor(x, y, type, img) {
        const colors = {
            doubleJump: "#00ff88",
            invincibility: "#ffff00",
            gun: "#00f3ff",
            magnet: "#ff2e88",
            overclock: "#c084fc"
        };
        super(new Vector2(x, y), 32, 32, colors[type] || "#00f3ff");
        this.baseY = y;
        this.bobPhase = Math.random() * Math.PI * 2;
        this.type = type;
        this.img = img || null;
        this.neonColor = colors[type] || "#00f3ff";
        this.spawnX = x;
        this.spawnY = y;
    }

    Update(deltaTime) {
        this.bobPhase += deltaTime * 3.2;
        this.position.y = this.baseY + Math.sin(this.bobPhase) * 6;
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const pulse = 20 + Math.sin(this.bobPhase * 1.6) * 2.5;

        ctx.save();
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = this.neonColor;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2;
        ctx.shadowColor = this.neonColor;
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();

        if (this.img && this.img.complete && this.img.naturalWidth !== 0) {
            ctx.imageSmoothingEnabled = false;
            ctx.save();
            let drawSize = 34;
            ctx.drawImage(this.img, this.position.x - drawSize / 2, this.position.y - drawSize / 2, drawSize, drawSize);
            ctx.restore();
        } else {
            // Crisp procedural fallback icon for Magnet / Overclock
            ctx.save();
            ctx.translate(this.position.x, this.position.y);
            ctx.shadowColor = this.neonColor;
            ctx.shadowBlur = 10;
            if (this.type === 'magnet') {
                ctx.fillStyle = "#ff2e88";
                ctx.strokeStyle = "#00f3ff";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 2, 10, 0, Math.PI, false);
                ctx.lineTo(-10, -9);
                ctx.lineTo(-4, -9);
                ctx.lineTo(-4, 2);
                ctx.arc(0, 2, 4, Math.PI, 0, true);
                ctx.lineTo(4, -9);
                ctx.lineTo(10, -9);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else if (this.type === 'overclock') {
                ctx.fillStyle = "#1a0b2e";
                ctx.strokeStyle = "#c084fc";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = "#00f3ff";
                ctx.beginPath();
                ctx.moveTo(2, -9);
                ctx.lineTo(-5, 1);
                ctx.lineTo(0, 1);
                ctx.lineTo(-2, 9);
                ctx.lineTo(5, -1);
                ctx.lineTo(0, -1);
                ctx.closePath();
                ctx.fill();
            } else {
                renderer.DrawFillBasicRectangle(-12, -12, 24, 24, this.neonColor);
            }
            ctx.restore();
        }
    }
}

class CheckpointBeacon extends RectangleGO {
    constructor(x, y, sector, label) {
        super(new Vector2(x, y - 34), 32, 68, "#00f3ff");
        this.baseY = y;
        this.sector = sector;
        this.label = label || `SECTOR 0${sector + 1}`;
        this.activated = false;
        this.pulse = 0;
    }

    Update(deltaTime) {
        this.pulse += deltaTime * (this.activated ? 5.5 : 2.2);
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const color = this.activated ? "#08ff10" : "#00f3ff";
        const poleX = this.position.x;

        ctx.save();
        ctx.fillStyle = "#101425";
        ctx.fillRect(poleX - 14, this.baseY - 6, 28, 6);
        ctx.fillStyle = color;
        ctx.fillRect(poleX - 14, this.baseY - 6, 28, 2);

        ctx.shadowColor = color;
        ctx.shadowBlur = this.activated ? 16 : 6;
        ctx.fillStyle = color;
        ctx.fillRect(poleX - 2, this.baseY - 64, 4, 58);

        const headY = this.baseY - 72 + Math.sin(this.pulse) * 2.5;
        ctx.beginPath();
        ctx.moveTo(poleX, headY - 9);
        ctx.lineTo(poleX + 9, headY);
        ctx.lineTo(poleX, headY + 9);
        ctx.lineTo(poleX - 9, headY);
        ctx.closePath();
        ctx.fillStyle = this.activated ? "#08ff10" : "rgba(0, 243, 255, 0.35)";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (this.activated) {
            ctx.font = "7px 'Press Start 2P', monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = "#08ff10";
            ctx.fillText("SAVED", poleX, this.baseY - 90);
        }
        ctx.restore();
    }
}

class BouncePad extends RectangleGO {
    constructor(x, y, width = 52, height = 12, power = 880) {
        super(new Vector2(x, y - height / 2), width, height, "#00f3ff");
        this.power = power;
        this.animPhase = 0;
        this.compressTimer = 0;
    }

    Trigger() {
        this.compressTimer = 0.2;
    }

    Update(deltaTime) {
        this.animPhase += deltaTime * 6;
        if (this.compressTimer > 0) this.compressTimer = Math.max(0, this.compressTimer - deltaTime);
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const left = this.position.x - this.width / 2;
        const squash = this.compressTimer > 0 ? 4 : 0;
        const top = this.position.y - this.height / 2 + squash;

        ctx.save();
        ctx.fillStyle = "#0c1524";
        ctx.fillRect(left, top, this.width, this.height - squash * 0.5);

        ctx.fillStyle = "#00ff88";
        ctx.shadowColor = "#00ff88";
        ctx.shadowBlur = 12;
        ctx.fillRect(left, top, this.width, 4);

        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#00ff88";
        ctx.lineWidth = 2;
        for (let i = 0; i < 2; i++) {
            const off = ((this.animPhase * 4 + i * 10) % 20);
            const alpha = Math.max(0, 1 - off / 20);
            ctx.globalAlpha = alpha * 0.85;
            const cy = top - 5 - off;
            ctx.beginPath();
            ctx.moveTo(this.position.x - 10, cy + 5);
            ctx.lineTo(this.position.x, cy);
            ctx.lineTo(this.position.x + 10, cy + 5);
            ctx.stroke();
        }
        ctx.restore();
    }
}

class DataShard extends RectangleGO {
    constructor(x, y) {
        super(new Vector2(x, y), 18, 18, "#00f3ff");
        this.baseY = y;
        this.phase = x * 0.02;
        this.magnetized = false;
    }

    Update(deltaTime) {
        this.phase += deltaTime * 3.8;
        if (!this.magnetized) {
            this.position.y = this.baseY + Math.sin(this.phase) * 4.5;
        }
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const spinWidth = Math.max(3, Math.abs(Math.cos(this.phase * 0.9)) * 8.5);

        ctx.save();
        ctx.translate(this.position.x, this.position.y);
        ctx.shadowColor = "#00f3ff";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(spinWidth, 0);
        ctx.lineTo(0, 10);
        ctx.lineTo(-spinWidth, 0);
        ctx.closePath();
        ctx.fillStyle = "#00f3ff";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
    }
}

const STAGE_FILES = {
    1: "assets/level.json",
    2: "assets/level2.json",
    3: "assets/level3.json"
};

const STAGE_NAMES = {
    1: "NEON SKYLINE",
    2: "CORE OVERDRIVE",
    3: "APEX SINGULARITY"
};

const SECTOR_THEMES_SKYLINE = [
    { label: "SECTOR 01", tint: "rgba(0, 243, 255, 0.04)", ember: "#00f3ff" },
    { label: "SECTOR 02", tint: "rgba(255, 0, 200, 0.055)", ember: "#ff40e0" },
    { label: "SECTOR 03", tint: "rgba(255, 165, 0, 0.055)", ember: "#ffaa00" },
    { label: "FINAL RUN", tint: "rgba(8, 255, 16, 0.05)", ember: "#08ff10" }
];

const SECTOR_THEMES_OVERDRIVE = [
    { label: "CORE 01", tint: "rgba(255, 42, 85, 0.09)", ember: "#ff2a55" },
    { label: "CORE 02", tint: "rgba(255, 100, 0, 0.09)", ember: "#ff7722" },
    { label: "CORE 03", tint: "rgba(180, 0, 255, 0.09)", ember: "#d946ef" },
    { label: "OVERDRIVE", tint: "rgba(255, 42, 85, 0.12)", ember: "#facc15" }
];

const SECTOR_THEMES_SINGULARITY = [
    { label: "APEX 01", tint: "rgba(139, 92, 246, 0.10)", ember: "#c084fc" },
    { label: "APEX 02", tint: "rgba(0, 243, 255, 0.09)", ember: "#00f3ff" },
    { label: "APEX 03", tint: "rgba(244, 63, 94, 0.11)", ember: "#f43f5e" },
    { label: "SINGULARITY", tint: "rgba(168, 85, 247, 0.14)", ember: "#facc15" }
];

const STATE_NAMES = ['idle', 'run', 'jump', 'run_jump'];

class NeonEscape extends Game {
    constructor(renderer) {
        super(renderer);
        this.currentStage = 1;
        this.stageTheme = "skyline";
        this.stageTitle = "NEON SKYLINE";
        this.gameStarted = false;
        this.isPaused = false;
        this.score = 0;
        this.timeElapsed = 0;
        this.enemiesKilled = 0;
        this.shardsCollected = 0;
        this.totalShards = 0;
        this.deaths = 0;
        this.hitsTaken = 0;
        this.currentSector = 0;
        this.goalX = 10300;
        this.activeCheckpoint = { x: 200, y: 370 };
        this.checkpointPercents = [];
        this.boss = null;
        this.bossConfig = null;
        this.lastSlotsFullText = 0;

        // VFX & Feedback
        this.hitStopTimer = 0;
        this.deathTimer = 0;
        this.comboCount = 0;
        this.comboTimer = 0;
        this.shardStreak = 0;
        this.shardStreakTimer = 0;
        this.glitchTimer = 0;
        this.screenFlashColor = "#ffffff";
        this.screenFlashAlpha = 0;
        this.particles = [];
        this.floatingTexts = [];
        this.shockwaves = [];

        // Speedrun Ghost, Splits, Full-Game Run & Public Leaderboard
        this.ghostMode = 'pb'; // 'pb' | 'wr' | 'off'
        this.currentGhostSamples = [];
        this.pbGhostSamples = [];
        this.wrGhostSamples = [];
        this.wrGhostPlayer = "";
        this.ghostSampleTimer = 0;
        this.currentSplits = [];
        this.pbSplits = [];
        this.splitToastTimer = 0;
        this.isFullRun = false;
        this.fullRun = null;
        this.activeLeaderboardBoard = 'stage1';
        this.lbModalOpen = false;
        this._lastFullRunText = "";

        // Cached canvas/DOM references (populated in Start)
        this.ctx = null;
        this.dom = {};
        this._lastScoreText = "";
        this._lastTimeText = "";
        this._lastPctText = "";

        this.ambientStars = Array.from({ length: 42 }, (_, idx) => ({
            x: (idx * 197) % 1600,
            y: (idx * 89) % 440,
            r: (idx % 3 === 0) ? 2 : 1.2,
            alpha: 0.25 + (idx % 4) * 0.14
        }));
        this.ambientEmbers = Array.from({ length: 24 }, (_, idx) => ({
            x: (idx * 131) % 800,
            y: (idx * 73) % 600,
            speedY: 16 + (idx % 5) * 9,
            drift: 8 + (idx % 3) * 6,
            size: 1.5 + (idx % 2)
        }));
        this.rainDrops = Array.from({ length: 62 }, (_, idx) => ({
            x: (idx * 97) % 900,
            y: (idx * 61) % 650,
            len: 14 + (idx % 4) * 7,
            speed: 540 + (idx % 5) * 85
        }));

        this.graphicAssets = {
            playerIdle: { path: "assets/player_idle.png", img: null },
            playerRun: { path: "assets/player_run.png", img: null },
            playerJump: { path: "assets/player_jump.png", img: null },
            playerRunJump: { path: "assets/player_run_jump.png", img: null },
            bgImage: { path: "assets/background.png", img: null },
            bgFar: { path: "assets/bg_far.png", img: null },
            bgMid: { path: "assets/bg_mid.png", img: null },
            enemyWalk: { path: "assets/enemy_walk.png", img: null },
            enemyDrone: { path: "assets/enemy_drone.png", img: null },
            enemyTurret: { path: "assets/enemy_turret.png", img: null },
            enemyCharger: { path: "assets/enemy_charger.png", img: null },
            itemDoubleJump: { path: "assets/double_jump.png", img: null },
            itemGun: { path: "assets/gun.png", img: null },
            itemInvincibility: { path: "assets/invincibility.png", img: null }
        };

        this.muted = false;
        this.audioManager = {
            jump: new Audio("assets/sounds/jump.wav"),
            shoot: new Audio("assets/sounds/shoot.wav"),
            stomp: new Audio("assets/sounds/stomp.wav"),
            powerup: new Audio("assets/sounds/powerup.wav")
        };
        this.sfxBuffers = {};
        this.bgmBuffer = null;
        this.bgmSource = null;
        this.bgmGain = null;
        this.isBgmPlaying = false;
        this.bgmBaseVolume = 0.4;

        try {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            this.LoadAudioBuffer("assets/sounds/music.mp3", (buf) => { this.bgmBuffer = buf; });
            this.LoadAudioBuffer("assets/sounds/jump.wav", (buf) => { this.sfxBuffers.jump = buf; });
            this.LoadAudioBuffer("assets/sounds/shoot.wav", (buf) => { this.sfxBuffers.shoot = buf; });
            this.LoadAudioBuffer("assets/sounds/stomp.wav", (buf) => { this.sfxBuffers.stomp = buf; });
            this.LoadAudioBuffer("assets/sounds/powerup.wav", (buf) => { this.sfxBuffers.powerup = buf; });
        } catch (err) {
            this.audioCtx = null;
        }
        this.audioSynth = (typeof NeonAudioSynth !== 'undefined') ? new NeonAudioSynth(this) : null;
    }

    GetEnemyTimeScale() {
        return (this.player && this.player.activePowerUps && this.player.activePowerUps.overclock) ? 0.42 : 1.0;
    }

    GetSectorThemes() {
        if (this.stageTheme === "singularity") return SECTOR_THEMES_SINGULARITY;
        return this.stageTheme === "overdrive" ? SECTOR_THEMES_OVERDRIVE : SECTOR_THEMES_SKYLINE;
    }

    LoadAudioBuffer(url, onDecoded) {
        if (!this.audioCtx) return;
        fetch(url)
            .then(response => response.arrayBuffer())
            .then(data => this.audioCtx.decodeAudioData(data))
            .then(buffer => onDecoded(buffer))
            .catch(() => {});
    }

    PlaySound(name, baseRate = 1.0) {
        if (this.muted) return;

        const buffer = this.sfxBuffers[name];
        if (this.audioCtx && buffer) {
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
            const src = this.audioCtx.createBufferSource();
            const gain = this.audioCtx.createGain();
            src.buffer = buffer;
            const jitter = name === 'jump' || name === 'shoot' ? (0.94 + Math.random() * 0.14) : 1.0;
            src.playbackRate.value = baseRate * jitter;
            gain.gain.value = name === 'shoot' ? 0.55 : 0.7;
            src.connect(gain);
            gain.connect(this.audioCtx.destination);
            src.start(0);
            return;
        }

        if (this.audioManager[name]) {
            this.audioManager[name].currentTime = 0;
            this.audioManager[name].play().catch(() => {});
        }
    }

    PlaySynth(type, extra = {}) {
        if (this.audioSynth) {
            this.audioSynth.Play(type, extra);
        }
    }

    ToggleMute() {
        this.muted = !this.muted;
        const btn = this.dom.muteBtn || document.getElementById('mute-btn');
        if (btn) {
            btn.innerText = this.muted ? "MUTED" : "SFX ON";
            btn.classList.toggle('muted', this.muted);
        }
        this.SyncBgmGain();
        if (this.audioSynth) this.audioSynth.SyncMute();
    }

    UpdateGhostButtonUI() {
        const btn = this.dom.ghostBtn || document.getElementById('ghost-btn');
        if (!btn) return;
        if (this.ghostMode === 'wr') {
            btn.innerText = "GHOST: WR";
            btn.classList.add('wr');
            btn.classList.remove('off');
        } else if (this.ghostMode === 'off') {
            btn.innerText = "GHOST: OFF";
            btn.classList.add('off');
            btn.classList.remove('wr');
        } else {
            btn.innerText = "GHOST: PB";
            btn.classList.remove('off', 'wr');
        }
    }

    ToggleGhost() {
        this.ghostMode = this.ghostMode === 'pb' ? 'wr' : (this.ghostMode === 'wr' ? 'off' : 'pb');
        this.UpdateGhostButtonUI();
    }

    SetGhostMode(mode) {
        if (mode === 'pb' || mode === 'wr' || mode === 'off') {
            this.ghostMode = mode;
            this.UpdateGhostButtonUI();
        }
    }

    StartFullRun() {
        this.CloseLeaderboard();
        this.isFullRun = true;
        this.fullRun = {
            time: 0, score: 0, shards: 0, totalShards: 0,
            kills: 0, deaths: 0, hits: 0, ghosts: {}
        };
        this.StartGame(1, true);
    }

    SyncPlayingState() {
        const playing = Boolean(this.gameStarted && !this.isPaused && !this.lbModalOpen);
        document.body.classList.toggle('is-playing', playing);
        if (!playing) NeonControls.ResetTouchInputs();
        FitNeonViewport();
    }

    OpenLeaderboard(board = null) {
        const modal = this.dom.lbModal || document.getElementById('leaderboard-modal');
        if (!modal) return;
        this.activeLeaderboardBoard = board || (this.isFullRun ? 'full' : `stage${this.currentStage}`);
        modal.style.display = 'flex';
        this.lbModalOpen = true;
        this.SyncPlayingState();
        this.RenderLeaderboard(this.activeLeaderboardBoard);
    }

    CloseLeaderboard() {
        const modal = this.dom.lbModal || document.getElementById('leaderboard-modal');
        if (modal) modal.style.display = 'none';
        this.lbModalOpen = false;
        this.SyncPlayingState();
    }

    async RenderLeaderboard(board) {
        this.activeLeaderboardBoard = board;
        document.querySelectorAll('.lb-tab').forEach((btn) => {
            btn.classList.toggle('active', btn.getAttribute('data-board') === board);
        });
        const tbody = document.getElementById('lb-table-body');
        const wrText = document.getElementById('lb-wr-text');
        const wrBtn = document.getElementById('lb-race-wr-btn');
        const srcBadge = document.getElementById('lb-source-badge');
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="lb-empty">LOADING...</td></tr>';
        if (wrBtn) wrBtn.disabled = true;

        if (typeof NeonLeaderboard === 'undefined') return;
        const data = await NeonLeaderboard.FetchBoard(board);
        if (this.activeLeaderboardBoard !== board) return;

        if (srcBadge) {
            if (data.source === 'cloud') {
                srcBadge.innerText = "CLOUD LIVE";
                srcBadge.classList.remove('local');
            } else if (data.source === 'local-server') {
                srcBadge.innerText = "LOCAL SERVER";
                srcBadge.classList.remove('local');
            } else {
                srcBadge.innerText = "LOCAL STORAGE";
                srcBadge.classList.add('local');
            }
        }

        const hasWrGhost = Boolean(data.wrGhost && data.wrGhost.samples && (
            board === 'full'
                ? Object.keys(data.wrGhost.samples).length > 0
                : Array.isArray(data.wrGhost.samples) && data.wrGhost.samples.length >= 2
        ));
        if (wrText) {
            if (data.entries.length > 0) {
                const top = data.entries[0];
                wrText.innerText = `WR: ${top.player} · ${Number(top.time).toFixed(2)}s${hasWrGhost ? ' (GHOST READY)' : ''}`;
            } else {
                wrText.innerText = "WR: NO RECORD YET — CLAIM #1!";
            }
        }
        if (wrBtn) {
            wrBtn.disabled = !hasWrGhost;
            wrBtn.onclick = () => {
                this.SetGhostMode('wr');
                this.CloseLeaderboard();
                if (board === 'full') this.StartFullRun();
                else this.StartGame(Number(board.replace('stage', '')) || 1);
            };
        }

        if (tbody) {
            if (!data.entries.length) {
                tbody.innerHTML = '<tr><td colspan="6" class="lb-empty">NO RUNS RECORDED YET</td></tr>';
            } else {
                tbody.innerHTML = data.entries.map((e, i) => `
                    <tr class="${i === 0 ? 'lb-row-1' : ''}">
                        <td>${i + 1}</td>
                        <td>${String(e.player || 'RUNNER').replace(/[<>&]/g, '')}</td>
                        <td>${Number(e.time || 0).toFixed(2)}s</td>
                        <td>${Number(e.score || 0)}</td>
                        <td>${String(e.rank || 'C')}</td>
                        <td>${Number(e.hits || 0)}</td>
                    </tr>
                `).join('');
            }
        }
    }

    async LoadWRGhostForCurrentStage() {
        this.wrGhostSamples = [];
        this.wrGhostPlayer = "";
        if (typeof NeonLeaderboard === 'undefined') return;
        const board = NeonLeaderboard.GetBoardKey(this.currentStage, this.isFullRun);
        const data = await NeonLeaderboard.FetchBoard(board);
        if (!data || !data.wrGhost || !data.wrGhost.samples) return;
        const rawSamples = this.isFullRun
            ? data.wrGhost.samples[String(this.currentStage)]
            : data.wrGhost.samples;
        if (Array.isArray(rawSamples) && rawSamples.length >= 2) {
            this.wrGhostSamples = rawSamples;
            this.wrGhostPlayer = data.wrGhost.player || "WR";
        }
    }

    async SubmitToLeaderboard(board, payload) {
        const badge = document.getElementById('lb-status-badge');
        if (badge) {
            badge.style.display = 'inline-block';
            badge.className = '';
            badge.innerText = 'SAVING...';
        }
        if (typeof NeonLeaderboard === 'undefined') return;
        const res = await NeonLeaderboard.SubmitRun({ board, ...payload });
        if (!badge) return;
        if (res && res.ok) {
            if (res.isNewWR) {
                badge.className = 'wr';
                badge.innerText = '#1 WORLD RECORD!';
            } else if (res.placement) {
                badge.className = '';
                badge.innerText = `RANKED #${res.placement}`;
            } else {
                badge.style.display = 'none';
            }
        } else {
            badge.style.display = 'none';
        }
    }

    SyncBgmGain() {
        if (!this.bgmGain) return;
        const slider = document.getElementById('volume-slider');
        this.bgmBaseVolume = slider ? parseFloat(slider.value) : 0.4;
        const duck = (this.boss && this.boss.active) ? 0.22 : 1.0;
        this.bgmGain.gain.value = this.muted ? 0 : (this.bgmBaseVolume * duck);
    }

    PlayBGM() {
        if (this.isBgmPlaying || !this.bgmBuffer || !this.audioCtx) return;
        if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});

        this.bgmSource = this.audioCtx.createBufferSource();
        this.bgmSource.buffer = this.bgmBuffer;
        this.bgmSource.loop = true;

        this.bgmGain = this.audioCtx.createGain();
        let slider = document.getElementById('volume-slider');
        this.bgmBaseVolume = slider ? parseFloat(slider.value) : 0.4;
        this.bgmGain.gain.value = this.muted ? 0 : this.bgmBaseVolume;

        if (slider) {
            slider.oninput = (e) => {
                this.bgmBaseVolume = parseFloat(e.target.value);
                this.SyncBgmGain();
                if (this.audioSynth) this.audioSynth.SetVolume(this.bgmBaseVolume);
            };
        }

        this.bgmSource.connect(this.bgmGain);
        this.bgmGain.connect(this.audioCtx.destination);
        this.bgmSource.start(0);
        this.isBgmPlaying = true;

        if (this.audioSynth) {
            this.audioSynth.SetVolume(this.bgmBaseVolume);
            this.audioSynth.SetPaused(false);
            if (this.currentStage === 3) {
                this.audioSynth.StartDynamicLayer('singularity');
            } else if (this.currentStage === 2) {
                this.audioSynth.StartDynamicLayer('overdrive');
            } else {
                this.audioSynth.StopDynamicLayer();
            }
        }
    }

    StopBGM() {
        if (this.bgmSource && this.isBgmPlaying) {
            try { this.bgmSource.stop(); } catch (e) {}
            try { this.bgmSource.disconnect(); } catch (e) {}
            this.isBgmPlaying = false;
        }
        if (this.audioSynth) this.audioSynth.StopDynamicLayer();
    }

    SpawnBurst(x, y, color, count = 10, opts = {}) {
        const speed = opts.speed || 220;
        const size = opts.size || 4;
        const gravity = opts.gravity !== undefined ? opts.gravity : 420;
        const lifeBase = opts.life || 0.42;

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const mag = (0.35 + Math.random() * 0.75) * speed;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * mag,
                vy: Math.sin(angle) * mag - 45,
                size: size * (0.65 + Math.random() * 0.65),
                color: color,
                gravity: gravity,
                life: lifeBase * (0.7 + Math.random() * 0.55),
                maxLife: lifeBase
            });
        }
        if (this.particles.length > 240) {
            this.particles.splice(0, this.particles.length - 240);
        }
    }

    SpawnDust(x, y, count = 6, color = "#e0f8ff") {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x + (Math.random() - 0.5) * 18,
                y: y - 2,
                vx: (Math.random() - 0.5) * 90,
                vy: -25 - Math.random() * 55,
                size: 3 + Math.random() * 2.5,
                color: color,
                gravity: 60,
                life: 0.25 + Math.random() * 0.14,
                maxLife: 0.38
            });
        }
    }

    SpawnShockwave(x, y, maxRadius = 90, color = "#00f3ff", duration = 0.34) {
        if (typeof ShockwaveRing !== 'undefined') {
            this.shockwaves.push(new ShockwaveRing(x, y, maxRadius, color, duration));
            if (this.shockwaves.length > 12) this.shockwaves.shift();
        }
    }

    SpawnFloatingText(x, y, text, color = "#ffff00") {
        this.floatingTexts.push({
            x: x,
            y: y,
            text: text,
            color: color,
            life: 0.85,
            maxLife: 0.85
        });
        if (this.floatingTexts.length > 24) this.floatingTexts.shift();
    }

    SpawnEnemyProjectile(x, y, vx, vy) {
        this.gameObjects.push(new EnemyProjectile(x, y, vx, vy));
    }

    SpawnBullet(pos, rotation) {
        this.gameObjects.push(new Bullet(pos, rotation));
    }

    OnPlayerShoot(x, y, facingRight) {
        this.SpawnBurst(x, y, "#00f3ff", 6, { speed: 150, size: 3, gravity: 0, life: 0.18 });
        if (this.camera && this.camera.Shake) this.camera.Shake(0.08, 45, 2.2);
        if (this.player) this.player.velocity.x += facingRight ? -45 : 45;
    }

    ActivateSwitch(targetId, x, y) {
        let count = 0;
        let isBridge = false;
        for (let i = 0; i < this.gameObjects.length; i++) {
            const obj = this.gameObjects[i];
            if (typeof LaserBarrier !== 'undefined' && obj instanceof LaserBarrier && obj.switchId === targetId) {
                obj.Unlock();
                if (obj.mode === "bridge") isBridge = true;
                count++;
            }
        }
        if (count > 0) {
            this.SpawnFloatingText(x, y - 34, isBridge ? "BRIDGE ONLINE!" : "BARRIER DOWN!", "#08ff10");
            this.screenFlashColor = "#08ff10";
            this.screenFlashAlpha = 0.14;
            if (this.camera && this.camera.Shake) this.camera.Shake(0.16, 44, 4);
        }
    }

    OnPlayerSlamLand(x, y) {
        this.PlaySynth('slamImpact');
        this.SpawnShockwave(x, y - 4, 96, "#ff2e88", 0.34);
        this.SpawnBurst(x, y, "#ff2e88", 18, { speed: 240, size: 4 });
        this.SpawnDust(x, y, 10, "#e0f8ff");
        if (this.camera && this.camera.Shake) this.camera.Shake(0.18, 50, 6.5);

        // Shockwave kills nearby enemies, damages boss, and triggers switches
        for (let i = this.gameObjects.length - 1; i >= 0; i--) {
            const obj = this.gameObjects[i];
            const isKillable = (obj instanceof NeonEnemy || obj instanceof HoverDrone || obj instanceof LaserTurret || obj instanceof CyberCharger);
            if (isKillable) {
                if (Math.abs(obj.position.x - x) < 96 && Math.abs(obj.position.y - y) < 58) {
                    const ex = obj.position.x;
                    const ey = obj.position.y;
                    const pts = (obj.killScore || 100) + 50;
                    this.gameObjects.splice(i, 1);
                    this.RegisterEnemyKill(ex, ey, pts, "SLAM!");
                }
            } else if (typeof HackSwitch !== 'undefined' && obj instanceof HackSwitch && !obj.activated) {
                if (Math.hypot(obj.position.x - x, obj.position.y - y) < 88) {
                    obj.Trigger();
                }
            }
        }
        if (this.boss && this.boss.active && !this.boss.defeated) {
            if (Math.hypot(this.boss.position.x - x, this.boss.position.y - y) < 115) {
                this.boss.TakeDamage(3, "SLAM");
            }
        }
    }

    OnBossDefeated() {
        const isApex = (typeof ApexBoss !== 'undefined' && this.boss instanceof ApexBoss);
        const bonus = isApex ? 3000 : 1500;
        const msg = isApex ? "APEX OVERLORD DESTROYED +3000" : "CORE DESTROYED +1500";
        this.AddScore(bonus);
        this.PlaySynth('bossDefeat');
        this.SpawnFloatingText(this.boss.position.x, this.boss.position.y - 30, msg, "#08ff10");
        this.screenFlashColor = "#08ff10";
        this.screenFlashAlpha = 0.35;
        this.glitchTimer = 0.35;
        if (this.dom.bossHud) this.dom.bossHud.style.display = 'none';

        for (let i = 0; i < this.gameObjects.length; i++) {
            const obj = this.gameObjects[i];
            if (obj instanceof NeonPlatform && obj.isGoal) {
                obj.goalLocked = false;
                this.SpawnBurst(obj.position.x, obj.position.y - 40, "#08ff10", 28, { speed: 280, size: 5 });
            }
        }

        this.SyncBgmGain();
        if (this.audioSynth) {
            if (this.currentStage === 3) this.audioSynth.StartDynamicLayer('singularity');
            else if (this.currentStage === 2) this.audioSynth.StartDynamicLayer('overdrive');
        }
    }

    UpdateShieldHUD() {
        const container = this.dom.shieldPips || document.getElementById('shield-pips');
        if (!container || !this.player) return;
        const pips = container.querySelectorAll('.shield-pip');
        pips.forEach((pip, idx) => {
            pip.classList.toggle('filled', idx < this.player.shield);
        });
    }

    UpdateBossHUD() {
        const hud = this.dom.bossHud || document.getElementById('boss-hud');
        if (!hud || !this.boss) return;
        if (!this.boss.active || this.boss.defeated) {
            hud.style.display = 'none';
            return;
        }
        hud.style.display = 'flex';
        const pct = Math.max(0, Math.min(100, (this.boss.hp / this.boss.maxHp) * 100));
        const phaseLevel = this.boss.GetPhaseLevel ? this.boss.GetPhaseLevel() : (this.boss.phase2 ? 2 : 1);
        const phaseLabel = this.boss.GetPhaseLabel ? this.boss.GetPhaseLabel() : (this.boss.phase2 ? "OVERDRIVE" : "PHASE 1");
        if (this.dom.bossFill) {
            this.dom.bossFill.style.width = `${pct.toFixed(1)}%`;
            this.dom.bossFill.classList.toggle('phase2', phaseLevel === 2);
            this.dom.bossFill.classList.toggle('phase3', phaseLevel >= 3);
        }
        if (this.dom.bossNameEl) this.dom.bossNameEl.innerText = this.boss.name;
        if (this.dom.bossPhaseEl) {
            this.dom.bossPhaseEl.innerText = phaseLabel;
            this.dom.bossPhaseEl.classList.toggle('phase2', phaseLevel === 2);
            this.dom.bossPhaseEl.classList.toggle('phase3', phaseLevel >= 3);
        }
    }

    ShowSplitDelta(deltaSec) {
        const el = this.dom.splitEl || document.getElementById('split-delta');
        if (!el) return;
        const sign = deltaSec <= 0 ? "-" : "+";
        el.innerText = `${sign}${Math.abs(deltaSec).toFixed(1)}s`;
        el.className = deltaSec <= 0 ? "ahead" : "behind";
        el.style.display = 'inline-block';
        this.splitToastTimer = 2.4;
    }

    SelectStage(stageNum) {
        this.currentStage = (stageNum === 2 || stageNum === 3) ? stageNum : 1;
        [1, 2, 3].forEach((n) => {
            const btn = document.getElementById(`stage-btn-${n}`);
            if (btn) btn.classList.toggle('selected', this.currentStage === n);
        });
        const startBtn = document.getElementById('start-btn');
        if (startBtn) startBtn.innerText = `PLAY STAGE 0${this.currentStage}`;
    }

    UpdateStageRecordsUI() {
        [1, 2, 3].forEach((stageNum) => {
            const el = document.getElementById(`stage-meta-${stageNum}`);
            if (!el) return;
            try {
                const raw = localStorage.getItem(`neon_escape_s${stageNum}_best`);
                if (raw) {
                    const rec = JSON.parse(raw);
                    el.innerText = `RANK ${rec.rank} · ${rec.time.toFixed(1)}s`;
                } else {
                    el.innerText = "NO RECORD";
                }
            } catch (e) {
                el.innerText = "NO RECORD";
            }
        });
    }

    RenderProgressTicks() {
        const container = document.getElementById('progress-checkpoints');
        if (!container) return;
        container.innerHTML = "";
        this.checkpointPercents.forEach((cp, idx) => {
            const tick = document.createElement('div');
            tick.className = 'progress-tick';
            tick.id = `cp-tick-${idx}`;
            tick.style.left = `${cp.pct}%`;
            container.appendChild(tick);
        });
    }

    UpdateProgressHUD() {
        if (!this.player) return;
        const pct = Math.max(0, Math.min(100, ((this.player.position.x - 200) / Math.max(1, this.goalX - 200)) * 100));
        if (this.dom.progressFill) this.dom.progressFill.style.width = `${pct.toFixed(1)}%`;
        const pctText = `${Math.round(pct)}%`;
        if (this.dom.progressPct && pctText !== this._lastPctText) {
            this._lastPctText = pctText;
            this.dom.progressPct.innerText = pctText;
        }

        const themes = this.GetSectorThemes();
        const theme = themes[this.currentSector] || themes[0];
        if (this.dom.sectorEl) {
            this.dom.sectorEl.innerText = theme.label;
            this.dom.sectorEl.style.color = theme.ember;
        }

        if (this.dom.dashFill) {
            const ready = this.player.dashReadyPct;
            this.dom.dashFill.style.width = `${Math.round(ready * 100)}%`;
            this.dom.dashFill.style.background = ready >= 1 ? "#00f3ff" : "#ff2e88";
        }
    }

    Start() {
        super.Start();
        const canvasEl = document.getElementById('myCanvas');
        this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
        this.dom = {
            mainMenu: document.getElementById('main-menu'),
            winMenu: document.getElementById('win-menu'),
            pauseMenu: document.getElementById('pause-menu'),
            gameUI: document.getElementById('game-ui'),
            invUI: document.getElementById('inventory-ui'),
            timeEl: document.getElementById('time-val'),
            scoreEl: document.getElementById('score-val'),
            progressFill: document.getElementById('progress-fill'),
            progressPct: document.getElementById('progress-pct'),
            sectorEl: document.getElementById('sector-label'),
            dashFill: document.getElementById('dash-fill'),
            comboEl: document.getElementById('combo-badge'),
            muteBtn: document.getElementById('mute-btn'),
            ghostBtn: document.getElementById('ghost-btn'),
            shieldPips: document.getElementById('shield-pips'),
            splitEl: document.getElementById('split-delta'),
            fullRunPill: document.getElementById('full-run-pill'),
            lbModal: document.getElementById('leaderboard-modal'),
            handleInput: document.getElementById('player-name-input'),
            bossHud: document.getElementById('boss-hud'),
            bossFill: document.getElementById('boss-hp-fill'),
            bossNameEl: document.getElementById('boss-name'),
            bossPhaseEl: document.getElementById('boss-phase')
        };

        if (this.dom.invUI) this.dom.invUI.style.display = 'none';
        if (this.dom.bossHud) this.dom.bossHud.style.display = 'none';

        const b1 = document.getElementById('stage-btn-1');
        if (b1) b1.onclick = () => this.SelectStage(1);
        const b2 = document.getElementById('stage-btn-2');
        if (b2) b2.onclick = () => this.SelectStage(2);
        const b3 = document.getElementById('stage-btn-3');
        if (b3) b3.onclick = () => this.SelectStage(3);

        const startBtn = document.getElementById('start-btn');
        if (startBtn) startBtn.onclick = () => this.StartGame(this.currentStage);

        const fullRunBtn = document.getElementById('full-run-btn');
        if (fullRunBtn) fullRunBtn.onclick = () => this.StartFullRun();

        const lbBtn = document.getElementById('leaderboard-btn');
        if (lbBtn) lbBtn.onclick = () => this.OpenLeaderboard();

        const winLbBtn = document.getElementById('win-lb-btn');
        if (winLbBtn) winLbBtn.onclick = () => this.OpenLeaderboard(this.isFullRun ? 'full' : `stage${this.currentStage}`);

        const lbCloseBtn = document.getElementById('lb-close-btn');
        if (lbCloseBtn) lbCloseBtn.onclick = () => this.CloseLeaderboard();

        document.querySelectorAll('.lb-tab').forEach((tab) => {
            tab.onclick = () => this.RenderLeaderboard(tab.getAttribute('data-board'));
        });

        if (this.dom.handleInput && typeof NeonLeaderboard !== 'undefined') {
            this.dom.handleInput.value = NeonLeaderboard.GetPlayerHandle();
            this.dom.handleInput.addEventListener('keydown', (e) => e.stopPropagation());
            this.dom.handleInput.addEventListener('keyup', (e) => e.stopPropagation());
            this.dom.handleInput.addEventListener('input', () => {
                NeonLeaderboard.SetPlayerHandle(this.dom.handleInput.value);
            });
            this.dom.handleInput.addEventListener('blur', () => {
                this.dom.handleInput.value = NeonLeaderboard.SetPlayerHandle(this.dom.handleInput.value);
            });
        }

        const ghostBtn = this.dom.ghostBtn;
        if (ghostBtn) ghostBtn.onclick = () => this.ToggleGhost();
        this.UpdateGhostButtonUI();

        const restartBtn = document.getElementById('restart-btn');
        if (restartBtn) restartBtn.onclick = () => this.isFullRun ? this.StartFullRun() : this.StartGame(this.currentStage);

        const nextStageBtn = document.getElementById('next-stage-btn');
        if (nextStageBtn) nextStageBtn.onclick = () => this.StartGame(Math.min(3, this.currentStage + 1), this.isFullRun);

        const winMenuBtn = document.getElementById('win-menu-btn');
        if (winMenuBtn) winMenuBtn.onclick = () => this.QuitGame();

        const resumeBtn = document.getElementById('resume-btn');
        if (resumeBtn) resumeBtn.onclick = () => this.ResumeGame();

        const pauseRestartBtn = document.getElementById('pause-restart-btn');
        if (pauseRestartBtn) pauseRestartBtn.onclick = () => this.StartGame(this.currentStage);

        const quitBtn = document.getElementById('quit-btn');
        if (quitBtn) quitBtn.onclick = () => this.QuitGame();

        if (this.dom.muteBtn) this.dom.muteBtn.onclick = () => this.ToggleMute();
        const hudPauseBtn = document.getElementById('hud-pause-btn');
        if (hudPauseBtn) hudPauseBtn.onclick = () => this.TogglePause();

        NeonControls.WireTouchUI();
        this.SyncPlayingState();
        this.SelectStage(1);
        this.UpdateStageRecordsUI();
    }

    CreatePowerUpObject(p) {
        let loadedImg = null;
        if (p.type === 'doubleJump') loadedImg = this.graphicAssets.itemDoubleJump.img;
        if (p.type === 'gun') loadedImg = this.graphicAssets.itemGun.img;
        if (p.type === 'invincibility') loadedImg = this.graphicAssets.itemInvincibility.img;
        return new PowerUp(p.x, p.y, p.type, loadedImg);
    }

    async StartGame(stageNum = this.currentStage, keepFullRun = false) {
        if (!keepFullRun) {
            this.isFullRun = false;
            this.fullRun = null;
        }
        this.currentStage = (stageNum === 2 || stageNum === 3) ? stageNum : 1;
        this.SelectStage(this.currentStage);

        if (this.dom.mainMenu) this.dom.mainMenu.style.display = 'none';
        if (this.dom.winMenu) this.dom.winMenu.style.display = 'none';
        if (this.dom.pauseMenu) this.dom.pauseMenu.style.display = 'none';
        if (this.dom.lbModal) this.dom.lbModal.style.display = 'none';
        this.lbModalOpen = false;
        this.SyncPlayingState();
        if (this.dom.gameUI) this.dom.gameUI.style.display = 'grid';
        if (this.dom.invUI) this.dom.invUI.style.display = 'flex';
        if (this.dom.bossHud) this.dom.bossHud.style.display = 'none';
        if (this.dom.splitEl) this.dom.splitEl.style.display = 'none';
        if (this.dom.fullRunPill) {
            this.dom.fullRunPill.style.display = this.isFullRun ? 'inline-block' : 'none';
            this._lastFullRunText = "";
        }

        this.score = 0;
        this.timeElapsed = 0;
        this.enemiesKilled = 0;
        this.shardsCollected = 0;
        this.totalShards = 0;
        this.deaths = 0;
        this.hitsTaken = 0;
        this.currentSector = 0;
        this.isPaused = false;
        this.hitStopTimer = 0;
        this.deathTimer = 0;
        this.comboCount = 0;
        this.comboTimer = 0;
        this.shardStreak = 0;
        this.shardStreakTimer = 0;
        this.glitchTimer = 0;
        this.screenFlashAlpha = 0;
        this.splitToastTimer = 0;
        this.boss = null;
        this.bossConfig = null;
        this.activeCheckpoint = { x: 200, y: 370 };
        this.particles = [];
        this.floatingTexts = [];
        this.shockwaves = [];
        this.checkpointPercents = [];
        this.currentGhostSamples = [];
        this.ghostSampleTimer = 0;
        this.currentSplits = [];
        this._lastScoreText = "0";
        this._lastTimeText = "0.0";
        this._lastPctText = "0%";

        try {
            const gRaw = localStorage.getItem(`neon_escape_s${this.currentStage}_ghost`);
            this.pbGhostSamples = gRaw ? JSON.parse(gRaw) : [];
        } catch (e) { this.pbGhostSamples = []; }
        try {
            const sRaw = localStorage.getItem(`neon_escape_s${this.currentStage}_splits`);
            this.pbSplits = sRaw ? JSON.parse(sRaw) : [];
        } catch (e) { this.pbSplits = []; }
        this.wrGhostSamples = [];
        this.wrGhostPlayer = "";
        if (this.ghostMode === 'wr') {
            this.LoadWRGhostForCurrentStage();
        }

        if (this.dom.scoreEl) this.dom.scoreEl.innerText = "0";
        if (this.dom.timeEl) this.dom.timeEl.innerText = "0.0";
        if (this.dom.comboEl) this.dom.comboEl.style.display = 'none';

        this.gameObjects = [];

        try {
            const url = STAGE_FILES[this.currentStage] || STAGE_FILES[1];
            const response = await fetch(url);
            const data = await response.json();

            this.stageTheme = data.theme || (this.currentStage === 2 ? "overdrive" : "skyline");
            this.stageTitle = data.title || STAGE_NAMES[this.currentStage];

            // Background decorative signs first (behind player)
            if (data.signs) {
                data.signs.forEach(s => {
                    this.gameObjects.push(new NeonSign(s.x, s.y, s.text, s.color, s.arrow));
                });
            }

            if (data.gravityZones) {
                data.gravityZones.forEach(g => {
                    this.gameObjects.push(new GravityZone(g.x, g.y, g.width, g.height, g.gravityScale));
                });
            }

            if (data.platforms) {
                data.platforms.forEach(p => {
                    if (p.isGoal) this.goalX = p.x;
                    this.gameObjects.push(new NeonPlatform(
                        p.x, p.y, p.width, p.height, p.color,
                        p.isGoal, p.moveX, p.moveY, p.speed,
                        p.isCrumble, p.isWall, p.goalLocked
                    ));
                });
            }

            if (data.barriers) {
                data.barriers.forEach(b => {
                    this.gameObjects.push(new LaserBarrier(b.x, b.y, b.width, b.height, b.switchId, b.mode || "barrier"));
                });
            }

            if (data.switches) {
                data.switches.forEach(sw => {
                    this.gameObjects.push(new HackSwitch(sw.x, sw.y, sw.targetId, sw.label));
                });
            }

            if (data.checkpoints) {
                data.checkpoints.forEach((cp, idx) => {
                    const beacon = new CheckpointBeacon(cp.x, cp.y, cp.sector !== undefined ? cp.sector : idx + 1, cp.label);
                    beacon.tickIndex = idx;
                    this.gameObjects.push(beacon);
                    const pct = Math.max(0, Math.min(100, ((cp.x - 200) / Math.max(1, this.goalX - 200)) * 100));
                    this.checkpointPercents.push({ x: cp.x, pct });
                });
            }
            this.RenderProgressTicks();

            if (data.bouncePads) {
                data.bouncePads.forEach(b => {
                    this.gameObjects.push(new BouncePad(b.x, b.y, b.width, b.height, b.power));
                });
            }

            if (data.speedPads) {
                data.speedPads.forEach(sp => {
                    this.gameObjects.push(new SpeedPad(sp.x, sp.y, sp.width, sp.height, sp.dir, sp.boostSpeed));
                });
            }

            if (data.sawblades) {
                data.sawblades.forEach(sb => {
                    this.gameObjects.push(new Sawblade(sb.x, sb.y, sb.radius, sb.moveX, sb.moveY, sb.speed, sb.phase));
                });
            }

            if (data.shards) {
                this.totalShards = data.shards.length;
                data.shards.forEach(s => {
                    this.gameObjects.push(new DataShard(s.x, s.y));
                });
            }

            if (data.enemies) {
                data.enemies.forEach(e => {
                    this.gameObjects.push(new NeonEnemy(e.x, e.y, e.patrolWidth, e.speed, this.graphicAssets.enemyWalk.img));
                });
            }

            if (data.drones) {
                data.drones.forEach(d => {
                    this.gameObjects.push(new HoverDrone(d.x, d.y, d.patrolWidth, d.speed, this.graphicAssets.enemyDrone.img));
                });
            }

            if (data.turrets) {
                data.turrets.forEach(t => {
                    this.gameObjects.push(new LaserTurret(t.x, t.y, t.dir, t.beamLength, t.cycleOffset || 0, this.graphicAssets.enemyTurret.img));
                });
            }

            if (data.chargers) {
                data.chargers.forEach(c => {
                    this.gameObjects.push(new CyberCharger(c.x, c.y, c.patrolWidth, c.speed, this.graphicAssets.enemyCharger.img));
                });
            }

            if (data.powerups) {
                data.powerups.forEach(p => {
                    this.gameObjects.push(this.CreatePowerUpObject(p));
                });
            }

            if (data.boss) {
                this.bossConfig = data.boss;
                this.boss = (data.boss.type === "apex" && typeof ApexBoss !== 'undefined')
                    ? new ApexBoss(data.boss)
                    : new CoreBoss(data.boss);
                this.gameObjects.push(this.boss);
            }

            this.player = new Player(
                new Vector2(this.activeCheckpoint.x, this.activeCheckpoint.y),
                this.graphicAssets.playerIdle.img,
                this.graphicAssets.playerRun.img,
                this.graphicAssets.playerJump.img,
                this.graphicAssets.playerRunJump.img
            );
            this.gameObjects.push(this.player);

            const maxCamX = this.bossConfig ? this.bossConfig.arenaMinX : (this.goalX - 200);
            this.camera = new NeonCamera(new Vector2(400, 300), this.player, -60, maxCamX, -180, 120, 6.5);
            this.camera.Start();

            this.gameStarted = true;
            this.SyncPlayingState();
            this.player.ClearInventory();
            this.UpdateShieldHUD();
            this.UpdateProgressHUD();

            this.StopBGM();
            this.PlayBGM();
        } catch (e) {
            console.error("Failed to load JSON", e);
        }
    }

    DamagePlayer(sourceX) {
        if (!this.player || this.deathTimer > 0) return;
        if (this.player.spawnInvulnTimer > 0 || this.player.activePowerUps.invincibility) return;

        this.hitsTaken++;
        this.player.shield = Math.max(0, this.player.shield - 1);
        this.UpdateShieldHUD();

        if (this.player.shield <= 0) {
            this.TriggerPlayerDeath();
            return;
        }

        // Non-lethal shield hit feedback + knockback + i-frames
        const dir = (this.player.position.x >= sourceX) ? 1 : -1;
        this.player.CancelSlam();
        this.player.dashTimer = 0;
        this.player.velocity.Set(dir * 240, -290);
        this.player.knockbackTimer = 0.2;
        this.player.spawnInvulnTimer = 1.15;
        this.player.hitFlashTimer = 0.25;
        this.hitStopTimer = 0.055;
        this.glitchTimer = 0.22;
        this.screenFlashColor = "#ff2a55";
        this.screenFlashAlpha = 0.28;

        this.PlaySynth('shieldHit');
        this.SpawnShockwave(this.player.position.x, this.player.position.y, 70, "#ff2a55", 0.3);
        this.SpawnBurst(this.player.position.x, this.player.position.y, "#00f3ff", 14, { speed: 220, size: 4 });
        this.SpawnFloatingText(this.player.position.x, this.player.position.y - 30, "SHIELD HIT!", "#ff6b93");
        if (this.camera && this.camera.Shake) this.camera.Shake(0.22, 48, 7);
    }

    TriggerPlayerDeath(fromPit = false) {
        if (this.deathTimer > 0 || !this.player) return;
        this.deaths++;
        this.deathTimer = 0.45;
        this.comboCount = 0;
        this.comboTimer = 0;
        if (this.dom.comboEl) this.dom.comboEl.style.display = 'none';

        const burstX = this.player.position.x;
        const burstY = (fromPit && this.camera) ? (this.camera.position.y + 590) : this.player.position.y;

        this.player.hidden = true;
        this.player.CancelSlam();
        this.player.velocity.Set(0, 0);
        this.glitchTimer = 0.28;
        this.screenFlashColor = "#ff00ff";
        this.screenFlashAlpha = 0.32;
        this.SpawnBurst(burstX, burstY, "#ff00ff", 24, { speed: 290, size: 5 });
        this.SpawnBurst(burstX, burstY, "#00f3ff", 14, { speed: 240, size: 4 });
        this.PlaySynth('death');
        if (this.camera && this.camera.Shake) this.camera.Shake(0.32, 48, 8);
    }

    RespawnAtCheckpoint() {
        if (!this.player) return;
        for (let i = 0; i < this.gameObjects.length; i++) {
            const obj = this.gameObjects[i];
            if (obj instanceof NeonPlatform && obj.isCrumble) obj.ResetCrumble();
            if (obj instanceof EnemyProjectile) {
                this.gameObjects.splice(i, 1);
                i--;
            }
        }

        // Reset Stage 2 Boss cleanly if player died before defeating it
        if (this.boss && !this.boss.defeated) {
            this.boss.Reset();
            if (this.camera) this.camera.Unlock();
            if (this.dom.bossHud) this.dom.bossHud.style.display = 'none';
            this.SyncBgmGain();
            if (this.audioSynth) {
                if (this.currentStage === 3) this.audioSynth.StartDynamicLayer('singularity');
                else if (this.currentStage === 2) this.audioSynth.StartDynamicLayer('overdrive');
            }
        }

        this.player.position.Set(this.activeCheckpoint.x, this.activeCheckpoint.y);
        this.player.velocity.Set(0, 0);
        this.player.isGrounded = false;
        this.player.wasGrounded = false;
        this.player.hasDoubleJumped = false;
        this.player.dashTimer = 0;
        this.player.CancelSlam();
        this.player.ResetDash();
        this.player.shield = this.player.maxShield;
        this.player.hidden = false;
        this.player.spawnInvulnTimer = 1.2;
        this.player.afterimages = [];
        this.UpdateShieldHUD();
        this.SpawnBurst(this.player.position.x, this.player.position.y, "#00f3ff", 16, { speed: 180 });
    }

    TogglePause() {
        this.isPaused = !this.isPaused;
        if (this.dom.pauseMenu) this.dom.pauseMenu.style.display = this.isPaused ? 'flex' : 'none';
        if (this.bgmSource) this.bgmSource.playbackRate.value = this.isPaused ? 0.5 : 1.0;
        if (this.audioSynth) this.audioSynth.SetPaused(this.isPaused);
        this.SyncPlayingState();
    }

    ResumeGame() {
        this.isPaused = false;
        if (this.dom.pauseMenu) this.dom.pauseMenu.style.display = 'none';
        if (this.bgmSource) this.bgmSource.playbackRate.value = 1.0;
        if (this.audioSynth) this.audioSynth.SetPaused(false);
        this.SyncPlayingState();
    }

    QuitGame() {
        this.gameStarted = false;
        this.isPaused = false;
        if (this.dom.pauseMenu) this.dom.pauseMenu.style.display = 'none';
        if (this.dom.winMenu) this.dom.winMenu.style.display = 'none';
        if (this.dom.gameUI) this.dom.gameUI.style.display = 'none';
        if (this.dom.invUI) this.dom.invUI.style.display = 'none';
        if (this.dom.bossHud) this.dom.bossHud.style.display = 'none';
        if (this.dom.mainMenu) this.dom.mainMenu.style.display = 'flex';
        this.SyncPlayingState();
        this.UpdateStageRecordsUI();
        this.StopBGM();
    }

    AddScore(points) {
        this.score += points;
        const s = String(this.score);
        if (this.dom.scoreEl && s !== this._lastScoreText) {
            this._lastScoreText = s;
            this.dom.scoreEl.innerText = s;
        }
    }

    RegisterEnemyKill(enemyX, enemyY, basePoints = 100, tag = "") {
        this.enemiesKilled++;
        this.comboCount = this.comboTimer > 0 ? this.comboCount + 1 : 1;
        this.comboTimer = 3.5;

        const pts = basePoints * this.comboCount;
        this.AddScore(pts);
        if (tag === "DASH!") {
            this.PlaySynth('dashStrike', { combo: this.comboCount });
        } else {
            const comboRate = 1.0 + Math.min(0.42, (this.comboCount - 1) * 0.08);
            this.PlaySound('stomp', comboRate);
        }
        this.hitStopTimer = 0.04;

        this.SpawnBurst(enemyX, enemyY, "#ff2a55", 16, { speed: 250, size: 4.5 });
        this.SpawnBurst(enemyX, enemyY, "#ffff00", 8, { speed: 180, size: 3 });

        const prefix = tag ? `${tag} ` : "";
        const label = this.comboCount > 1 ? `${prefix}+${pts} (${this.comboCount}x!)` : `${prefix}+${pts}`;
        this.SpawnFloatingText(enemyX, enemyY - 18, label, this.comboCount > 1 ? "#ffff00" : "#ff66cc");

        if (this.dom.comboEl) {
            if (this.comboCount > 1) {
                this.dom.comboEl.innerText = `${this.comboCount}x`;
                this.dom.comboEl.style.display = 'inline-block';
            } else {
                this.dom.comboEl.style.display = 'none';
            }
        }
        if (this.camera && this.camera.Shake) this.camera.Shake(0.14, 48, 4.5);
    }

    ComputeRank(finalScore, deaths, hitsTaken) {
        const effective = finalScore - deaths * 300 - hitsTaken * 80;
        if (this.currentStage === 3) {
            if (effective >= 7500 && deaths <= 2) return "S";
            if (effective >= 5500) return "A";
            if (effective >= 3600) return "B";
            return "C";
        }
        if (effective >= 5200 && deaths <= 1) return "S";
        if (effective >= 3800) return "A";
        if (effective >= 2400) return "B";
        return "C";
    }

    WinGame() {
        this.gameStarted = false;
        this.SyncPlayingState();
        if (this.dom.gameUI) this.dom.gameUI.style.display = 'none';
        if (this.dom.invUI) this.dom.invUI.style.display = 'none';
        if (this.dom.bossHud) this.dom.bossHud.style.display = 'none';

        let timeBonus = Math.max(0, Math.floor(5000 - (this.timeElapsed * 48)));
        this.AddScore(timeBonus);

        const rank = this.ComputeRank(this.score, this.deaths, this.hitsTaken);
        const rankEl = document.getElementById('rank-badge');
        if (rankEl) {
            rankEl.innerText = rank;
            rankEl.className = `rank-${rank.toLowerCase()}`;
        }

        const winTitleEl = document.getElementById('win-title-text');
        const stageNameEl = document.getElementById('win-stage-name');
        const nextBtn = document.getElementById('next-stage-btn');
        const lbBadge = document.getElementById('lb-status-badge');
        if (lbBadge) lbBadge.style.display = 'none';

        let isNewRecord = false;
        try {
            const key = `neon_escape_s${this.currentStage}_best`;
            const raw = localStorage.getItem(key);
            const prev = raw ? JSON.parse(raw) : null;
            const isFaster = !prev || this.timeElapsed < prev.time;
            if (!prev || this.score > prev.score || isFaster) {
                isNewRecord = true;
                localStorage.setItem(key, JSON.stringify({
                    score: Math.max(this.score, prev ? prev.score : 0),
                    time: Math.min(this.timeElapsed, prev ? prev.time : 99999),
                    rank: prev && prev.score > this.score ? prev.rank : rank
                }));
            }
            if (isFaster || !this.pbGhostSamples || this.pbGhostSamples.length === 0) {
                localStorage.setItem(`neon_escape_s${this.currentStage}_ghost`, JSON.stringify(this.currentGhostSamples));
                localStorage.setItem(`neon_escape_s${this.currentStage}_splits`, JSON.stringify(this.currentSplits));
            }
        } catch (e) {}

        const recordBadge = document.getElementById('record-badge');
        if (recordBadge) recordBadge.style.display = isNewRecord ? 'inline-block' : 'none';

        const playerHandle = (typeof NeonLeaderboard !== 'undefined') ? NeonLeaderboard.GetPlayerHandle() : 'RUNNER';

        if (this.isFullRun && this.fullRun) {
            this.fullRun.time += this.timeElapsed;
            this.fullRun.score += this.score;
            this.fullRun.shards += this.shardsCollected;
            this.fullRun.totalShards += this.totalShards;
            this.fullRun.kills += this.enemiesKilled;
            this.fullRun.deaths += this.deaths;
            this.fullRun.hits += this.hitsTaken;
            this.fullRun.ghosts[String(this.currentStage)] = this.currentGhostSamples.slice(0, 2000);

            if (this.currentStage < 3) {
                if (winTitleEl) winTitleEl.innerText = `STAGE 0${this.currentStage} CLEAR!`;
                if (stageNameEl) stageNameEl.innerText = `FULL RUN · ${this.fullRun.time.toFixed(1)}s TOTAL`;
                if (nextBtn) nextBtn.style.display = 'inline-block';
                const bossLine = this.currentStage >= 2 ? `&nbsp;·&nbsp; BOSS: <span style="color:#08ff10">DEFEATED</span>` : "";
                document.getElementById('final-stats').innerHTML = `
                    STAGE TIME: <span style="color:#fff">${this.timeElapsed.toFixed(1)}s</span>
                    &nbsp;·&nbsp; FULL: <span style="color:#facc15">${this.fullRun.time.toFixed(1)}s</span><br>
                    SHARDS: <span style="color:#00f3ff">${this.shardsCollected}/${this.totalShards}</span>
                    &nbsp;·&nbsp; KILLS: <span style="color:#ff00ff">${this.enemiesKilled}</span><br>
                    HITS: <span style="color:#ffaa00">${this.hitsTaken}</span>
                    &nbsp;·&nbsp; RESPAWNS: <span style="color:#ff6b93">${this.deaths}</span>${bossLine}<br><br>
                    FULL SCORE: <span style="color:#ffff00">${this.fullRun.score}</span>
                `;
            } else {
                const fullRank = this.ComputeRank(Math.round(this.fullRun.score / 2.2), this.fullRun.deaths, this.fullRun.hits);
                if (rankEl) {
                    rankEl.innerText = fullRank;
                    rankEl.className = `rank-${fullRank.toLowerCase()}`;
                }
                if (winTitleEl) winTitleEl.innerText = "FULL RUN CLEAR!";
                if (stageNameEl) stageNameEl.innerText = "ALL 3 STAGES COMPLETE";
                if (nextBtn) nextBtn.style.display = 'none';
                document.getElementById('final-stats').innerHTML = `
                    TOTAL TIME: <span style="color:#facc15">${this.fullRun.time.toFixed(2)}s</span><br>
                    SHARDS: <span style="color:#00f3ff">${this.fullRun.shards}/${this.fullRun.totalShards}</span>
                    &nbsp;·&nbsp; KILLS: <span style="color:#ff00ff">${this.fullRun.kills}</span><br>
                    HITS: <span style="color:#ffaa00">${this.fullRun.hits}</span>
                    &nbsp;·&nbsp; RESPAWNS: <span style="color:#ff6b93">${this.fullRun.deaths}</span><br><br>
                    TOTAL SCORE: <span style="color:#ffff00">${this.fullRun.score}</span>
                `;
                this.SubmitToLeaderboard('full', {
                    player: playerHandle,
                    time: this.fullRun.time,
                    score: this.fullRun.score,
                    rank: fullRank,
                    deaths: this.fullRun.deaths,
                    hits: this.fullRun.hits,
                    shards: this.fullRun.shards,
                    ghostSamples: this.fullRun.ghosts
                });
            }
        } else {
            if (winTitleEl) winTitleEl.innerText = this.currentStage === 3 ? "CAMPAIGN CLEAR!" : "STAGE CLEAR!";
            if (stageNameEl) stageNameEl.innerText = this.stageTitle;
            if (nextBtn) nextBtn.style.display = this.currentStage < 3 ? 'inline-block' : 'none';
            const bossLine = this.currentStage >= 2 ? `&nbsp;·&nbsp; BOSS: <span style="color:#08ff10">DEFEATED</span>` : "";
            document.getElementById('final-stats').innerHTML = `
                TIME: <span style="color:#fff">${this.timeElapsed.toFixed(1)}s</span>
                &nbsp;·&nbsp; BONUS: <span style="color:#00f3ff">+${timeBonus}</span><br>
                SHARDS: <span style="color:#00f3ff">${this.shardsCollected}/${this.totalShards}</span>
                &nbsp;·&nbsp; KILLS: <span style="color:#ff00ff">${this.enemiesKilled}</span><br>
                HITS: <span style="color:#ffaa00">${this.hitsTaken}</span>
                &nbsp;·&nbsp; RESPAWNS: <span style="color:#ff6b93">${this.deaths}</span>${bossLine}<br><br>
                FINAL SCORE: <span style="color:#ffff00">${this.score}</span>
            `;
            this.SubmitToLeaderboard(`stage${this.currentStage}`, {
                player: playerHandle,
                time: this.timeElapsed,
                score: this.score,
                rank,
                deaths: this.deaths,
                hits: this.hitsTaken,
                shards: this.shardsCollected,
                ghostSamples: this.currentGhostSamples.slice(0, 3000)
            });
        }

        if (this.dom.winMenu) this.dom.winMenu.style.display = 'flex';
        this.StopBGM();
        this.PlaySynth('winFanfare');
    }

    UpdateVFX(dt) {
        if (this.glitchTimer > 0) this.glitchTimer = Math.max(0, this.glitchTimer - dt);
        if (this.screenFlashAlpha > 0) this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - dt * 1.45);
        if (this.splitToastTimer > 0) {
            this.splitToastTimer -= dt;
            if (this.splitToastTimer <= 0 && this.dom.splitEl) {
                this.dom.splitEl.style.display = 'none';
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }
            p.vy += p.gravity * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        }

        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            if (!this.shockwaves[i].Update(dt)) this.shockwaves.splice(i, 1);
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.life -= dt;
            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
                continue;
            }
            ft.y -= 42 * dt;
        }

        for (let i = 0; i < this.ambientEmbers.length; i++) {
            const e = this.ambientEmbers[i];
            e.y -= e.speedY * dt;
            e.x += Math.sin(totalTime * 0.8 + i) * e.drift * dt;
            if (e.y < -10) {
                e.y = 610;
                e.x = (e.x + 173) % 800;
            }
        }

        if (this.currentSector >= 1 || this.stageTheme === "overdrive" || this.stageTheme === "singularity") {
            const rainScale = this.GetEnemyTimeScale();
            for (let i = 0; i < this.rainDrops.length; i++) {
                const r = this.rainDrops[i];
                r.y += r.speed * dt * rainScale;
                r.x -= r.speed * 0.2 * dt * rainScale;
                if (r.y > 620) {
                    r.y = -24;
                    r.x = (r.x + 211) % 900;
                }
                if (r.x < -30) r.x = 870;
            }
        }
    }

    Update(deltaTime) {
        const dt = Math.min(deltaTime, 0.05);
        NeonControls.Poll();

        if (this.lbModalOpen) {
            if (NeonControls.IsPauseDown()) this.CloseLeaderboard();
            this.UpdateVFX(dt);
            NeonControls.PostFrame();
            return;
        }

        const isTypingHandle = document.activeElement && document.activeElement.id === 'player-name-input';
        if (isTypingHandle) {
            this.UpdateVFX(dt);
            NeonControls.PostFrame();
            return;
        }

        if (Input.IsKeyDown(KEY_M)) this.ToggleMute();

        if (!this.gameStarted) {
            const onMenu = this.dom.mainMenu && this.dom.mainMenu.style.display !== 'none';
            const onWin = this.dom.winMenu && this.dom.winMenu.style.display !== 'none';
            if ((onMenu || onWin) && NeonControls.IsConfirmDown()) {
                if (onWin && this.currentStage < 3) this.StartGame(this.currentStage + 1, this.isFullRun);
                else if (this.isFullRun && onWin) this.StartFullRun();
                else this.StartGame(this.currentStage);
                NeonControls.PostFrame();
                return;
            }
            this.UpdateVFX(dt);
            NeonControls.PostFrame();
            return;
        }

        if (NeonControls.IsPauseDown()) this.TogglePause();
        if (Input.IsKeyDown(KEY_R)) {
            if (this.isFullRun) this.StartFullRun();
            else this.StartGame(this.currentStage);
            NeonControls.PostFrame();
            return;
        }

        if (this.isPaused) {
            NeonControls.PostFrame();
            return;
        }

        this.UpdateVFX(dt);

        if (this.hitStopTimer > 0) {
            this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
            NeonControls.PostFrame();
            return;
        }

        if (this.deathTimer > 0) {
            this.deathTimer -= dt;
            if (this.camera) this.camera.Update(dt);
            if (this.deathTimer <= 0) this.RespawnAtCheckpoint();
            NeonControls.PostFrame();
            return;
        }

        if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.comboCount = 0;
                if (this.dom.comboEl) this.dom.comboEl.style.display = 'none';
            }
        }
        if (this.shardStreakTimer > 0) {
            this.shardStreakTimer -= dt;
            if (this.shardStreakTimer <= 0) this.shardStreak = 0;
        }

        const wasGrounded = this.player ? this.player.isGrounded : false;
        super.Update(dt);

        this.timeElapsed += dt;
        const timeText = this.timeElapsed.toFixed(1);
        if (this.dom.timeEl && timeText !== this._lastTimeText) {
            this._lastTimeText = timeText;
            this.dom.timeEl.innerText = timeText;
        }
        if (this.isFullRun && this.fullRun && this.dom.fullRunPill) {
            const fullText = `FULL ${(this.fullRun.time + this.timeElapsed).toFixed(1)}s`;
            if (fullText !== this._lastFullRunText) {
                this._lastFullRunText = fullText;
                this.dom.fullRunPill.innerText = fullText;
            }
        }

        // Speedrun Ghost sampling every 0.07s (capped at 4000 entries)
        this.ghostSampleTimer += dt;
        if (this.ghostSampleTimer >= 0.07 && this.player && !this.player.hidden && this.currentGhostSamples.length < 4000) {
            this.ghostSampleTimer = 0;
            const sIdx = Math.max(0, STATE_NAMES.indexOf(this.player.currentState));
            this.currentGhostSamples.push([
                +(this.timeElapsed.toFixed(2)),
                Math.round(this.player.position.x),
                Math.round(this.player.position.y),
                this.player.facingRight ? 1 : 0,
                sIdx
            ]);
        }

        if (this.player.position.y > 760) {
            this.TriggerPlayerDeath(true);
            NeonControls.PostFrame();
            return;
        }

        // IMPORTANT: reset per-frame contact/zone flags AFTER super.Update(dt), BEFORE collision resolution
        this.player.isGrounded = false;
        this.player.wallContactDir = 0;
        this.player.inLowGravity = false;
        this.player.gravityScale = 1.0;

        // Stage 2 Boss Arena trigger & containment clamp
        if (this.boss && this.bossConfig && !this.boss.defeated) {
            if (!this.boss.active && this.player.position.x >= this.bossConfig.triggerX) {
                this.boss.Activate();
                this.camera.SetLock(this.bossConfig.arenaMinX, 50);
                this.UpdateBossHUD();
                this.SyncBgmGain();
                if (this.audioSynth) {
                    const isApex = (typeof ApexBoss !== 'undefined' && this.boss instanceof ApexBoss);
                    this.audioSynth.StartDynamicLayer(isApex ? 'apexBoss' : 'boss');
                }
            }
            if (this.boss.active) {
                if (this.player.position.x < this.bossConfig.arenaMinX + 20) {
                    this.player.position.x = this.bossConfig.arenaMinX + 20;
                    if (this.player.velocity.x < 0) this.player.velocity.x = 0;
                } else if (this.player.position.x > this.bossConfig.arenaMaxX - 20) {
                    this.player.position.x = this.bossConfig.arenaMaxX - 20;
                    if (this.player.velocity.x > 0) this.player.velocity.x = 0;
                }

                // Boss body & active beams collision
                const beams = this.boss.GetActiveBeams ? this.boss.GetActiveBeams() : (this.boss.beamActive ? [this.boss.GetBeamRect()] : []);
                for (let bi = 0; bi < beams.length; bi++) {
                    const b = beams[bi];
                    if (CheckOverlapRect(this.player, b.x, b.y, b.w, b.h) && !this.player.isPhaseInvuln) {
                        this.DamagePlayer(this.boss.position.x);
                        break;
                    }
                }
                if (this.boss.state !== 'dying' && this.boss.state !== 'intro' && CheckOverlap(this.player, this.boss)) {
                    const py = this.player.position.y - this.player.height / 2;
                    const oy = this.boss.position.y - this.boss.height / 2;
                    const prevBottom = py + this.player.height - (this.player.velocity.y * dt);
                    if (this.player.isDashing) {
                        this.boss.TakeDamage(2, "DASH");
                        this.player.velocity.x = (this.player.position.x < this.boss.position.x ? -1 : 1) * 320;
                        this.player.velocity.y = -320;
                        this.player.dashTimer = 0;
                        this.player.ResetDash();
                    } else if (this.player.isSlamming) {
                        this.boss.TakeDamage(3, "SLAM");
                        this.player.CancelSlam();
                        this.player.velocity.y = -580;
                        this.player.hasDoubleJumped = false;
                        this.player.ResetDash();
                    } else if (this.player.velocity.y > 0 && prevBottom <= oy + 24) {
                        this.boss.TakeDamage(2, "STOMP");
                        this.player.velocity.y = -540;
                        this.player.hasDoubleJumped = false;
                        this.player.ResetDash();
                    } else if (!this.player.isPhaseInvuln) {
                        this.DamagePlayer(this.boss.position.x);
                    }
                }
            }
        }

        // Main object collision loop
        for (let i = 0; i < this.gameObjects.length; i++) {
            let obj = this.gameObjects[i];

            if (typeof GravityZone !== 'undefined' && obj instanceof GravityZone) {
                if (CheckOverlap(this.player, obj)) {
                    this.player.inLowGravity = true;
                    this.player.gravityScale = obj.gravityScale;
                }
            }
            else if (typeof SpeedPad !== 'undefined' && obj instanceof SpeedPad) {
                if (CheckOverlap(this.player, obj) && obj.cooldown <= 0) {
                    this.player.velocity.x = obj.dir * obj.boostSpeed;
                    this.player.speedBoostTimer = 0.45;
                    this.player.trailBoostTimer = 0.42;
                    this.player.ResetDash();
                    this.player.TriggerSquash(1.28, 0.78);
                    obj.Trigger();
                    this.PlaySynth('speedPad');
                    this.SpawnBurst(obj.position.x, obj.position.y, "#facc15", 12, { speed: 220, size: 3.5 });
                    this.SpawnFloatingText(obj.position.x, obj.position.y - 22, "TURBO!", "#facc15");
                }
            }
            else if (typeof Sawblade !== 'undefined' && obj instanceof Sawblade) {
                if (CheckOverlap(this.player, obj) && !this.player.isPhaseInvuln) {
                    this.DamagePlayer(obj.position.x);
                }
            }
            else if (typeof HackSwitch !== 'undefined' && obj instanceof HackSwitch) {
                if (!obj.activated && CheckOverlap(this.player, obj)) {
                    obj.Trigger();
                }
            }
            else if (typeof LaserBarrier !== 'undefined' && obj instanceof LaserBarrier) {
                if (obj.activeBarrier) {
                    const px = this.player.position.x - this.player.width / 2;
                    const py = this.player.position.y - this.player.height / 2;
                    const ox = obj.position.x - obj.width / 2;
                    const oy = obj.position.y - obj.height / 2;
                    if (px < ox + obj.width && px + this.player.width > ox && py < oy + obj.height && py + this.player.height > oy) {
                        if (this.player.position.x < obj.position.x) {
                            this.player.position.x = ox - this.player.width / 2;
                            if (this.player.velocity.x > 0) this.player.velocity.x = 0;
                        } else {
                            this.player.position.x = ox + obj.width + this.player.width / 2;
                            if (this.player.velocity.x < 0) this.player.velocity.x = 0;
                        }
                        if (!this.player.isPhaseInvuln) this.DamagePlayer(obj.position.x);
                    }
                } else if (obj.bridgeSolid) {
                    let px = this.player.position.x - this.player.width / 2;
                    let py = this.player.position.y - this.player.height / 2;
                    let playerBottom = py + this.player.height;
                    let ox = obj.position.x - obj.width / 2;
                    let oy = obj.position.y - obj.height / 2;
                    if (px < ox + obj.width && px + this.player.width > ox && py < oy + obj.height && playerBottom > oy) {
                        let prevBottom = playerBottom - (this.player.velocity.y * dt);
                        if (this.player.velocity.y >= 0 && prevBottom <= oy + 32) {
                            this.player.position.y = oy - this.player.height / 2;
                            this.player.velocity.y = 0;
                            this.player.isGrounded = true;
                        }
                    }
                }
            }
            else if (obj instanceof Bullet) {
                if (obj.expired || Math.abs(obj.position.x - this.player.position.x) > 900) {
                    this.gameObjects.splice(i, 1);
                    i--;
                    continue;
                }
                let bulletHit = false;
                if (this.boss && this.boss.active && !this.boss.defeated && CheckOverlap(obj, this.boss)) {
                    this.boss.TakeDamage(1);
                    bulletHit = true;
                }
                if (!bulletHit) {
                    for (let j = 0; j < this.gameObjects.length; j++) {
                        let other = this.gameObjects[j];
                        const isKillable = (other instanceof NeonEnemy || other instanceof HoverDrone || other instanceof LaserTurret || other instanceof CyberCharger);
                        if (isKillable && CheckOverlap(obj, other)) {
                            const ex = other.position.x;
                            const ey = other.position.y;
                            const pts = other.killScore || 100;
                            this.gameObjects.splice(j, 1);
                            if (j <= i) i--;
                            bulletHit = true;
                            this.RegisterEnemyKill(ex, ey, pts);
                            break;
                        }
                        if (typeof HackSwitch !== 'undefined' && other instanceof HackSwitch && !other.activated && CheckOverlap(obj, other)) {
                            other.Trigger();
                            bulletHit = true;
                            break;
                        }
                        if (other instanceof EnemyProjectile && CheckOverlap(obj, other)) {
                            this.SpawnBurst(other.position.x, other.position.y, "#ff2a55", 6, { speed: 120, size: 3 });
                            this.gameObjects.splice(j, 1);
                            if (j <= i) i--;
                            bulletHit = true;
                            break;
                        }
                    }
                }
                if (bulletHit) {
                    const idx = this.gameObjects.indexOf(obj);
                    if (idx !== -1) {
                        this.gameObjects.splice(idx, 1);
                        if (idx <= i) i--;
                    }
                    continue;
                }
            }
            else if (obj instanceof EnemyProjectile) {
                if (obj.expired || Math.abs(obj.position.x - this.player.position.x) > 1000) {
                    this.gameObjects.splice(i, 1);
                    i--;
                    continue;
                }
                if (CheckOverlap(this.player, obj)) {
                    if (this.player.activePowerUps.invincibility) {
                        this.SpawnBurst(obj.position.x, obj.position.y, "#ffff00", 8, { speed: 140 });
                        this.gameObjects.splice(i, 1);
                        i--;
                        continue;
                    } else if (this.player.isPhaseInvuln) {
                        if (!obj.phased) {
                            obj.phased = true;
                            this.AddScore(25);
                            this.PlaySynth('phase');
                            this.SpawnBurst(obj.position.x, obj.position.y, "#00f3ff", 6, { speed: 120, size: 3 });
                            this.SpawnFloatingText(obj.position.x, obj.position.y - 16, "PHASE! +25", "#00f3ff");
                        }
                    } else if (this.player.spawnInvulnTimer <= 0) {
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.DamagePlayer(obj.position.x);
                        continue;
                    }
                }
            }
            else if (obj instanceof DataShard) {
                if (this.player.activePowerUps.magnet) {
                    const dx = this.player.position.x - obj.position.x;
                    const dy = this.player.position.y - obj.position.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < 250 && dist > 1) {
                        obj.magnetized = true;
                        const pull = 560 * dt;
                        obj.position.x += (dx / dist) * pull;
                        obj.position.y += (dy / dist) * pull;
                    }
                } else {
                    obj.magnetized = false;
                }

                if (CheckOverlap(this.player, obj)) {
                    this.shardsCollected++;
                    this.shardStreak++;
                    this.shardStreakTimer = 1.6;
                    this.AddScore(50);
                    this.PlaySynth('shard');
                    this.SpawnBurst(obj.position.x, obj.position.y, "#00f3ff", 8, { speed: 150, size: 3 });
                    this.SpawnFloatingText(obj.position.x, obj.position.y - 10, "+50", "#00f3ff");
                    this.gameObjects.splice(i, 1);
                    i--;
                    continue;
                }
            }
            else if (obj instanceof CheckpointBeacon) {
                if (!obj.activated && CheckOverlap(this.player, obj)) {
                    obj.activated = true;
                    this.activeCheckpoint = { x: obj.position.x, y: obj.baseY - 40 };
                    this.currentSector = Math.max(this.currentSector, obj.sector);
                    const tick = document.getElementById(`cp-tick-${obj.tickIndex}`);
                    if (tick) tick.classList.add('reached');
                    const healed = this.player.RestoreShield(1);
                    if (healed) {
                        this.PlaySynth('shieldRestore');
                        this.SpawnFloatingText(obj.position.x, obj.baseY - 112, "+1 SHIELD", "#00f3ff");
                    }
                    this.PlaySynth('checkpoint');
                    this.SpawnBurst(obj.position.x, obj.baseY - 68, "#08ff10", 20, { speed: 240, size: 4 });
                    this.SpawnFloatingText(obj.position.x, obj.baseY - 94, `${obj.label}`, "#08ff10");

                    this.currentSplits[obj.tickIndex] = +(this.timeElapsed.toFixed(2));
                    if (this.pbSplits && this.pbSplits[obj.tickIndex] !== undefined) {
                        this.ShowSplitDelta(this.timeElapsed - this.pbSplits[obj.tickIndex]);
                    }
                }
            }
            else if (obj instanceof BouncePad) {
                if (CheckOverlap(this.player, obj) && this.player.velocity.y >= -60) {
                    const slamBoost = this.player.isSlamming ? 1.18 : 1.0;
                    this.player.CancelSlam();
                    this.player.velocity.y = -obj.power * slamBoost;
                    this.player.isGrounded = false;
                    this.player.hasDoubleJumped = false;
                    this.player.ResetDash();
                    this.player.trailBoostTimer = 0.38;
                    this.player.TriggerSquash(0.76, 1.28);
                    obj.Trigger();
                    this.PlaySynth('bounce');
                    this.SpawnBurst(obj.position.x, obj.position.y, "#00ff88", 14, { speed: 220, size: 3.5 });
                    this.SpawnFloatingText(obj.position.x, obj.position.y - 24, slamBoost > 1 ? "SUPER BOOST!" : "BOOST!", "#00ff88");
                    if (this.camera && this.camera.Shake) this.camera.Shake(0.12, 42, 3.5);
                }
            }
            else if (obj instanceof PowerUp) {
                if (CheckOverlap(this.player, obj)) {
                    if (this.player.AddPowerUp(obj.type)) {
                        this.PlaySound('powerup');
                        this.SpawnBurst(obj.position.x, obj.position.y, obj.neonColor, 14, { speed: 190 });
                        this.gameObjects.splice(i, 1);
                        i--;
                        continue;
                    } else if (this.timeElapsed - this.lastSlotsFullText > 1.2) {
                        this.lastSlotsFullText = this.timeElapsed;
                        this.SpawnFloatingText(obj.position.x, obj.position.y - 22, "SLOTS FULL", "#ffaa00");
                    }
                }
            }
            else if (obj instanceof NeonPlatform) {
                if (!obj.isSolid) continue;

                let px = this.player.position.x - this.player.width / 2;
                let py = this.player.position.y - this.player.height / 2;
                let playerBottom = py + this.player.height;
                let ox = obj.position.x - obj.width / 2;
                let oy = obj.position.y - obj.height / 2;

                const overlapX = px < ox + obj.width && px + this.player.width > ox;
                const overlapY = py < oy + obj.height && playerBottom > oy;

                if (obj.isWall) {
                    if (overlapX && overlapY) {
                        const penLeft = (px + this.player.width) - ox;
                        const penRight = (ox + obj.width) - px;
                        const penTop = playerBottom - oy;
                        const penBottom = (oy + obj.height) - py;
                        const minPen = Math.min(penLeft, penRight, penTop, penBottom);

                        if (minPen === penTop && this.player.velocity.y >= 0) {
                            this.player.position.y = oy - this.player.height / 2;
                            this.player.velocity.y = 0;
                            this.player.isGrounded = true;
                        } else if (minPen === penBottom && this.player.velocity.y < 0) {
                            this.player.position.y = oy + obj.height + this.player.height / 2;
                            this.player.velocity.y = 0;
                        } else if (minPen === penLeft) {
                            this.player.position.x = ox - this.player.width / 2;
                            if (this.player.velocity.x > 0) this.player.velocity.x = 0;
                            this.player.wallContactDir = 1;
                        } else {
                            this.player.position.x = ox + obj.width + this.player.width / 2;
                            if (this.player.velocity.x < 0) this.player.velocity.x = 0;
                            this.player.wallContactDir = -1;
                        }
                    } else if (!this.player.isGrounded && overlapY) {
                        // Tolerant 3px side sensor for crisp wall-slide detection
                        if (Math.abs((px + this.player.width) - ox) <= 3.5) {
                            this.player.wallContactDir = 1;
                        } else if (Math.abs(px - (ox + obj.width)) <= 3.5) {
                            this.player.wallContactDir = -1;
                        }
                    }
                    continue;
                }

                const stickyCarry =
                    wasGrounded &&
                    obj.speed > 0 &&
                    overlapX &&
                    this.player.velocity.y >= 0 &&
                    Math.abs(playerBottom - oy) <= Math.max(12, Math.abs(obj.dy) + 5);

                if (overlapX && (overlapY || stickyCarry)) {
                    if (obj.isGoal && !obj.goalLocked) {
                        this.WinGame();
                        NeonControls.PostFrame();
                        return;
                    }

                    let previousBottom = playerBottom - (this.player.velocity.y * dt);
                    if ((this.player.velocity.y >= 0 && previousBottom <= oy + 32) || stickyCarry) {
                        this.player.position.y = oy - this.player.height / 2;
                        this.player.velocity.y = 0;
                        this.player.isGrounded = true;

                        if (obj.isCrumble) obj.TriggerCrumble();

                        if (obj.speed > 0) {
                            this.player.position.x += obj.dx;
                            this.player.position.y += obj.dy;
                        }
                    }
                }
            }
            else if (obj instanceof LaserTurret) {
                if (CheckOverlap(this.player, obj)) {
                    const py = this.player.position.y - this.player.height / 2;
                    const oy = obj.position.y - obj.height / 2;
                    const previousBottom = py + this.player.height - (this.player.velocity.y * dt);
                    if (this.player.isDashing) {
                        this.player.ResetDash();
                        this.glitchTimer = 0.1;
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.RegisterEnemyKill(obj.position.x, obj.position.y, obj.killScore + 50, "DASH!");
                        continue;
                    } else if (this.player.isSlamming) {
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.SpawnShockwave(obj.position.x, obj.position.y, 70, "#ff2e88", 0.25);
                        this.RegisterEnemyKill(obj.position.x, obj.position.y, obj.killScore + 50, "SLAM!");
                        continue;
                    } else if (this.player.velocity.y > 0 && previousBottom <= oy + 18) {
                        this.player.velocity.y = -520;
                        this.player.hasDoubleJumped = false;
                        this.player.ResetDash();
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.RegisterEnemyKill(obj.position.x, obj.position.y, obj.killScore);
                        continue;
                    } else if (this.player.activePowerUps.invincibility) {
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.RegisterEnemyKill(obj.position.x, obj.position.y, obj.killScore);
                        continue;
                    } else if (this.player.spawnInvulnTimer <= 0) {
                        this.DamagePlayer(obj.position.x);
                        continue;
                    }
                }
                if (obj.state === 'firing' && !this.player.isPhaseInvuln) {
                    const b = obj.GetBeamRect();
                    if (CheckOverlapRect(this.player, b.x, b.y, b.w, b.h)) {
                        this.DamagePlayer(obj.position.x);
                    }
                }
            }
            else if (obj instanceof NeonEnemy || obj instanceof HoverDrone || obj instanceof CyberCharger) {
                let px = this.player.position.x - this.player.width / 2;
                let py = this.player.position.y - this.player.height / 2;
                let ox = obj.position.x - obj.width / 2;
                let oy = obj.position.y - obj.height / 2;

                if (px < ox + obj.width && px + this.player.width > ox &&
                    py < oy + obj.height && py + this.player.height > oy) {
                    let previousBottom = py + this.player.height - (this.player.velocity.y * dt);
                    const ex = obj.position.x;
                    const ey = obj.position.y;
                    const pts = obj.killScore || 100;

                    if (this.player.isDashing) {
                        this.player.ResetDash();
                        this.glitchTimer = 0.1;
                        this.SpawnShockwave(ex, ey, 65, "#00f3ff", 0.24);
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.RegisterEnemyKill(ex, ey, pts + 50, "DASH!");
                        continue;
                    } else if (this.player.isSlamming) {
                        this.SpawnShockwave(ex, ey, 72, "#ff2e88", 0.25);
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.RegisterEnemyKill(ex, ey, pts + 50, "SLAM!");
                        continue;
                    } else if (this.player.velocity.y > 0 && previousBottom <= oy + 22) {
                        this.player.velocity.y = obj instanceof HoverDrone ? -560 : -520;
                        this.player.hasDoubleJumped = false;
                        this.player.ResetDash();
                        this.player.TriggerSquash(0.84, 1.18);
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.RegisterEnemyKill(ex, ey, pts);
                        continue;
                    } else if (this.player.activePowerUps.invincibility) {
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.RegisterEnemyKill(ex, ey, pts);
                        continue;
                    } else if (this.player.spawnInvulnTimer <= 0) {
                        this.DamagePlayer(ex);
                        continue;
                    }
                }
            }
        }

        if (this.camera) this.camera.Update(dt);
        this.UpdateProgressHUD();
        NeonControls.PostFrame();
    }

    DrawSeamlessLayer(ctx, img, cw, ch, camX, parallax) {
        if (!img || !img.complete || img.naturalWidth === 0) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const scale = ch / img.height;
        const drawW = Math.ceil(img.width * scale);
        const offsetX = ((camX * parallax) % drawW + drawW) % drawW;
        for (let i = -1; i <= Math.ceil(cw / drawW) + 1; i++) {
            ctx.drawImage(img, Math.floor(i * drawW - offsetX), 0, drawW + 1, ch);
        }
        ctx.restore();
    }

    DrawForegroundParallax(ctx, cw, ch, camX) {
        const rimColor = this.stageTheme === "overdrive" ? "rgba(255, 42, 85, 0.35)" : "rgba(0, 243, 255, 0.25)";
        const patternW = 320;
        const offsetX = ((camX * 1.28) % patternW + patternW) % patternW;
        ctx.save();
        ctx.globalAlpha = 0.52;
        for (let i = -1; i <= Math.ceil(cw / patternW) + 1; i++) {
            const bx = i * patternW - offsetX;
            // Subtle bottom cyber girder / rooftop silhouettes (kept <= 58px tall)
            ctx.fillStyle = "#04050c";
            ctx.fillRect(bx + 18, ch - 44, 62, 44);
            ctx.fillRect(bx + 150, ch - 56, 46, 56);
            ctx.fillRect(bx + 240, ch - 30, 58, 30);

            ctx.fillStyle = rimColor;
            ctx.fillRect(bx + 18, ch - 44, 62, 2);
            ctx.fillRect(bx + 150, ch - 56, 46, 2);
            ctx.fillRect(bx + 240, ch - 30, 58, 2);
        }
        ctx.restore();
    }

    DrawSpeedrunGhost(ctx) {
        if (this.ghostMode === 'off' || !this.player) return;
        const isWR = this.ghostMode === 'wr' && this.wrGhostSamples && this.wrGhostSamples.length >= 2;
        const samples = isWR ? this.wrGhostSamples : this.pbGhostSamples;
        if (!samples || samples.length < 2) return;
        const t = this.timeElapsed;
        if (t > samples[samples.length - 1][0]) return;

        let lo = 0, hi = samples.length - 1;
        while (lo < hi - 1) {
            const mid = (lo + hi) >> 1;
            if (samples[mid][0] <= t) lo = mid;
            else hi = mid;
        }
        const a = samples[lo];
        const b = samples[hi];
        const span = Math.max(0.001, b[0] - a[0]);
        const frac = Math.max(0, Math.min(1, (t - a[0]) / span));
        const gx = a[1] + (b[1] - a[1]) * frac;
        const gy = a[2] + (b[2] - a[2]) * frac;
        const facingRight = a[3] === 1;
        const state = STATE_NAMES[a[4]] || 'idle';
        const ghostColor = isWR ? "#facc15" : "#00f3ff";
        const ghostAlpha = isWR ? 0.42 : 0.34;
        const ghostLabel = isWR ? `WR · ${this.wrGhostPlayer}` : "PB";

        ctx.save();
        ctx.shadowColor = ghostColor;
        ctx.shadowBlur = isWR ? 16 : 12;
        this.player.DrawSpriteFrame(ctx, state, 0, gx, gy, facingRight, 1, 1, ghostAlpha);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.85;
        ctx.font = "7px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = ghostColor;
        ctx.fillText(ghostLabel, gx, gy - 34);
        ctx.restore();
    }

    DrawEntityLighting(ctx) {
        const drawGlow = (x, y, rx, ry, color, alpha) => {
            ctx.save();
            const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
            g.addColorStop(0, color);
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.globalAlpha = alpha;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        };

        if (this.player && !this.player.hidden) {
            const pColor = this.player.activePowerUps.invincibility ? "#ffff00" : (this.player.isDashing ? "#ff2e88" : "#00f3ff");
            drawGlow(this.player.position.x, this.player.position.y + 18, 42, 16, pColor, 0.28);
        }

        for (let i = 0; i < this.gameObjects.length; i++) {
            const obj = this.gameObjects[i];
            if (obj instanceof NeonEnemy || obj instanceof CyberCharger) {
                drawGlow(obj.position.x, obj.position.y + 16, 38, 12, "#ff2a55", 0.3);
            } else if (obj instanceof HoverDrone) {
                drawGlow(obj.position.x, obj.position.y + 12, 34, 24, "#00f3ff", 0.22);
            } else if (obj instanceof LaserTurret && obj.state === 'firing') {
                drawGlow(obj.position.x, obj.position.y, 44, 28, "#ff2a55", 0.32);
            } else if (obj instanceof BouncePad) {
                drawGlow(obj.position.x, obj.position.y + 4, 48, 18, "#00ff88", 0.26);
            } else if (obj instanceof CheckpointBeacon && obj.activated) {
                drawGlow(obj.position.x, obj.baseY - 40, 56, 46, "#08ff10", 0.22);
            }
        }
    }

    DrawVFXWorld(ctx) {
        for (let i = 0; i < this.shockwaves.length; i++) {
            this.shockwaves[i].Draw(ctx);
        }

        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
            ctx.restore();
        }

        ctx.save();
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        for (let i = 0; i < this.floatingTexts.length; i++) {
            const ft = this.floatingTexts[i];
            ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            ctx.fillStyle = ft.color;
            ctx.shadowColor = ft.color;
            ctx.shadowBlur = 8;
            ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.restore();
    }

    Draw() {
        const canvasEl = document.getElementById('myCanvas');
        const cw = canvasEl.width;
        const ch = canvasEl.height;
        const ctx = this.ctx || canvasEl.getContext('2d');

        this.renderer.DrawFillBasicRectangle(0, 0, cw, ch, "#060711");

        const camX = (this.gameStarted && this.camera) ? this.camera.position.x : 0;
        const themes = this.GetSectorThemes();
        const theme = themes[this.currentSector] || themes[0];

        // 1. Widescreen synthwave sky vista
        let bgImg = this.graphicAssets.bgImage ? this.graphicAssets.bgImage.img : null;
        if (bgImg && bgImg.complete && bgImg.naturalWidth !== 0) {
            ctx.save();
            const targetH = ch + 180;
            const scale = targetH / bgImg.height;
            const bgWidth = bgImg.width * scale;
            const maxPan = Math.max(0, bgWidth - cw);
            const progress = Math.max(0, Math.min(1, camX / Math.max(1, this.goalX)));
            const drawX = -Math.floor(bgWidth * 0.25 + progress * Math.max(0, maxPan - bgWidth * 0.25));
            ctx.drawImage(bgImg, drawX, -320, Math.ceil(bgWidth), targetH);
            ctx.restore();
        }

        // 2. Twinkling stars
        ctx.save();
        for (let i = 0; i < this.ambientStars.length; i++) {
            const st = this.ambientStars[i];
            const sx = ((st.x - camX * 0.05) % cw + cw) % cw;
            const twinkle = 0.65 + 0.35 * Math.sin(totalTime * 2.2 + i);
            ctx.fillStyle = `rgba(210, 240, 255, ${(st.alpha * twinkle).toFixed(3)})`;
            ctx.fillRect(sx, st.y, st.r, st.r);
        }
        ctx.restore();

        // 3. Far & Mid seamless parallax skylines
        this.DrawSeamlessLayer(ctx, this.graphicAssets.bgFar?.img, cw, ch, camX, 0.12);
        this.DrawSeamlessLayer(ctx, this.graphicAssets.bgMid?.img, cw, ch, camX, 0.26);

        ctx.fillStyle = "rgba(7, 9, 22, 0.16)";
        ctx.fillRect(0, 0, cw, ch);

        ctx.fillStyle = theme.tint;
        ctx.fillRect(0, 0, cw, ch);

        // Diagonal neon rain
        if (this.currentSector >= 1 || this.stageTheme === "overdrive" || this.stageTheme === "singularity") {
            ctx.save();
            ctx.strokeStyle = this.stageTheme === "singularity"
                ? "rgba(192, 132, 252, 0.28)"
                : (this.stageTheme === "overdrive"
                    ? "rgba(255, 80, 120, 0.24)"
                    : (this.currentSector >= 3 ? "rgba(8, 255, 16, 0.22)" : "rgba(0, 243, 255, 0.2)"));
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            for (let i = 0; i < this.rainDrops.length; i++) {
                const r = this.rainDrops[i];
                ctx.moveTo(r.x, r.y);
                ctx.lineTo(r.x - r.len * 0.2, r.y + r.len);
            }
            ctx.stroke();
            ctx.restore();
        }

        // Foreground drifting embers
        ctx.save();
        for (let i = 0; i < this.ambientEmbers.length; i++) {
            const e = this.ambientEmbers[i];
            const ex = ((e.x - camX * 0.35) % cw + cw) % cw;
            ctx.fillStyle = theme.ember;
            ctx.globalAlpha = 0.28;
            ctx.fillRect(ex, e.y, e.size, e.size);
        }
        ctx.restore();

        if (this.gameStarted && this.camera) this.camera.PreDraw(this.renderer);
        if (this.gameStarted) {
            this.DrawEntityLighting(ctx);
            this.DrawSpeedrunGhost(ctx);
        }
        super.Draw();
        if (this.gameStarted && this.boss && this.boss.active && this.bossConfig) {
            const topY = this.bossConfig.floorY - 460;
            const beamH = 460;
            const cColor = this.currentStage === 3 ? "#c084fc" : "#ff2a55";
            ctx.save();
            ctx.shadowColor = cColor;
            ctx.shadowBlur = 14;
            ctx.fillStyle = this.currentStage === 3 ? "rgba(192, 132, 252, 0.72)" : "rgba(255, 42, 85, 0.72)";
            ctx.fillRect(this.bossConfig.arenaMinX, topY, 6, beamH);
            ctx.fillRect(this.bossConfig.arenaMaxX - 6, topY, 6, beamH);
            ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
            ctx.fillRect(this.bossConfig.arenaMinX + 2, topY, 2, beamH);
            ctx.fillRect(this.bossConfig.arenaMaxX - 4, topY, 2, beamH);
            ctx.restore();
        }
        if (this.gameStarted) this.DrawVFXWorld(ctx);
        if (this.gameStarted && this.camera) this.camera.PostDraw(this.renderer);

        // Foreground parallax girders (1.28x speed, hidden during boss arena for floor clarity)
        if (!(this.boss && this.boss.active)) {
            this.DrawForegroundParallax(ctx, cw, ch, camX);
        }

        // Overclock slow-mo indigo tint
        if (this.gameStarted && this.player && this.player.activePowerUps.overclock) {
            ctx.save();
            ctx.fillStyle = "rgba(120, 60, 255, 0.14)";
            ctx.fillRect(0, 0, cw, ch);
            ctx.restore();
        }

        // Chromatic hit-glitch slices
        if (this.glitchTimer > 0) {
            ctx.save();
            for (let k = 0; k < 4; k++) {
                const gy = Math.floor(Math.random() * ch);
                const gh = 4 + Math.floor(Math.random() * 14);
                ctx.fillStyle = k % 2 === 0 ? "rgba(0, 243, 255, 0.22)" : "rgba(255, 42, 85, 0.24)";
                ctx.fillRect(0, gy, cw, gh);
            }
            ctx.restore();
        }

        // Brief screen flash
        if (this.screenFlashAlpha > 0.01) {
            ctx.save();
            ctx.globalAlpha = this.screenFlashAlpha;
            ctx.fillStyle = this.screenFlashColor;
            ctx.fillRect(0, 0, cw, ch);
            ctx.restore();
        }

        // Subtle viewport vignette
        ctx.save();
        const vig = ctx.createRadialGradient(cw / 2, ch / 2, cw * 0.32, cw / 2, ch / 2, cw * 0.68);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, "rgba(2,3,10,0.48)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();
    }
}

window.onload = () => {
    Init(NeonEscape);
};
