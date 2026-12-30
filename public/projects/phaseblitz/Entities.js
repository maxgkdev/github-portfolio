/**
 * Entities.js — Extended world mechanics, VFX rings, and Stage 2 CoreBoss.
 * Strictly vanilla JS; extends RectangleGO from HTML5_Engine without modifying scripts/.
 */

function GetGameCtx(renderer) {
    if (renderer && renderer.ctx) return renderer.ctx;
    if (typeof game !== 'undefined' && game && game.ctx) return game.ctx;
    return document.getElementById('myCanvas').getContext('2d');
}

function GetEnemyScale() {
    if (typeof game !== 'undefined' && game && game.GetEnemyTimeScale) {
        return game.GetEnemyTimeScale();
    }
    return 1.0;
}

class SpeedPad extends RectangleGO {
    constructor(x, y, width = 90, height = 12, dir = 1, boostSpeed = 660) {
        super(new Vector2(x, y - height / 2), width, height, "#00f3ff");
        this.dir = dir >= 0 ? 1 : -1;
        this.boostSpeed = boostSpeed;
        this.animPhase = 0;
        this.cooldown = 0;
    }

    Trigger() {
        this.cooldown = 0.22;
    }

    Update(deltaTime) {
        this.animPhase += deltaTime * 8 * this.dir;
        if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - deltaTime);
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const left = this.position.x - this.width / 2;
        const top = this.position.y - this.height / 2;

        ctx.save();
        ctx.fillStyle = "#0a1224";
        ctx.fillRect(left, top, this.width, this.height);

        ctx.strokeStyle = "#ffaa00";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(left + 0.5, top + 0.5, this.width - 1, this.height - 1);

        ctx.fillStyle = "#00f3ff";
        ctx.shadowColor = "#00f3ff";
        ctx.shadowBlur = 10;
        ctx.fillRect(left + 1, top, this.width - 2, 2.5);

        // Scrolling directional chevrons
        ctx.save();
        ctx.beginPath();
        ctx.rect(left + 2, top + 1, this.width - 4, this.height - 2);
        ctx.clip();

        ctx.strokeStyle = this.cooldown > 0 ? "#ffffff" : "#facc15";
        ctx.lineWidth = 2;
        const spacing = 16;
        const offset = ((this.animPhase * 12) % spacing + spacing) % spacing;
        const midY = this.position.y + 1;
        for (let cx = left - spacing + offset; cx < left + this.width + spacing; cx += spacing) {
            ctx.beginPath();
            if (this.dir > 0) {
                ctx.moveTo(cx - 4, midY - 3.5);
                ctx.lineTo(cx + 2, midY);
                ctx.lineTo(cx - 4, midY + 3.5);
            } else {
                ctx.moveTo(cx + 4, midY - 3.5);
                ctx.lineTo(cx - 2, midY);
                ctx.lineTo(cx + 4, midY + 3.5);
            }
            ctx.stroke();
        }
        ctx.restore();
        ctx.restore();
    }
}

class GravityZone extends RectangleGO {
    constructor(x, y, width = 260, height = 220, gravityScale = 0.48) {
        super(new Vector2(x, y), width, height, "#a855f7");
        this.gravityScale = gravityScale;
        this.phase = Math.random() * Math.PI * 2;
        this.motes = Array.from({ length: 14 }, (_, idx) => ({
            rx: ((idx * 71) % 92) / 100 - 0.46,
            ry: ((idx * 53) % 96) / 100 - 0.48,
            speed: 0.24 + (idx % 4) * 0.11,
            size: 2 + (idx % 2)
        }));
    }

    Update(deltaTime) {
        this.phase += deltaTime * 2.2;
        for (let i = 0; i < this.motes.length; i++) {
            const m = this.motes[i];
            m.ry -= m.speed * deltaTime;
            if (m.ry < -0.48) m.ry = 0.48;
        }
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const left = this.position.x - this.width / 2;
        const top = this.position.y - this.height / 2;

        ctx.save();
        const grad = ctx.createLinearGradient(0, top, 0, top + this.height);
        grad.addColorStop(0, "rgba(168, 85, 247, 0.20)");
        grad.addColorStop(0.5, "rgba(0, 243, 255, 0.08)");
        grad.addColorStop(1, "rgba(168, 85, 247, 0.18)");
        ctx.fillStyle = grad;
        ctx.fillRect(left, top, this.width, this.height);

        ctx.strokeStyle = "rgba(192, 132, 252, 0.62)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 7]);
        ctx.strokeRect(left + 0.5, top + 0.5, this.width - 1, this.height - 1);
        ctx.setLineDash([]);

        // Rising anti-gravity motes
        ctx.fillStyle = "#e879f9";
        for (let i = 0; i < this.motes.length; i++) {
            const m = this.motes[i];
            const mx = this.position.x + m.rx * this.width;
            const my = this.position.y + m.ry * this.height;
            ctx.globalAlpha = 0.35 + 0.35 * Math.sin(this.phase + i);
            ctx.fillRect(mx, my, m.size, m.size);
        }

        ctx.globalAlpha = 0.78;
        ctx.font = "7px 'Press Start 2P', monospace";
        ctx.textAlign = "left";
        ctx.fillStyle = "#e879f9";
        ctx.fillText("LOW-G", left + 8, top + 14);
        ctx.restore();
    }
}

class Sawblade extends RectangleGO {
    constructor(x, y, radius = 22, moveX = 0, moveY = 0, speed = 2.0, phase = 0) {
        super(new Vector2(x, y), radius * 2, radius * 2, "#ff2a55");
        this.radius = radius;
        this.startX = x;
        this.startY = y;
        this.moveX = moveX;
        this.moveY = moveY;
        this.speed = speed;
        this.time = phase;
        this.spin = 0;
    }

    Update(deltaTime) {
        const dt = deltaTime * GetEnemyScale();
        this.time += dt;
        this.spin += dt * 10.5;
        if (this.moveX !== 0 || this.moveY !== 0) {
            this.position.x = this.startX + Math.sin(this.time * this.speed) * this.moveX;
            this.position.y = this.startY + Math.sin(this.time * this.speed) * this.moveY;
        }
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);

        ctx.save();
        // Guide rail if moving
        if (this.moveX !== 0 || this.moveY !== 0) {
            ctx.strokeStyle = "rgba(255, 42, 85, 0.38)";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 7]);
            ctx.beginPath();
            ctx.moveTo(this.startX - this.moveX, this.startY - this.moveY);
            ctx.lineTo(this.startX + this.moveX, this.startY + this.moveY);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(this.spin);

        // Outer serrated teeth
        const teeth = 10;
        const innerR = this.radius * 0.68;
        const outerR = this.radius + 2;
        ctx.shadowColor = "#ff2a55";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
            const angle = (i / (teeth * 2)) * Math.PI * 2;
            const r = i % 2 === 0 ? outerR : innerR;
            const px = Math.cos(angle) * r;
            const py = Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = "#220a14";
        ctx.fill();
        ctx.strokeStyle = "#ff2a55";
        ctx.lineWidth = 2;
        ctx.stroke();

        // White rim gleam
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 0, innerR * 0.72, 0, Math.PI * 2);
        ctx.fillStyle = "#111827";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Glowing core hub
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#ff2a55";
        ctx.fill();
        ctx.restore();
    }
}

class HackSwitch extends RectangleGO {
    constructor(x, surfaceY, targetId, label = "HACK") {
        super(new Vector2(x, surfaceY - 18), 28, 36, "#facc15");
        this.surfaceY = surfaceY;
        this.targetId = targetId;
        this.label = label;
        this.activated = false;
        this.pulse = Math.random() * Math.PI * 2;
    }

    Trigger() {
        if (this.activated) return false;
        this.activated = true;
        if (typeof game !== 'undefined' && game) {
            if (game.PlaySynth) game.PlaySynth('switchHit');
            if (game.SpawnBurst) {
                game.SpawnBurst(this.position.x, this.position.y - 6, "#08ff10", 16, { speed: 210, size: 3.5 });
            }
            if (game.ActivateSwitch) {
                game.ActivateSwitch(this.targetId, this.position.x, this.position.y);
            }
        }
        return true;
    }

    Update(deltaTime) {
        this.pulse += deltaTime * (this.activated ? 2.5 : 5.5);
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const color = this.activated ? "#08ff10" : "#facc15";
        const px = this.position.x;

        ctx.save();
        // Pedestal base
        ctx.fillStyle = "#0e1526";
        ctx.fillRect(px - 14, this.surfaceY - 8, 28, 8);
        ctx.fillRect(px - 10, this.surfaceY - 34, 20, 26);

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.shadowColor = color;
        ctx.shadowBlur = this.activated ? 12 : 8;
        ctx.strokeRect(px - 10, this.surfaceY - 34, 20, 26);

        // Screen glow
        ctx.fillStyle = color;
        ctx.globalAlpha = this.activated ? 0.9 : (0.5 + 0.45 * Math.sin(this.pulse));
        ctx.fillRect(px - 6, this.surfaceY - 29, 12, 10);

        ctx.globalAlpha = 1;
        ctx.font = "6.5px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = color;
        ctx.fillText(this.activated ? "OPEN" : this.label, px, this.surfaceY - 40);
        ctx.restore();
    }
}

class LaserBarrier extends RectangleGO {
    constructor(x, y, width = 18, height = 130, switchId = "", mode = "barrier") {
        super(new Vector2(x, y), width, height, mode === "bridge" ? "#08ff10" : "#ff2a55");
        this.switchId = switchId;
        this.mode = mode; // 'barrier' | 'bridge'
        this.unlocked = false;
        this.flicker = 0;
    }

    get activeBarrier() {
        return this.mode === "barrier" && !this.unlocked;
    }

    get bridgeSolid() {
        return this.mode === "bridge" && this.unlocked;
    }

    Unlock() {
        if (this.unlocked) return;
        this.unlocked = true;
        if (typeof game !== 'undefined' && game && game.SpawnBurst) {
            game.SpawnBurst(this.position.x, this.position.y, this.mode === "bridge" ? "#08ff10" : "#ff2a55", 20, { speed: 220, size: 4 });
        }
    }

    Reset() {
        this.unlocked = false;
    }

    Update(deltaTime) {
        this.flicker += deltaTime * 18;
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const left = this.position.x - this.width / 2;
        const top = this.position.y - this.height / 2;

        ctx.save();
        if (this.mode === "barrier") {
            // Top & bottom emitter caps always visible
            ctx.fillStyle = "#16192c";
            ctx.fillRect(left - 3, top - 6, this.width + 6, 8);
            ctx.fillRect(left - 3, top + this.height - 2, this.width + 6, 8);
            ctx.fillStyle = this.unlocked ? "#08ff10" : "#ff2a55";
            ctx.fillRect(left - 1, top - 4, this.width + 2, 3);
            ctx.fillRect(left - 1, top + this.height, this.width + 2, 3);

            if (!this.unlocked) {
                const alpha = 0.68 + 0.28 * Math.sin(this.flicker);
                ctx.shadowColor = "#ff2a55";
                ctx.shadowBlur = 16;
                ctx.fillStyle = `rgba(255, 42, 85, ${alpha.toFixed(2)})`;
                ctx.fillRect(left + 3, top, this.width - 6, this.height);
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(this.position.x - 1.5, top, 3, this.height);
            }
        } else {
            // Bridge mode: wireframe until unlocked, solid neon green once hacked
            if (!this.unlocked) {
                ctx.strokeStyle = "rgba(8, 255, 16, 0.4)";
                ctx.lineWidth = 1.5;
                ctx.setLineDash([6, 6]);
                ctx.strokeRect(left + 0.5, top + 0.5, this.width - 1, this.height - 1);
                ctx.setLineDash([]);
            } else {
                ctx.fillStyle = "#082012";
                ctx.fillRect(left, top, this.width, this.height);
                ctx.shadowColor = "#08ff10";
                ctx.shadowBlur = 14;
                ctx.fillStyle = "#08ff10";
                ctx.fillRect(left, top, this.width, 4);
                ctx.shadowBlur = 0;
                ctx.strokeStyle = "#08ff10";
                ctx.lineWidth = 1.5;
                ctx.strokeRect(left + 0.5, top + 0.5, this.width - 1, this.height - 1);
            }
        }
        ctx.restore();
    }
}

class NeonSign extends RectangleGO {
    constructor(x, y, text, color = "#00f3ff", arrow = "") {
        super(new Vector2(x, y), 10, 10, color);
        this.text = text || "";
        this.neonColor = color;
        this.arrow = arrow || "";
        this.phase = Math.random() * Math.PI * 2;
    }

    Update(deltaTime) {
        this.phase += deltaTime * 3.8;
    }

    Draw(renderer) {
        const ctx = GetGameCtx(renderer);
        const bob = Math.sin(this.phase) * 2.5;
        const x = this.position.x;
        const y = this.position.y + bob;

        ctx.save();
        ctx.font = "7px 'Press Start 2P', monospace";
        const tw = ctx.measureText(this.text).width;
        const arrowSpace = this.arrow ? 18 : 0;
        const boxW = tw + 18 + arrowSpace;
        const boxH = 22;

        ctx.globalAlpha = 0.82;
        ctx.fillStyle = "rgba(8, 12, 26, 0.72)";
        ctx.fillRect(x - boxW / 2, y - boxH / 2, boxW, boxH);

        ctx.strokeStyle = this.neonColor;
        ctx.lineWidth = 1.25;
        ctx.shadowColor = this.neonColor;
        ctx.shadowBlur = 8;
        ctx.strokeRect(x - boxW / 2 + 0.5, y - boxH / 2 + 0.5, boxW - 1, boxH - 1);

        ctx.shadowBlur = 0;
        ctx.fillStyle = this.neonColor;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const textX = this.arrow ? x - 7 : x;
        ctx.fillText(this.text, textX, y + 0.5);

        if (this.arrow) {
            const ax = x + boxW / 2 - 12;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            if (this.arrow === "UP") {
                ctx.moveTo(ax - 4, y + 2);
                ctx.lineTo(ax, y - 3);
                ctx.lineTo(ax + 4, y + 2);
            } else if (this.arrow === "DOWN") {
                ctx.moveTo(ax - 4, y - 2);
                ctx.lineTo(ax, y + 3);
                ctx.lineTo(ax + 4, y - 2);
            } else {
                ctx.moveTo(ax - 2, y - 4);
                ctx.lineTo(ax + 3, y);
                ctx.lineTo(ax - 2, y + 4);
            }
            ctx.stroke();
        }
        ctx.restore();
    }
}

class ShockwaveRing {
    constructor(x, y, maxRadius = 90, color = "#00f3ff", duration = 0.34) {
        this.x = x;
        this.y = y;
        this.maxRadius = maxRadius;
        this.color = color;
        this.life = duration;
        this.maxLife = duration;
    }

    Update(dt) {
        this.life -= dt;
        return this.life > 0;
    }

    Draw(ctx) {
        const progress = Math.max(0, Math.min(1, 1 - this.life / this.maxLife));
        const r = 8 + progress * this.maxRadius;
        const alpha = Math.max(0, 1 - progress);
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 4 * (1 - progress * 0.7);
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}

class CoreBoss extends RectangleGO {
    constructor(cfg) {
        super(new Vector2(cfg.x, cfg.y), 76, 76, "#ff2a55");
        this.name = cfg.name || "OVERDRIVE SENTINEL";
        this.startX = cfg.x;
        this.startY = cfg.y;
        this.triggerX = cfg.triggerX;
        this.arenaMinX = cfg.arenaMinX;
        this.arenaMaxX = cfg.arenaMaxX;
        this.floorY = cfg.floorY;
        this.pedestalX = cfg.pedestalX || (cfg.arenaMinX + cfg.arenaMaxX) / 2;
        this.pedestalY = cfg.pedestalY || cfg.floorY - 36;

        this.maxHp = 12;
        this.hp = 12;
        this.active = false;
        this.defeated = false;
        this.phase2 = false;

        this.state = 'dormant'; // dormant | intro | hover | plasmaFan | laserSweep | coreSlam | vulnerable | dying
        this.stateTimer = 0;
        this.attackIndex = 0;
        this.subStep = 0;
        this.invulnTimer = 0;
        this.hitFlashTimer = 0;
        this.orbitAngle = 0;
        this.targetX = cfg.x;
        this.beamSide = 1; // 1 = boss on right shooting left, -1 = boss on left shooting right
        this.beamY = cfg.floorY - 38;
        this.beamActive = false;
        this.beamWarning = false;
        this.deathBoomTimer = 0;
    }

    Reset() {
        this.position.Set(this.startX, this.startY);
        this.hp = this.maxHp;
        this.active = false;
        this.defeated = false;
        this.phase2 = false;
        this.state = 'dormant';
        this.stateTimer = 0;
        this.attackIndex = 0;
        this.subStep = 0;
        this.invulnTimer = 0;
        this.hitFlashTimer = 0;
        this.beamActive = false;
        this.beamWarning = false;
    }

    Activate() {
        if (this.active || this.defeated) return;
        this.active = true;
        this.state = 'intro';
        this.stateTimer = 0.9;
        this.position.Set((this.arenaMinX + this.arenaMaxX) / 2, this.floorY - 380);
        if (typeof game !== 'undefined' && game) {
            if (game.PlaySynth) game.PlaySynth('bossWarn');
            if (game.camera && game.camera.Shake) game.camera.Shake(0.35, 46, 6);
        }
    }

    GetBeamRect() {
        return {
            x: this.arenaMinX,
            y: this.beamY - 11,
            w: this.arenaMaxX - this.arenaMinX,
            h: 22
        };
    }

    GetActiveBeams() {
        return this.beamActive ? [this.GetBeamRect()] : [];
    }

    GetPhaseLevel() {
        return this.phase2 ? 2 : 1;
    }

    GetPhaseLabel() {
        return this.phase2 ? "OVERDRIVE" : "PHASE 1";
    }

    TakeDamage(amount, sourceLabel = "") {
        if (!this.active || this.defeated || this.state === 'dying' || this.state === 'intro' || this.invulnTimer > 0) {
            return false;
        }
        const isCrit = this.state === 'vulnerable';
        const dmg = isCrit ? amount + 1 : amount;
        this.hp = Math.max(0, this.hp - dmg);
        this.invulnTimer = 0.32;
        this.hitFlashTimer = 0.14;

        if (typeof game !== 'undefined' && game) {
            if (game.PlaySynth) game.PlaySynth('bossHit');
            if (game.SpawnBurst) {
                game.SpawnBurst(this.position.x, this.position.y, isCrit ? "#ffff00" : "#ff2a55", 16, { speed: 240, size: 4 });
            }
            if (game.SpawnShockwave) {
                game.SpawnShockwave(this.position.x, this.position.y, isCrit ? 90 : 62, isCrit ? "#ffff00" : "#ff2a55", 0.28);
            }
            if (game.SpawnFloatingText) {
                const label = isCrit ? `CRIT -${dmg}!` : `-${dmg}${sourceLabel ? " " + sourceLabel : ""}`;
                game.SpawnFloatingText(this.position.x, this.position.y - 46, label, isCrit ? "#ffff00" : "#ff6b93");
            }
            if (game.camera && game.camera.Shake) {
                game.camera.Shake(0.16, 52, isCrit ? 6 : 4);
            }
            game.hitStopTimer = Math.max(game.hitStopTimer || 0, 0.045);

            if (!this.phase2 && this.hp > 0 && this.hp <= 6) {
                this.phase2 = true;
                game.glitchTimer = 0.3;
                game.screenFlashColor = "#ff2a55";
                game.screenFlashAlpha = 0.32;
                if (game.PlaySynth) game.PlaySynth('bossWarn');
                if (game.SpawnFloatingText) {
                    game.SpawnFloatingText(this.position.x, this.position.y - 68, "OVERDRIVE PHASE 2!", "#facc15");
                }
            }
            if (game.UpdateBossHUD) game.UpdateBossHUD();
        }

        if (this.hp <= 0) {
            this.state = 'dying';
            this.stateTimer = 1.2;
            this.deathBoomTimer = 0;
            this.beamActive = false;
            this.beamWarning = false;
        }
        return true;
    }

    Update(deltaTime) {
        if (!this.active || this.defeated) return;
        const dt = deltaTime * GetEnemyScale();
        this.orbitAngle += dt * (this.phase2 ? 4.4 : 2.6);
        if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - deltaTime);
        if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - deltaTime);

        const player = (typeof game !== 'undefined' && game) ? game.player : null;
        const hoverY = this.floorY - 210;
        const centerX = (this.arenaMinX + this.arenaMaxX) / 2;

        if (this.state === 'intro') {
            this.stateTimer -= deltaTime;
            this.position.y += (hoverY - this.position.y) * Math.min(1, 5 * deltaTime);
            if (this.stateTimer <= 0) {
                this.state = 'hover';
                this.stateTimer = 0.85;
            }
            return;
        }

        if (this.state === 'dying') {
            this.stateTimer -= deltaTime;
            this.deathBoomTimer -= deltaTime;
            if (this.deathBoomTimer <= 0) {
                this.deathBoomTimer = 0.14;
                const ox = (Math.random() - 0.5) * 86;
                const oy = (Math.random() - 0.5) * 86;
                if (typeof game !== 'undefined' && game) {
                    game.SpawnBurst(this.position.x + ox, this.position.y + oy, Math.random() > 0.5 ? "#ff2a55" : "#facc15", 16, { speed: 260, size: 5 });
                    if (game.SpawnShockwave) game.SpawnShockwave(this.position.x + ox, this.position.y + oy, 75, "#facc15", 0.3);
                    if (game.camera && game.camera.Shake) game.camera.Shake(0.14, 52, 6);
                }
            }
            if (this.stateTimer <= 0) {
                this.defeated = true;
                this.active = false;
                if (typeof game !== 'undefined' && game && game.OnBossDefeated) {
                    game.OnBossDefeated();
                }
            }
            return;
        }

        this.stateTimer -= dt;

        if (this.state === 'hover') {
            this.beamActive = false;
            this.beamWarning = false;
            const desiredX = player
                ? Math.max(this.arenaMinX + 80, Math.min(this.arenaMaxX - 80, player.position.x))
                : centerX;
            this.position.x += (desiredX - this.position.x) * Math.min(1, 2.2 * dt);
            this.position.y += (hoverY + Math.sin(this.orbitAngle * 1.4) * 18 - this.position.y) * Math.min(1, 4.5 * dt);

            if (this.stateTimer <= 0) {
                const pattern = ['plasmaFan', 'laserSweep', 'coreSlam'][this.attackIndex % 3];
                this.attackIndex++;
                this.subStep = 0;
                this.state = pattern;
                if (pattern === 'plasmaFan') {
                    this.stateTimer = 0.48;
                } else if (pattern === 'laserSweep') {
                    this.beamSide = (player && player.position.x < centerX) ? 1 : -1;
                    this.beamY = (this.attackIndex % 2 === 0) ? (this.floorY - 38) : (this.floorY - 148);
                    this.stateTimer = 0.72;
                    this.beamWarning = true;
                } else if (pattern === 'coreSlam') {
                    this.targetX = player
                        ? Math.max(this.arenaMinX + 70, Math.min(this.arenaMaxX - 70, player.position.x))
                        : centerX;
                    this.stateTimer = 0.56;
                }
            }
        }
        else if (this.state === 'plasmaFan') {
            if (this.subStep === 0 && this.stateTimer <= 0) {
                this.subStep = 1;
                if (player && typeof game !== 'undefined' && game) {
                    const baseAngle = Math.atan2(player.position.y - this.position.y, player.position.x - this.position.x);
                    const count = this.phase2 ? 5 : 3;
                    const spread = this.phase2 ? 0.24 : 0.28;
                    const speed = this.phase2 ? 320 : 280;
                    for (let k = 0; k < count; k++) {
                        const offset = (k - (count - 1) / 2) * spread;
                        game.SpawnEnemyProjectile(
                            this.position.x,
                            this.position.y + 18,
                            Math.cos(baseAngle + offset) * speed,
                            Math.sin(baseAngle + offset) * speed
                        );
                    }
                    if (game.PlaySynth) game.PlaySynth('droneFire');
                }
                this.stateTimer = this.phase2 ? 0.48 : 0.62;
            } else if (this.subStep === 1 && this.stateTimer <= 0) {
                this.state = 'hover';
                this.stateTimer = this.phase2 ? 0.7 : 1.05;
            }
        }
        else if (this.state === 'laserSweep') {
            const edgeX = this.beamSide > 0 ? (this.arenaMaxX - 54) : (this.arenaMinX + 54);
            this.position.x += (edgeX - this.position.x) * Math.min(1, 7 * dt);
            this.position.y += (this.beamY - this.position.y) * Math.min(1, 7 * dt);

            if (this.subStep === 0 && this.stateTimer <= 0) {
                this.subStep = 1;
                this.beamWarning = false;
                this.beamActive = true;
                this.stateTimer = 0.85;
                if (typeof game !== 'undefined' && game) {
                    if (game.PlaySynth) game.PlaySynth('turretZap');
                    if (game.camera && game.camera.Shake) game.camera.Shake(0.18, 48, 4.5);
                }
            } else if (this.subStep === 1 && this.stateTimer <= 0) {
                this.beamActive = false;
                this.state = 'hover';
                this.stateTimer = this.phase2 ? 0.72 : 1.05;
            }
        }
        else if (this.state === 'coreSlam') {
            if (this.subStep === 0) {
                this.position.x += (this.targetX - this.position.x) * Math.min(1, 7 * dt);
                this.position.y += ((this.floorY - 270) - this.position.y) * Math.min(1, 7 * dt);
                if (this.stateTimer <= 0) {
                    this.subStep = 1;
                    this.stateTimer = 0.45;
                }
            } else if (this.subStep === 1) {
                this.position.y += 980 * dt;
                if (this.position.y >= this.floorY - 38) {
                    this.position.y = this.floorY - 38;
                    this.subStep = 2;
                    this.state = 'vulnerable';
                    this.stateTimer = this.phase2 ? 1.6 : 2.05;
                    if (typeof game !== 'undefined' && game) {
                        if (game.PlaySynth) game.PlaySynth('slamImpact');
                        if (game.camera && game.camera.Shake) game.camera.Shake(0.28, 52, 8);
                        if (game.SpawnShockwave) game.SpawnShockwave(this.position.x, this.floorY - 8, 125, "#ff2a55", 0.36);
                        if (game.SpawnFloatingText) game.SpawnFloatingText(this.position.x, this.position.y - 54, "VULNERABLE!", "#facc15");
                        // Two jumpable low-ground shockwave projectiles
                        const waveSpeed = this.phase2 ? 330 : 270;
                        game.SpawnEnemyProjectile(this.position.x - 42, this.floorY - 18, -waveSpeed, 0);
                        game.SpawnEnemyProjectile(this.position.x + 42, this.floorY - 18, waveSpeed, 0);
                    }
                }
            }
        }
        else if (this.state === 'vulnerable') {
            // Sits on the floor pulsing bright yellow so player can punish with stomp/dash/slam/gun
            this.position.y = this.floorY - 38;
            if (this.stateTimer <= 0) {
                this.state = 'hover';
                this.stateTimer = this.phase2 ? 0.65 : 0.95;
            }
        }
    }

    Draw(renderer) {
        if (!this.active && !this.defeated && this.state === 'dormant') {
            return;
        }
        if (this.defeated) return;
        const ctx = GetGameCtx(renderer);

        // Telegraph beam warning or firing horizontal laser sweep
        if (this.beamWarning) {
            const b = this.GetBeamRect();
            ctx.save();
            ctx.strokeStyle = Math.floor(performance.now() * 0.025) % 2 === 0 ? "#ff2a55" : "#facc15";
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 8]);
            ctx.beginPath();
            ctx.moveTo(b.x, this.beamY);
            ctx.lineTo(b.x + b.w, this.beamY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        } else if (this.beamActive) {
            const b = this.GetBeamRect();
            ctx.save();
            ctx.shadowColor = "#ff2a55";
            ctx.shadowBlur = 22;
            ctx.fillStyle = "rgba(255, 42, 85, 0.92)";
            ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(b.x, this.beamY - 4, b.w, 8);
            ctx.restore();
        }

        // Core Slam vertical warning column
        if (this.state === 'coreSlam' && this.subStep === 0) {
            ctx.save();
            ctx.fillStyle = "rgba(255, 42, 85, 0.16)";
            ctx.fillRect(this.targetX - 38, this.floorY - 340, 76, 340);
            ctx.strokeStyle = "#ff2a55";
            ctx.setLineDash([6, 6]);
            ctx.lineWidth = 2;
            ctx.strokeRect(this.targetX - 38, this.floorY - 340, 76, 340);
            ctx.setLineDash([]);
            ctx.restore();
        }

        const shakeX = (this.state === 'dying' || this.hitFlashTimer > 0) ? (Math.random() - 0.5) * 8 : 0;
        const shakeY = (this.state === 'dying') ? (Math.random() - 0.5) * 8 : 0;
        const cx = this.position.x + shakeX;
        const cy = this.position.y + shakeY;

        const isVulnerable = this.state === 'vulnerable';
        const accent = this.hitFlashTimer > 0
            ? "#ffffff"
            : (isVulnerable ? "#facc15" : (this.phase2 ? "#ff00ff" : "#ff2a55"));

        ctx.save();
        ctx.translate(cx, cy);

        // Orbiting energy shield fins
        for (let i = 0; i < 2; i++) {
            const ang = this.orbitAngle + i * Math.PI;
            const ox = Math.cos(ang) * 52;
            const oy = Math.sin(ang) * 18;
            ctx.fillStyle = "#0e1529";
            ctx.strokeStyle = accent;
            ctx.lineWidth = 2;
            ctx.shadowColor = accent;
            ctx.shadowBlur = 12;
            ctx.fillRect(ox - 10, oy - 6, 20, 12);
            ctx.strokeRect(ox - 10, oy - 6, 20, 12);
        }

        // Octagonal armored chassis
        const r = 36;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = this.hitFlashTimer > 0 ? "#ffffff" : "#11162b";
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 18;
        ctx.stroke();

        // Inner armor ring
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-20, -20, 40, 40);

        // Central pulsing core eye
        const eyePulse = 12 + Math.sin(performance.now() * (isVulnerable ? 0.025 : 0.01)) * 3;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(0, 0, eyePulse, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, eyePulse * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();

        // Phase 2 crackling arcs
        if (this.phase2 && this.hitFlashTimer <= 0) {
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1.5;
            for (let k = 0; k < 2; k++) {
                const a1 = this.orbitAngle * 1.9 + k * Math.PI;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a1) * 24, Math.sin(a1) * 24);
                ctx.lineTo(Math.cos(a1 + 0.35) * 42, Math.sin(a1 + 0.35) * 42);
                ctx.stroke();
            }
        }

        ctx.restore();
    }
}

class ApexBoss extends RectangleGO {
    constructor(cfg) {
        super(new Vector2(cfg.x, cfg.y), 86, 86, "#c084fc");
        this.name = cfg.name || "APEX OVERLORD";
        this.startX = cfg.x;
        this.startY = cfg.y;
        this.triggerX = cfg.triggerX;
        this.arenaMinX = cfg.arenaMinX;
        this.arenaMaxX = cfg.arenaMaxX;
        this.floorY = cfg.floorY;

        this.maxHp = 20;
        this.hp = 20;
        this.active = false;
        this.defeated = false;
        this.phase = 1; // 1 | 2 | 3

        this.state = 'dormant';
        this.stateTimer = 0;
        this.attackIndex = 0;
        this.subStep = 0;
        this.waveCount = 0;
        this.waveTimer = 0;
        this.spiralAngle = 0;
        this.invulnTimer = 0;
        this.hitFlashTimer = 0;
        this.orbitAngle = 0;

        this.targetX = cfg.x;
        this.dashSide = -1;
        this.dashRepeats = 0;
        this.crossY = cfg.floorY - 38;
        this.crossX = (cfg.arenaMinX + cfg.arenaMaxX) / 2;
        this.activeBeams = [];
        this.warningBeams = [];
        this.deathBoomTimer = 0;
    }

    Reset() {
        this.position.Set(this.startX, this.startY);
        this.hp = this.maxHp;
        this.active = false;
        this.defeated = false;
        this.phase = 1;
        this.state = 'dormant';
        this.stateTimer = 0;
        this.attackIndex = 0;
        this.subStep = 0;
        this.waveCount = 0;
        this.waveTimer = 0;
        this.invulnTimer = 0;
        this.hitFlashTimer = 0;
        this.activeBeams = [];
        this.warningBeams = [];
    }

    Activate() {
        if (this.active || this.defeated) return;
        this.active = true;
        this.state = 'intro';
        this.stateTimer = 0.95;
        this.position.Set((this.arenaMinX + this.arenaMaxX) / 2, this.floorY - 390);
        if (typeof game !== 'undefined' && game) {
            if (game.PlaySynth) game.PlaySynth('bossWarn');
            if (game.camera && game.camera.Shake) game.camera.Shake(0.42, 48, 7);
        }
    }

    GetActiveBeams() {
        return this.activeBeams;
    }

    GetPhaseLevel() {
        return this.phase;
    }

    GetPhaseLabel() {
        if (this.phase >= 3) return "SINGULARITY";
        if (this.phase === 2) return "PHASE 2";
        return "PHASE 1";
    }

    GetTempoScale() {
        if (this.phase >= 3) return 1.4;
        if (this.phase === 2) return 1.22;
        return 1.0;
    }

    TakeDamage(amount, sourceLabel = "") {
        if (!this.active || this.defeated || this.state === 'dying' || this.state === 'intro' || this.invulnTimer > 0) {
            return false;
        }
        const isCrit = this.state === 'vulnerable';
        const dmg = isCrit ? amount + 1 : amount;
        this.hp = Math.max(0, this.hp - dmg);
        this.invulnTimer = 0.28;
        this.hitFlashTimer = 0.14;

        if (typeof game !== 'undefined' && game) {
            if (game.PlaySynth) game.PlaySynth('bossHit');
            if (game.SpawnBurst) {
                game.SpawnBurst(this.position.x, this.position.y, isCrit ? "#facc15" : "#c084fc", 18, { speed: 260, size: 4 });
            }
            if (game.SpawnShockwave) {
                game.SpawnShockwave(this.position.x, this.position.y, isCrit ? 105 : 70, isCrit ? "#facc15" : "#c084fc", 0.3);
            }
            if (game.SpawnFloatingText) {
                const label = isCrit ? `CRIT -${dmg}!` : `-${dmg}${sourceLabel ? " " + sourceLabel : ""}`;
                game.SpawnFloatingText(this.position.x, this.position.y - 52, label, isCrit ? "#facc15" : "#e879f9");
            }
            if (game.camera && game.camera.Shake) {
                game.camera.Shake(0.16, 52, isCrit ? 6.5 : 4.5);
            }
            game.hitStopTimer = Math.max(game.hitStopTimer || 0, 0.045);

            if (this.phase === 1 && this.hp > 0 && this.hp <= 13) {
                this.phase = 2;
                game.glitchTimer = 0.32;
                game.screenFlashColor = "#c084fc";
                game.screenFlashAlpha = 0.3;
                if (game.PlaySynth) game.PlaySynth('bossWarn');
                if (game.SpawnFloatingText) game.SpawnFloatingText(this.position.x, this.position.y - 76, "APEX PHASE 2!", "#facc15");
            } else if (this.phase === 2 && this.hp > 0 && this.hp <= 6) {
                this.phase = 3;
                game.glitchTimer = 0.4;
                game.screenFlashColor = "#facc15";
                game.screenFlashAlpha = 0.36;
                if (game.PlaySynth) game.PlaySynth('bossWarn');
                if (game.SpawnFloatingText) game.SpawnFloatingText(this.position.x, this.position.y - 76, "SINGULARITY OVERDRIVE!", "#ffffff");
            }
            if (game.UpdateBossHUD) game.UpdateBossHUD();
        }

        if (this.hp <= 0) {
            this.state = 'dying';
            this.stateTimer = 1.5;
            this.deathBoomTimer = 0;
            this.activeBeams = [];
            this.warningBeams = [];
        }
        return true;
    }

    Update(deltaTime) {
        if (!this.active || this.defeated) return;
        const dt = deltaTime * GetEnemyScale();
        const tempo = this.GetTempoScale();
        this.orbitAngle += dt * (2.6 * tempo);
        if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - deltaTime);
        if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - deltaTime);

        const player = (typeof game !== 'undefined' && game) ? game.player : null;
        const centerX = (this.arenaMinX + this.arenaMaxX) / 2;
        const hoverY = this.floorY - 220;

        if (this.state === 'intro') {
            this.stateTimer -= deltaTime;
            this.position.y += (hoverY - this.position.y) * Math.min(1, 5 * deltaTime);
            if (this.stateTimer <= 0) {
                this.state = 'hover';
                this.stateTimer = 0.8;
            }
            return;
        }

        if (this.state === 'dying') {
            this.stateTimer -= deltaTime;
            this.deathBoomTimer -= deltaTime;
            if (this.deathBoomTimer <= 0) {
                this.deathBoomTimer = 0.13;
                const ox = (Math.random() - 0.5) * 105;
                const oy = (Math.random() - 0.5) * 105;
                if (typeof game !== 'undefined' && game) {
                    const col = Math.random() > 0.5 ? "#c084fc" : (Math.random() > 0.5 ? "#facc15" : "#ff2a55");
                    game.SpawnBurst(this.position.x + ox, this.position.y + oy, col, 18, { speed: 290, size: 5 });
                    if (game.SpawnShockwave) game.SpawnShockwave(this.position.x + ox, this.position.y + oy, 88, col, 0.32);
                    if (game.camera && game.camera.Shake) game.camera.Shake(0.16, 54, 7);
                }
            }
            if (this.stateTimer <= 0) {
                this.defeated = true;
                this.active = false;
                if (typeof game !== 'undefined' && game && game.OnBossDefeated) {
                    game.OnBossDefeated();
                }
            }
            return;
        }

        this.stateTimer -= dt * tempo;

        if (this.state === 'hover') {
            this.activeBeams = [];
            this.warningBeams = [];
            const desiredX = player
                ? Math.max(this.arenaMinX + 95, Math.min(this.arenaMaxX - 95, player.position.x))
                : centerX;
            this.position.x += (desiredX - this.position.x) * Math.min(1, 2.6 * dt * tempo);
            this.position.y += (hoverY + Math.sin(this.orbitAngle * 1.4) * 16 - this.position.y) * Math.min(1, 4.5 * dt);

            if (this.stateTimer <= 0) {
                const rot = this.phase === 1
                    ? ['spiralVolley', 'crossLaser', 'dashCharge']
                    : ['spiralVolley', 'meteorRain', 'crossLaser', 'apexSlam', 'dashCharge'];
                const next = rot[this.attackIndex % rot.length];
                this.attackIndex++;
                this.subStep = 0;
                this.state = next;
                this.activeBeams = [];
                this.warningBeams = [];

                if (next === 'spiralVolley') {
                    this.waveCount = 0;
                    this.waveTimer = 0.05;
                    this.spiralAngle = 0;
                    this.stateTimer = 0.45;
                } else if (next === 'crossLaser') {
                    this.crossY = (this.attackIndex % 2 === 0) ? (this.floorY - 38) : (this.floorY - 140);
                    this.crossX = player
                        ? Math.max(this.arenaMinX + 85, Math.min(this.arenaMaxX - 85, player.position.x))
                        : centerX;
                    this.warningBeams = [
                        { x: this.arenaMinX, y: this.crossY - 11, w: this.arenaMaxX - this.arenaMinX, h: 22 },
                        { x: this.crossX - 12, y: this.floorY - 460, w: 24, h: 460 }
                    ];
                    this.stateTimer = 0.72;
                } else if (next === 'dashCharge') {
                    this.dashSide = (player && player.position.x < centerX) ? 1 : -1;
                    this.dashRepeats = this.phase >= 3 ? 1 : 0;
                    this.stateTimer = 0.58;
                    if (typeof game !== 'undefined' && game && game.PlaySynth) game.PlaySynth('apexCharge');
                } else if (next === 'meteorRain') {
                    const cols = [0.16, 0.39, 0.62, 0.85];
                    this.warningBeams = cols.map((frac) => ({
                        x: this.arenaMinX + (this.arenaMaxX - this.arenaMinX) * frac - 16,
                        y: this.floorY - 460,
                        w: 32,
                        h: 460
                    }));
                    this.stateTimer = 0.65;
                    if (typeof game !== 'undefined' && game && game.PlaySynth) game.PlaySynth('meteorDrop');
                } else if (next === 'apexSlam') {
                    this.targetX = player
                        ? Math.max(this.arenaMinX + 75, Math.min(this.arenaMaxX - 75, player.position.x))
                        : centerX;
                    this.stateTimer = 0.52;
                }
            }
        }
        else if (this.state === 'spiralVolley') {
            this.position.x += (centerX - this.position.x) * Math.min(1, 3.8 * dt);
            this.position.y += (hoverY - this.position.y) * Math.min(1, 3.8 * dt);
            if (this.subStep === 0 && this.stateTimer <= 0) {
                this.subStep = 1;
                this.waveTimer = 0;
            } else if (this.subStep === 1) {
                this.waveTimer -= dt;
                const maxWaves = this.phase >= 2 ? 4 : 3;
                if (this.waveTimer <= 0 && this.waveCount < maxWaves) {
                    this.waveTimer = this.phase >= 3 ? 0.18 : 0.22;
                    this.waveCount++;
                    const spd = 250 + this.phase * 18;
                    if (typeof game !== 'undefined' && game) {
                        for (let k = 0; k < 4; k++) {
                            const ang = this.spiralAngle + (k * Math.PI) / 2;
                            game.SpawnEnemyProjectile(
                                this.position.x,
                                this.position.y,
                                Math.cos(ang) * spd,
                                Math.sin(ang) * spd
                            );
                        }
                        if (game.PlaySynth) game.PlaySynth('droneFire');
                    }
                    this.spiralAngle += 0.48;
                }
                if (this.waveCount >= maxWaves && this.waveTimer <= -0.25) {
                    this.state = 'hover';
                    this.stateTimer = this.phase >= 3 ? 0.6 : 0.85;
                }
            }
        }
        else if (this.state === 'crossLaser') {
            this.position.x += (this.crossX - this.position.x) * Math.min(1, 5.5 * dt);
            this.position.y += (this.crossY - this.position.y) * Math.min(1, 5.5 * dt);
            if (this.subStep === 0 && this.stateTimer <= 0) {
                this.subStep = 1;
                this.activeBeams = this.warningBeams.slice();
                this.warningBeams = [];
                this.stateTimer = 0.85;
                if (typeof game !== 'undefined' && game) {
                    if (game.PlaySynth) game.PlaySynth('turretZap');
                    if (game.camera && game.camera.Shake) game.camera.Shake(0.2, 50, 5.5);
                }
            } else if (this.subStep === 1 && this.stateTimer <= 0) {
                this.activeBeams = [];
                this.state = 'hover';
                this.stateTimer = this.phase >= 3 ? 0.58 : 0.85;
            }
        }
        else if (this.state === 'meteorRain') {
            this.position.y += ((this.floorY - 260) - this.position.y) * Math.min(1, 5 * dt);
            if (this.subStep === 0 && this.stateTimer <= 0) {
                this.subStep = 1;
                this.activeBeams = this.warningBeams.slice();
                this.warningBeams = [];
                this.stateTimer = 0.55;
                if (typeof game !== 'undefined' && game) {
                    if (game.PlaySynth) game.PlaySynth('slamImpact');
                    if (game.camera && game.camera.Shake) game.camera.Shake(0.22, 52, 6.5);
                }
            } else if (this.subStep === 1 && this.stateTimer <= 0) {
                this.activeBeams = [];
                this.state = 'hover';
                this.stateTimer = this.phase >= 3 ? 0.55 : 0.8;
            }
        }
        else if (this.state === 'dashCharge') {
            const chargeY = this.floorY - 46;
            if (this.subStep === 0) {
                const startEdge = this.dashSide > 0 ? (this.arenaMaxX - 58) : (this.arenaMinX + 58);
                this.position.x += (startEdge - this.position.x) * Math.min(1, 8 * dt);
                this.position.y += (chargeY - this.position.y) * Math.min(1, 8 * dt);
                if (this.stateTimer <= 0) this.subStep = 1;
            } else if (this.subStep === 1) {
                const dir = this.dashSide > 0 ? -1 : 1;
                this.position.x += dir * 680 * dt;
                this.position.y = chargeY;
                const endEdge = dir > 0 ? (this.arenaMaxX - 58) : (this.arenaMinX + 58);
                if ((dir > 0 && this.position.x >= endEdge) || (dir < 0 && this.position.x <= endEdge)) {
                    this.position.x = endEdge;
                    if (typeof game !== 'undefined' && game) {
                        if (game.PlaySynth) game.PlaySynth('slamImpact');
                        if (game.camera && game.camera.Shake) game.camera.Shake(0.2, 50, 6.5);
                        if (game.SpawnShockwave) game.SpawnShockwave(this.position.x, this.position.y, 90, "#facc15", 0.3);
                    }
                    if (this.dashRepeats > 0) {
                        this.dashRepeats--;
                        this.dashSide = -this.dashSide;
                        this.subStep = 0;
                        this.stateTimer = 0.42;
                        if (typeof game !== 'undefined' && game && game.PlaySynth) game.PlaySynth('apexCharge');
                    } else {
                        this.state = 'vulnerable';
                        this.stateTimer = this.phase >= 3 ? 1.3 : (this.phase === 2 ? 1.45 : 1.7);
                        if (typeof game !== 'undefined' && game && game.SpawnFloatingText) {
                            game.SpawnFloatingText(this.position.x, this.position.y - 58, "VULNERABLE!", "#facc15");
                        }
                    }
                }
            }
        }
        else if (this.state === 'apexSlam') {
            if (this.subStep === 0) {
                this.position.x += (this.targetX - this.position.x) * Math.min(1, 7.5 * dt);
                this.position.y += ((this.floorY - 275) - this.position.y) * Math.min(1, 7.5 * dt);
                if (this.stateTimer <= 0) this.subStep = 1;
            } else if (this.subStep === 1) {
                this.position.y += 1080 * dt;
                if (this.position.y >= this.floorY - 43) {
                    this.position.y = this.floorY - 43;
                    this.state = 'vulnerable';
                    this.stateTimer = this.phase >= 3 ? 1.3 : 1.5;
                    if (typeof game !== 'undefined' && game) {
                        if (game.PlaySynth) game.PlaySynth('slamImpact');
                        if (game.camera && game.camera.Shake) game.camera.Shake(0.3, 52, 8.5);
                        if (game.SpawnShockwave) game.SpawnShockwave(this.position.x, this.floorY - 8, 145, "#c084fc", 0.38);
                        if (game.SpawnFloatingText) game.SpawnFloatingText(this.position.x, this.position.y - 58, "VULNERABLE!", "#facc15");
                        const ws = this.phase >= 3 ? 340 : 290;
                        game.SpawnEnemyProjectile(this.position.x - 44, this.floorY - 18, -ws, 0);
                        game.SpawnEnemyProjectile(this.position.x + 44, this.floorY - 18, ws, 0);
                        game.SpawnEnemyProjectile(this.position.x - 24, this.floorY - 36, -ws * 0.65, -ws * 0.65);
                        game.SpawnEnemyProjectile(this.position.x + 24, this.floorY - 36, ws * 0.65, -ws * 0.65);
                    }
                }
            }
        }
        else if (this.state === 'vulnerable') {
            this.position.y = this.floorY - 43;
            if (this.stateTimer <= 0) {
                this.state = 'hover';
                this.stateTimer = this.phase >= 3 ? 0.52 : 0.78;
            }
        }
    }

    Draw(renderer) {
        if (!this.active && !this.defeated && this.state === 'dormant') return;
        if (this.defeated) return;
        const ctx = GetGameCtx(renderer);

        for (let i = 0; i < this.warningBeams.length; i++) {
            const b = this.warningBeams[i];
            const flash = Math.floor(performance.now() * 0.028) % 2 === 0;
            ctx.save();
            ctx.fillStyle = flash ? "rgba(250, 204, 21, 0.14)" : "rgba(192, 132, 252, 0.14)";
            ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.strokeStyle = flash ? "#facc15" : "#ff2a55";
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 6]);
            ctx.strokeRect(b.x, b.y, b.w, b.h);
            ctx.setLineDash([]);
            ctx.restore();
        }

        for (let i = 0; i < this.activeBeams.length; i++) {
            const b = this.activeBeams[i];
            ctx.save();
            ctx.shadowColor = this.phase >= 3 ? "#facc15" : "#c084fc";
            ctx.shadowBlur = 22;
            ctx.fillStyle = this.phase >= 3 ? "rgba(255, 42, 85, 0.92)" : "rgba(192, 132, 252, 0.9)";
            ctx.fillRect(b.x, b.y, b.w, b.h);
            ctx.fillStyle = "#ffffff";
            if (b.w > b.h) ctx.fillRect(b.x, b.y + b.h / 2 - 3, b.w, 6);
            else ctx.fillRect(b.x + b.w / 2 - 3, b.y, 6, b.h);
            ctx.restore();
        }

        if (this.state === 'dashCharge' && this.subStep === 0) {
            const laneY = this.floorY - 46;
            ctx.save();
            ctx.fillStyle = "rgba(255, 42, 85, 0.16)";
            ctx.fillRect(this.arenaMinX, laneY - 38, this.arenaMaxX - this.arenaMinX, 76);
            ctx.strokeStyle = "#facc15";
            ctx.setLineDash([10, 8]);
            ctx.lineWidth = 2;
            ctx.strokeRect(this.arenaMinX, laneY - 38, this.arenaMaxX - this.arenaMinX, 76);
            ctx.setLineDash([]);
            ctx.restore();
        }

        if (this.state === 'apexSlam' && this.subStep === 0) {
            ctx.save();
            ctx.fillStyle = "rgba(192, 132, 252, 0.18)";
            ctx.fillRect(this.targetX - 43, this.floorY - 360, 86, 360);
            ctx.strokeStyle = "#c084fc";
            ctx.setLineDash([6, 6]);
            ctx.lineWidth = 2;
            ctx.strokeRect(this.targetX - 43, this.floorY - 360, 86, 360);
            ctx.setLineDash([]);
            ctx.restore();
        }

        const shakeX = (this.state === 'dying' || this.hitFlashTimer > 0) ? (Math.random() - 0.5) * 9 : 0;
        const shakeY = (this.state === 'dying') ? (Math.random() - 0.5) * 9 : 0;
        const isVulnerable = this.state === 'vulnerable';
        const accent = this.hitFlashTimer > 0
            ? "#ffffff"
            : (isVulnerable ? "#facc15" : (this.phase >= 3 ? "#f43f5e" : (this.phase === 2 ? "#ff00ff" : "#c084fc")));

        ctx.save();
        ctx.translate(this.position.x + shakeX, this.position.y + shakeY);

        if (this.phase >= 2 && this.hitFlashTimer <= 0) {
            const auraR = 54 + Math.sin(performance.now() * 0.015) * 6;
            ctx.strokeStyle = this.phase >= 3 ? "rgba(250, 204, 21, 0.55)" : "rgba(192, 132, 252, 0.45)";
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 8]);
            ctx.beginPath();
            ctx.arc(0, 0, auraR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        for (let i = 0; i < 4; i++) {
            const ang = this.orbitAngle + (i * Math.PI) / 2;
            const ox = Math.cos(ang) * 58;
            const oy = Math.sin(ang) * 32;
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(ang + Math.PI / 4);
            ctx.fillStyle = "#0e1026";
            ctx.strokeStyle = accent;
            ctx.lineWidth = 2;
            ctx.shadowColor = accent;
            ctx.shadowBlur = 12;
            ctx.fillRect(-7, -7, 14, 14);
            ctx.strokeRect(-7, -7, 14, 14);
            ctx.restore();
        }

        const r = 42;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const rad = i % 2 === 0 ? r + 4 : r - 6;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = this.hitFlashTimer > 0 ? "#ffffff" : "#0b0818";
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 20;
        ctx.stroke();

        ctx.save();
        ctx.rotate(-this.orbitAngle * 0.9);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = this.phase >= 3 ? "#facc15" : "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-22, -22, 44, 44);
        ctx.restore();

        const eyePulse = 13 + Math.sin(performance.now() * (isVulnerable ? 0.028 : 0.012)) * 3.5;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(0, 0, eyePulse, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, eyePulse * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();

        if (this.phase >= 3 && this.hitFlashTimer <= 0) {
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 1.8;
            for (let k = 0; k < 4; k++) {
                const a1 = this.orbitAngle * 2.2 + (k * Math.PI) / 2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a1) * 24, Math.sin(a1) * 24);
                ctx.lineTo(Math.cos(a1 + 0.3) * 52, Math.sin(a1 + 0.3) * 52);
                ctx.stroke();
            }
        }

        ctx.restore();
    }
}
