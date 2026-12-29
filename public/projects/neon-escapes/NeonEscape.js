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
    }

    Start() {
        this.lookAheadX = this.target.facingRight ? 70 : -70;
        this.position.Set(
            Math.max(this.minX, Math.min(this.maxX, this.target.position.x - canvas.width / 2 + this.lookAheadX)),
            Math.max(this.minY, Math.min(this.maxY, this.target.position.y - canvas.height / 2 - 20))
        );
    }

    Update(deltaTime) {
        const desiredLook = this.target.facingRight ? 75 : -75;
        this.lookAheadX += (desiredLook - this.lookAheadX) * Math.min(1, 5.2 * deltaTime);

        this.targetPosition.x = this.target.position.x - canvas.width / 2 + this.lookAheadX;
        this.targetPosition.y = this.target.position.y - canvas.height / 2 - 24;

        if (this.targetPosition.x < this.minX) this.targetPosition.x = this.minX;
        if (this.targetPosition.x > this.maxX) this.targetPosition.x = this.maxX;
        if (this.targetPosition.y < this.minY) this.targetPosition.y = this.minY;
        if (this.targetPosition.y > this.maxY) this.targetPosition.y = this.maxY;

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
    constructor(x, y, w, h, colorStr, isGoal, moveX = 0, moveY = 0, speed = 0, isCrumble = false) {
        super(new Vector2(x, y), w, h, colorStr);
        this.neonColor = colorStr || "#00f3ff";
        this.isGoal = Boolean(isGoal);
        this.isCrumble = Boolean(isCrumble);

        this.startX = x;
        this.startY = y;
        this.moveX = moveX;
        this.moveY = moveY;
        this.speed = speed;
        this.time = 0;
        this.dx = 0;
        this.dy = 0;

        // Crumble hazard state machine
        this.crumbleState = 'solid'; // 'solid' | 'shaking' | 'fallen'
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
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');
        const shakeX = this.crumbleState === 'shaking' ? (Math.random() - 0.5) * 6 : 0;
        const shakeY = this.crumbleState === 'shaking' ? (Math.random() - 0.5) * 3 : 0;
        const left = this.position.x - this.width / 2 + shakeX;
        const top = this.position.y - this.height / 2 + shakeY;

        ctx.save();

        // Fallen crumble wireframe ghost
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

        // Animated exit portal beam on Goal platform
        if (this.isGoal) {
            const pulse = 0.2 + Math.sin(performance.now() * 0.006) * 0.08;
            const beamGrad = ctx.createLinearGradient(0, top - 280, 0, top);
            beamGrad.addColorStop(0, "rgba(8, 255, 16, 0)");
            beamGrad.addColorStop(1, `rgba(8, 255, 16, ${pulse + 0.16})`);
            ctx.fillStyle = beamGrad;
            ctx.fillRect(left + 40, top - 280, this.width - 80, 280);

            ctx.fillStyle = "#08ff10";
            ctx.shadowColor = "#08ff10";
            ctx.shadowBlur = 14;
            ctx.fillRect(left + 38, top - 90, 6, 90);
            ctx.fillRect(left + this.width - 44, top - 90, 6, 90);

            ctx.font = "11px 'Press Start 2P', monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = "#ffffff";
            ctx.fillText("ESCAPE EXIT", this.position.x, top - 108 + Math.sin(performance.now() * 0.005) * 4);
            ctx.shadowBlur = 0;
        }

        // Cyber-hull dark body
        const edgeColor = this.crumbleState === 'shaking' ? "#ff2a55" : (this.reformFlash > 0 ? "#ffffff" : this.neonColor);
        ctx.fillStyle = this.isCrumble ? "#16111c" : "#0b0d18";
        ctx.fillRect(left, top, this.width, this.height);

        // Inner hull segments (crumble platforms get amber hazard stripes)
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

        // Neon top energy edge
        ctx.fillStyle = edgeColor;
        ctx.shadowColor = edgeColor;
        ctx.shadowBlur = 12;
        ctx.fillRect(left, top, this.width, 4);
        ctx.shadowBlur = 0;

        // Crisp border
        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(left + 0.5, top + 0.5, this.width - 1, this.height - 1);

        // Top white hairline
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
        this.position.x += this.speed * this.direction * deltaTime;

        if (this.position.x > this.startX + this.patrolWidth / 2) {
            this.position.x = this.startX + this.patrolWidth / 2;
            this.direction = -1;
        } else if (this.position.x < this.startX - this.patrolWidth / 2) {
            this.position.x = this.startX - this.patrolWidth / 2;
            this.direction = 1;
        }

        if (this.img) {
            this.frameTimer += deltaTime;
            if (this.frameTimer >= this.animSpeed) {
                this.frameTimer = 0;
                this.currentFrame++;
                if (this.currentFrame >= this.frames) {
                    this.currentFrame = 0;
                }
            }
        }
    }

    Draw(renderer) {
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');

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
    }

    Update(deltaTime) {
        this.position.x += this.vx * deltaTime;
        this.position.y += this.vy * deltaTime;
        this.life -= deltaTime;
        if (this.life <= 0) this.expired = true;
    }

    Draw(renderer) {
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');
        ctx.save();
        ctx.shadowColor = "#ff2a55";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(this.position.x, this.position.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#ff2a55";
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
        this.hoverPhase += deltaTime * 3.5;
        this.position.y = this.baseY + Math.sin(this.hoverPhase) * 14;

        this.frameTimer += deltaTime;
        if (this.frameTimer >= 0.09) {
            this.frameTimer = 0;
            this.currentFrame = (this.currentFrame + 1) % 4;
        }

        if (this.aimTimer > 0) {
            this.aimTimer -= deltaTime;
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

        // Patrol smoothly horizontally
        this.position.x += this.speed * this.direction * deltaTime;
        if (this.position.x > this.startX + this.patrolWidth / 2) {
            this.position.x = this.startX + this.patrolWidth / 2;
            this.direction = -1;
        } else if (this.position.x < this.startX - this.patrolWidth / 2) {
            this.position.x = this.startX - this.patrolWidth / 2;
            this.direction = 1;
        }

        // Acquire player and start 0.5s telegraph aim
        if (this.cooldownTimer > 0) {
            this.cooldownTimer -= deltaTime;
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
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');

        // Telegraph laser sightline before firing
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

        // Rhythmic state machine: idle (1.6s) -> warn (0.55s) -> firing (0.85s)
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
        this.timer = (this.timer + deltaTime) % this.cycleDuration;
        this.prevState = this.state;

        if (this.timer < 1.6) {
            this.state = 'idle';
        } else if (this.timer < 2.15) {
            this.state = 'warn';
        } else {
            this.state = 'firing';
        }

        if (this.prevState !== 'firing' && this.state === 'firing') {
            if (typeof game !== 'undefined' && game && game.player && Math.abs(game.player.position.x - this.position.x) < 620) {
                game.PlaySynth('turretZap');
            }
        }
    }

    Draw(renderer) {
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');
        const beam = this.GetBeamRect();
        const beamMidY = beam.y + beam.h / 2;

        // Warning sightline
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
        }
        // Active deadly laser beam
        else if (this.state === 'firing') {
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

        this.state = 'patrol'; // 'patrol' | 'windup' | 'charge' | 'recover'
        this.stateTimer = 0;
    }

    Update(deltaTime) {
        const animStep = this.state === 'charge' ? 0.05 : 0.12;
        if (this.state !== 'windup') {
            this.frameTimer += deltaTime;
            if (this.frameTimer >= animStep) {
                this.frameTimer = 0;
                this.currentFrame = (this.currentFrame + 1) % 4;
            }
        }

        const minX = this.startX - this.patrolWidth / 2;
        const maxX = this.startX + this.patrolWidth / 2;

        if (this.state === 'patrol') {
            this.position.x += this.baseSpeed * this.direction * deltaTime;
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
            this.stateTimer -= deltaTime;
            if (this.stateTimer <= 0) {
                this.state = 'charge';
                this.stateTimer = 0.72;
                if (typeof game !== 'undefined' && game && game.SpawnDust) {
                    game.SpawnDust(this.position.x, this.surfaceY, 6, "#ff2e88");
                }
            }
        } else if (this.state === 'charge') {
            this.stateTimer -= deltaTime;
            this.position.x += this.baseSpeed * 2.6 * this.direction * deltaTime;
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
            this.stateTimer -= deltaTime;
            if (this.stateTimer <= 0) {
                this.state = 'patrol';
            }
        }
    }

    Draw(renderer) {
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');

        // Alert icon during windup telegraph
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
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');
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
        const colors = { doubleJump: "#00ff88", invincibility: "#ffff00", gun: "#00f3ff" };
        super(new Vector2(x, y), 32, 32, colors[type] || "#00f3ff");
        this.baseY = y;
        this.bobPhase = Math.random() * Math.PI * 2;
        this.type = type;
        this.img = img;
        this.neonColor = colors[type] || "#00f3ff";
    }

    Update(deltaTime) {
        this.bobPhase += deltaTime * 3.2;
        this.position.y = this.baseY + Math.sin(this.bobPhase) * 6;
    }

    Draw(renderer) {
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');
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
            renderer.DrawFillBasicRectangle(this.position.x - this.width / 2, this.position.y - this.height / 2, this.width, this.height, this.neonColor);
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
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');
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
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');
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
    }

    Update(deltaTime) {
        this.phase += deltaTime * 3.8;
        this.position.y = this.baseY + Math.sin(this.phase) * 4.5;
    }

    Draw(renderer) {
        const ctx = renderer.ctx || document.getElementById('myCanvas').getContext('2d');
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
    2: "assets/level2.json"
};

const STAGE_NAMES = {
    1: "NEON SKYLINE",
    2: "CORE OVERDRIVE"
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
        this.currentSector = 0;
        this.goalX = 10300;
        this.activeCheckpoint = { x: 200, y: 370 };
        this.checkpointPercents = [];

        this.hitStopTimer = 0;
        this.deathTimer = 0;
        this.comboCount = 0;
        this.comboTimer = 0;
        this.shardStreak = 0;
        this.shardStreakTimer = 0;
        this.particles = [];
        this.floatingTexts = [];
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

        try {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            this.LoadAudioBuffer("assets/sounds/music.wav", (buf) => { this.bgmBuffer = buf; });
            this.LoadAudioBuffer("assets/sounds/jump.wav", (buf) => { this.sfxBuffers.jump = buf; });
            this.LoadAudioBuffer("assets/sounds/shoot.wav", (buf) => { this.sfxBuffers.shoot = buf; });
            this.LoadAudioBuffer("assets/sounds/stomp.wav", (buf) => { this.sfxBuffers.stomp = buf; });
            this.LoadAudioBuffer("assets/sounds/powerup.wav", (buf) => { this.sfxBuffers.powerup = buf; });
        } catch (err) {
            this.audioCtx = null;
        }
    }

    GetSectorThemes() {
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

    PlaySynth(type) {
        if (this.muted || !this.audioCtx) return;
        if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});

        const now = this.audioCtx.currentTime;
        const playTone = (freqStart, freqEnd, dur, wave, vol, delay = 0) => {
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.type = wave;
            osc.frequency.setValueAtTime(freqStart, now + delay);
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + delay + dur);
            gain.gain.setValueAtTime(vol, now + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start(now + delay);
            osc.stop(now + delay + dur);
        };

        if (type === 'shard') {
            const pitchBoost = Math.min(8, this.shardStreak) * 45;
            playTone(620 + pitchBoost, 960 + pitchBoost, 0.09, 'triangle', 0.16);
        } else if (type === 'bounce') {
            playTone(190, 680, 0.18, 'sawtooth', 0.14);
        } else if (type === 'dash') {
            playTone(540, 180, 0.11, 'sawtooth', 0.13);
        } else if (type === 'droneFire') {
            playTone(680, 210, 0.13, 'square', 0.08);
        } else if (type === 'turretZap') {
            playTone(880, 160, 0.22, 'sawtooth', 0.09);
        } else if (type === 'chargerAlert') {
            playTone(420, 660, 0.09, 'square', 0.09, 0);
            playTone(660, 880, 0.1, 'square', 0.09, 0.09);
        } else if (type === 'crumble') {
            playTone(160, 58, 0.22, 'sawtooth', 0.14);
        } else if (type === 'checkpoint') {
            playTone(440, 440, 0.14, 'triangle', 0.18, 0);
            playTone(659, 659, 0.18, 'triangle', 0.18, 0.09);
            playTone(880, 880, 0.28, 'triangle', 0.18, 0.18);
        } else if (type === 'winFanfare') {
            playTone(523, 523, 0.14, 'triangle', 0.18, 0);
            playTone(659, 659, 0.14, 'triangle', 0.18, 0.12);
            playTone(784, 784, 0.14, 'triangle', 0.18, 0.24);
            playTone(1046, 1046, 0.36, 'triangle', 0.2, 0.36);
        } else if (type === 'death') {
            playTone(320, 75, 0.34, 'sawtooth', 0.18);
        }
    }

    ToggleMute() {
        this.muted = !this.muted;
        const btn = document.getElementById('mute-btn');
        if (btn) {
            btn.innerText = this.muted ? "MUTED" : "SFX ON";
            btn.classList.toggle('muted', this.muted);
        }
        if (this.bgmGain) {
            const slider = document.getElementById('volume-slider');
            const vol = slider ? parseFloat(slider.value) : 0.4;
            this.bgmGain.gain.value = this.muted ? 0 : vol;
        }
    }

    PlayBGM() {
        if (this.isBgmPlaying || !this.bgmBuffer || !this.audioCtx) return;
        if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});

        this.bgmSource = this.audioCtx.createBufferSource();
        this.bgmSource.buffer = this.bgmBuffer;
        this.bgmSource.loop = true;

        this.bgmGain = this.audioCtx.createGain();
        let slider = document.getElementById('volume-slider');
        const targetVol = slider ? parseFloat(slider.value) : 0.4;
        this.bgmGain.gain.value = this.muted ? 0 : targetVol;

        if (slider) {
            slider.oninput = (e) => {
                if (this.bgmGain && !this.muted) {
                    this.bgmGain.gain.value = parseFloat(e.target.value);
                }
            };
        }

        this.bgmSource.connect(this.bgmGain);
        this.bgmGain.connect(this.audioCtx.destination);
        this.bgmSource.start(0);
        this.isBgmPlaying = true;
    }

    StopBGM() {
        if (this.bgmSource && this.isBgmPlaying) {
            try { this.bgmSource.stop(); } catch (e) {}
            try { this.bgmSource.disconnect(); } catch (e) {}
            this.isBgmPlaying = false;
        }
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
        if (this.particles.length > 200) {
            this.particles.splice(0, this.particles.length - 200);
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

    SpawnFloatingText(x, y, text, color = "#ffff00") {
        this.floatingTexts.push({
            x: x,
            y: y,
            text: text,
            color: color,
            life: 0.78,
            maxLife: 0.78
        });
        if (this.floatingTexts.length > 24) {
            this.floatingTexts.shift();
        }
    }

    SpawnEnemyProjectile(x, y, vx, vy) {
        this.gameObjects.push(new EnemyProjectile(x, y, vx, vy));
    }

    OnPlayerShoot(x, y, facingRight) {
        this.SpawnBurst(x, y, "#00f3ff", 6, { speed: 150, size: 3, gravity: 0, life: 0.18 });
        if (this.camera && this.camera.Shake) {
            this.camera.Shake(0.08, 45, 2.2);
        }
        if (this.player) {
            this.player.velocity.x += facingRight ? -45 : 45;
        }
    }

    SelectStage(stageNum) {
        this.currentStage = stageNum === 2 ? 2 : 1;
        const b1 = document.getElementById('stage-btn-1');
        const b2 = document.getElementById('stage-btn-2');
        if (b1) b1.classList.toggle('selected', this.currentStage === 1);
        if (b2) b2.classList.toggle('selected', this.currentStage === 2);
        const startBtn = document.getElementById('start-btn');
        if (startBtn) startBtn.innerText = `PLAY STAGE 0${this.currentStage}`;
    }

    UpdateStageRecordsUI() {
        [1, 2].forEach((stageNum) => {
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
        const pct = Math.max(0, Math.min(100, ((this.player.position.x - 200) / (this.goalX - 200)) * 100));
        const fill = document.getElementById('progress-fill');
        const label = document.getElementById('progress-pct');
        if (fill) fill.style.width = `${pct.toFixed(1)}%`;
        if (label) label.innerText = `${Math.round(pct)}%`;

        const themes = this.GetSectorThemes();
        const theme = themes[this.currentSector] || themes[0];
        const sectorEl = document.getElementById('sector-label');
        if (sectorEl) {
            sectorEl.innerText = theme.label;
            sectorEl.style.color = theme.ember;
        }

        const dashFill = document.getElementById('dash-fill');
        if (dashFill) {
            const ready = this.player.dashReadyPct;
            dashFill.style.width = `${Math.round(ready * 100)}%`;
            dashFill.style.background = ready >= 1 ? "#00f3ff" : "#ff2e88";
        }
    }

    Start() {
        super.Start();
        const invUI = document.getElementById('inventory-ui');
        if (invUI) invUI.style.display = 'none';

        const b1 = document.getElementById('stage-btn-1');
        if (b1) b1.onclick = () => this.SelectStage(1);
        const b2 = document.getElementById('stage-btn-2');
        if (b2) b2.onclick = () => this.SelectStage(2);

        const startBtn = document.getElementById('start-btn');
        if (startBtn) startBtn.onclick = () => this.StartGame(this.currentStage);

        const restartBtn = document.getElementById('restart-btn');
        if (restartBtn) restartBtn.onclick = () => this.StartGame(this.currentStage);

        const nextStageBtn = document.getElementById('next-stage-btn');
        if (nextStageBtn) nextStageBtn.onclick = () => this.StartGame(2);

        const winMenuBtn = document.getElementById('win-menu-btn');
        if (winMenuBtn) winMenuBtn.onclick = () => this.QuitGame();

        const resumeBtn = document.getElementById('resume-btn');
        if (resumeBtn) resumeBtn.onclick = () => this.ResumeGame();

        const pauseRestartBtn = document.getElementById('pause-restart-btn');
        if (pauseRestartBtn) pauseRestartBtn.onclick = () => this.StartGame(this.currentStage);

        const quitBtn = document.getElementById('quit-btn');
        if (quitBtn) quitBtn.onclick = () => this.QuitGame();

        const muteBtn = document.getElementById('mute-btn');
        if (muteBtn) muteBtn.onclick = () => this.ToggleMute();

        this.SelectStage(1);
        this.UpdateStageRecordsUI();
    }

    async StartGame(stageNum = this.currentStage) {
        this.currentStage = stageNum === 2 ? 2 : 1;
        this.SelectStage(this.currentStage);

        document.getElementById('main-menu').style.display = 'none';
        document.getElementById('win-menu').style.display = 'none';
        document.getElementById('pause-menu').style.display = 'none';
        document.getElementById('game-ui').style.display = 'grid';

        const invUI = document.getElementById('inventory-ui');
        if (invUI) invUI.style.display = 'flex';

        this.score = 0;
        this.timeElapsed = 0;
        this.enemiesKilled = 0;
        this.shardsCollected = 0;
        this.totalShards = 0;
        this.deaths = 0;
        this.currentSector = 0;
        this.isPaused = false;
        this.hitStopTimer = 0;
        this.deathTimer = 0;
        this.comboCount = 0;
        this.comboTimer = 0;
        this.shardStreak = 0;
        this.shardStreakTimer = 0;
        this.activeCheckpoint = { x: 200, y: 370 };
        this.particles = [];
        this.floatingTexts = [];
        this.checkpointPercents = [];

        document.getElementById('score-val').innerText = "0";
        document.getElementById('time-val').innerText = "0.0";
        const comboEl = document.getElementById('combo-badge');
        if (comboEl) comboEl.style.display = 'none';

        this.gameObjects = [];

        try {
            const url = STAGE_FILES[this.currentStage] || STAGE_FILES[1];
            const response = await fetch(url);
            const data = await response.json();

            this.stageTheme = data.theme || (this.currentStage === 2 ? "overdrive" : "skyline");
            this.stageTitle = data.title || STAGE_NAMES[this.currentStage];

            if (data.platforms) {
                data.platforms.forEach(p => {
                    if (p.isGoal) this.goalX = p.x;
                    this.gameObjects.push(new NeonPlatform(p.x, p.y, p.width, p.height, p.color, p.isGoal, p.moveX, p.moveY, p.speed, p.isCrumble));
                });
            }

            if (data.checkpoints) {
                data.checkpoints.forEach((cp, idx) => {
                    const beacon = new CheckpointBeacon(cp.x, cp.y, cp.sector || idx + 1, cp.label);
                    beacon.tickIndex = idx;
                    this.gameObjects.push(beacon);
                    const pct = Math.max(0, Math.min(100, ((cp.x - 200) / (this.goalX - 200)) * 100));
                    this.checkpointPercents.push({ x: cp.x, pct });
                });
            }
            this.RenderProgressTicks();

            if (data.bouncePads) {
                data.bouncePads.forEach(b => {
                    this.gameObjects.push(new BouncePad(b.x, b.y, b.width, b.height, b.power));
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
                    let loadedImg = null;
                    if (p.type === 'doubleJump') loadedImg = this.graphicAssets.itemDoubleJump.img;
                    if (p.type === 'gun') loadedImg = this.graphicAssets.itemGun.img;
                    if (p.type === 'invincibility') loadedImg = this.graphicAssets.itemInvincibility.img;
                    this.gameObjects.push(new PowerUp(p.x, p.y, p.type, loadedImg));
                });
            }

            this.player = new Player(
                new Vector2(this.activeCheckpoint.x, this.activeCheckpoint.y),
                this.graphicAssets.playerIdle.img,
                this.graphicAssets.playerRun.img,
                this.graphicAssets.playerJump.img,
                this.graphicAssets.playerRunJump.img
            );
            this.gameObjects.push(this.player);

            this.camera = new NeonCamera(new Vector2(400, 300), this.player, -60, this.goalX - 200, -180, 120, 6.5);
            this.camera.Start();

            this.gameStarted = true;
            this.player.ClearInventory();
            this.UpdateProgressHUD();

            this.StopBGM();
            this.PlayBGM();
        } catch (e) {
            console.error("Failed to load JSON", e);
        }
    }

    TriggerPlayerDeath() {
        if (this.deathTimer > 0 || !this.player) return;
        this.deaths++;
        this.deathTimer = 0.45;
        this.comboCount = 0;
        this.comboTimer = 0;
        const comboEl = document.getElementById('combo-badge');
        if (comboEl) comboEl.style.display = 'none';

        this.player.hidden = true;
        this.player.velocity.Set(0, 0);
        this.SpawnBurst(this.player.position.x, this.player.position.y, "#ff00ff", 24, { speed: 290, size: 5 });
        this.SpawnBurst(this.player.position.x, this.player.position.y, "#00f3ff", 14, { speed: 240, size: 4 });
        this.PlaySynth('death');
        if (this.camera && this.camera.Shake) {
            this.camera.Shake(0.32, 48, 8);
        }
    }

    RespawnAtCheckpoint() {
        if (!this.player) return;
        // Restore any fallen crumbling platforms cleanly so respawn is never soft-locked
        for (let i = 0; i < this.gameObjects.length; i++) {
            const obj = this.gameObjects[i];
            if (obj instanceof NeonPlatform && obj.isCrumble) obj.ResetCrumble();
            if (obj instanceof EnemyProjectile) {
                this.gameObjects.splice(i, 1);
                i--;
            }
        }
        this.player.position.Set(this.activeCheckpoint.x, this.activeCheckpoint.y);
        this.player.velocity.Set(0, 0);
        this.player.isGrounded = false;
        this.player.wasGrounded = false;
        this.player.hasDoubleJumped = false;
        this.player.dashTimer = 0;
        this.player.ResetDash();
        this.player.hidden = false;
        this.player.spawnInvulnTimer = 1.2;
        this.player.afterimages = [];
        this.SpawnBurst(this.player.position.x, this.player.position.y, "#00f3ff", 16, { speed: 180 });
    }

    TogglePause() {
        this.isPaused = !this.isPaused;
        if (this.isPaused) {
            document.getElementById('pause-menu').style.display = 'flex';
            if (this.bgmSource) this.bgmSource.playbackRate.value = 0.5;
        } else {
            document.getElementById('pause-menu').style.display = 'none';
            if (this.bgmSource) this.bgmSource.playbackRate.value = 1.0;
        }
    }

    ResumeGame() {
        this.isPaused = false;
        document.getElementById('pause-menu').style.display = 'none';
        if (this.bgmSource) this.bgmSource.playbackRate.value = 1.0;
    }

    QuitGame() {
        this.gameStarted = false;
        this.isPaused = false;
        document.getElementById('pause-menu').style.display = 'none';
        document.getElementById('win-menu').style.display = 'none';
        document.getElementById('game-ui').style.display = 'none';
        const invUI = document.getElementById('inventory-ui');
        if (invUI) invUI.style.display = 'none';
        document.getElementById('main-menu').style.display = 'flex';
        this.UpdateStageRecordsUI();
        this.StopBGM();
    }

    AddScore(points) {
        this.score += points;
        document.getElementById('score-val').innerText = this.score;
    }

    RegisterEnemyKill(enemyX, enemyY, basePoints = 100) {
        this.enemiesKilled++;
        this.comboCount = this.comboTimer > 0 ? this.comboCount + 1 : 1;
        this.comboTimer = 3.5;

        const pts = basePoints * this.comboCount;
        this.AddScore(pts);
        this.PlaySound('stomp');
        this.hitStopTimer = 0.04;

        this.SpawnBurst(enemyX, enemyY, "#ff2a55", 16, { speed: 250, size: 4.5 });
        this.SpawnBurst(enemyX, enemyY, "#ffff00", 8, { speed: 180, size: 3 });

        const label = this.comboCount > 1 ? `+${pts} (${this.comboCount}x!)` : `+${pts}`;
        this.SpawnFloatingText(enemyX, enemyY - 18, label, this.comboCount > 1 ? "#ffff00" : "#ff66cc");

        const comboEl = document.getElementById('combo-badge');
        if (comboEl) {
            if (this.comboCount > 1) {
                comboEl.innerText = `${this.comboCount}x`;
                comboEl.style.display = 'inline-block';
            } else {
                comboEl.style.display = 'none';
            }
        }

        if (this.camera && this.camera.Shake) {
            this.camera.Shake(0.14, 48, 4.5);
        }
    }

    ComputeRank(finalScore, deaths) {
        const effective = finalScore - deaths * 300;
        if (effective >= 5200 && deaths <= 1) return "S";
        if (effective >= 3800) return "A";
        if (effective >= 2400) return "B";
        return "C";
    }

    WinGame() {
        this.gameStarted = false;
        document.getElementById('game-ui').style.display = 'none';
        const invUI = document.getElementById('inventory-ui');
        if (invUI) invUI.style.display = 'none';

        let timeBonus = Math.max(0, Math.floor(5000 - (this.timeElapsed * 48)));
        this.AddScore(timeBonus);

        const rank = this.ComputeRank(this.score, this.deaths);
        const rankEl = document.getElementById('rank-badge');
        if (rankEl) {
            rankEl.innerText = rank;
            rankEl.className = `rank-${rank.toLowerCase()}`;
        }

        const stageNameEl = document.getElementById('win-stage-name');
        if (stageNameEl) stageNameEl.innerText = this.stageTitle;

        const nextBtn = document.getElementById('next-stage-btn');
        if (nextBtn) nextBtn.style.display = this.currentStage === 1 ? 'inline-block' : 'none';

        let isNewRecord = false;
        try {
            const key = `neon_escape_s${this.currentStage}_best`;
            const raw = localStorage.getItem(key);
            const prev = raw ? JSON.parse(raw) : null;
            if (!prev || this.score > prev.score || this.timeElapsed < prev.time) {
                isNewRecord = true;
                localStorage.setItem(key, JSON.stringify({
                    score: Math.max(this.score, prev ? prev.score : 0),
                    time: Math.min(this.timeElapsed, prev ? prev.time : 99999),
                    rank: prev && prev.score > this.score ? prev.rank : rank
                }));
            }
        } catch (e) {}

        const recordBadge = document.getElementById('record-badge');
        if (recordBadge) recordBadge.style.display = isNewRecord ? 'inline-block' : 'none';

        document.getElementById('final-stats').innerHTML = `
            TIME: <span style="color:#fff">${this.timeElapsed.toFixed(1)}s</span>
            &nbsp;·&nbsp; BONUS: <span style="color:#00f3ff">+${timeBonus}</span><br>
            SHARDS: <span style="color:#00f3ff">${this.shardsCollected}/${this.totalShards}</span>
            &nbsp;·&nbsp; KILLS: <span style="color:#ff00ff">${this.enemiesKilled}</span><br>
            RESPAWNS: <span style="color:#ff6b93">${this.deaths}</span><br><br>
            FINAL SCORE: <span style="color:#ffff00">${this.score}</span>
        `;

        document.getElementById('win-menu').style.display = 'flex';
        this.StopBGM();
        this.PlaySynth('winFanfare');
    }

    SpawnBullet(pos, rotation) {
        this.gameObjects.push(new Bullet(pos, rotation));
    }

    UpdateVFX(dt) {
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

        if (this.currentSector >= 1 || this.stageTheme === "overdrive") {
            for (let i = 0; i < this.rainDrops.length; i++) {
                const r = this.rainDrops[i];
                r.y += r.speed * dt;
                r.x -= r.speed * 0.2 * dt;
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

        if (Input.IsKeyDown(KEY_M)) {
            this.ToggleMute();
        }

        if (!this.gameStarted) {
            const mainMenu = document.getElementById('main-menu');
            const winMenu = document.getElementById('win-menu');
            const onMenu = mainMenu && mainMenu.style.display !== 'none';
            const onWin = winMenu && winMenu.style.display !== 'none';
            if ((onMenu || onWin) && (Input.IsKeyDown(KEY_ENTER) || Input.IsKeyDown(KEY_SPACE))) {
                if (onWin && this.currentStage === 1) this.StartGame(2);
                else this.StartGame(this.currentStage);
                return;
            }
            this.UpdateVFX(dt);
            return;
        }

        if (Input.IsKeyDown(KEY_ESCAPE)) {
            this.TogglePause();
        }
        if (Input.IsKeyDown(KEY_R)) {
            this.StartGame(this.currentStage);
            return;
        }

        if (this.isPaused) return;

        this.UpdateVFX(dt);

        if (this.hitStopTimer > 0) {
            this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
            return;
        }

        if (this.deathTimer > 0) {
            this.deathTimer -= dt;
            if (this.camera) this.camera.Update(dt);
            if (this.deathTimer <= 0) this.RespawnAtCheckpoint();
            return;
        }

        if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.comboCount = 0;
                const comboEl = document.getElementById('combo-badge');
                if (comboEl) comboEl.style.display = 'none';
            }
        }
        if (this.shardStreakTimer > 0) {
            this.shardStreakTimer -= dt;
            if (this.shardStreakTimer <= 0) this.shardStreak = 0;
        }

        const wasGrounded = this.player ? this.player.isGrounded : false;
        super.Update(dt);

        this.timeElapsed += dt;
        document.getElementById('time-val').innerText = this.timeElapsed.toFixed(1);

        if (this.player.position.y > 760) {
            this.TriggerPlayerDeath();
            return;
        }

        this.player.isGrounded = false;

        for (let i = 0; i < this.gameObjects.length; i++) {
            let obj = this.gameObjects[i];

            if (obj instanceof Bullet) {
                if (obj.expired || Math.abs(obj.position.x - this.player.position.x) > 900) {
                    this.gameObjects.splice(i, 1);
                    i--;
                    continue;
                }
                let bulletHit = false;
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
                    if (other instanceof EnemyProjectile && CheckOverlap(obj, other)) {
                        this.SpawnBurst(other.position.x, other.position.y, "#ff2a55", 6, { speed: 120, size: 3 });
                        this.gameObjects.splice(j, 1);
                        if (j <= i) i--;
                        bulletHit = true;
                        break;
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
                if (obj.expired || Math.abs(obj.position.x - this.player.position.x) > 900) {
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
                    } else if (this.player.spawnInvulnTimer <= 0) {
                        this.gameObjects.splice(i, 1);
                        this.TriggerPlayerDeath();
                        return;
                    }
                }
            }
            else if (obj instanceof DataShard) {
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
                    this.PlaySynth('checkpoint');
                    this.SpawnBurst(obj.position.x, obj.baseY - 68, "#08ff10", 20, { speed: 240, size: 4 });
                    this.SpawnFloatingText(obj.position.x, obj.baseY - 96, `${obj.label}`, "#08ff10");
                }
            }
            else if (obj instanceof BouncePad) {
                if (CheckOverlap(this.player, obj) && this.player.velocity.y >= -60) {
                    this.player.velocity.y = -obj.power;
                    this.player.isGrounded = false;
                    this.player.hasDoubleJumped = false;
                    this.player.ResetDash();
                    this.player.trailBoostTimer = 0.38;
                    this.player.TriggerSquash(0.76, 1.28);
                    obj.Trigger();
                    this.PlaySynth('bounce');
                    this.SpawnBurst(obj.position.x, obj.position.y, "#00ff88", 14, { speed: 220, size: 3.5 });
                    this.SpawnFloatingText(obj.position.x, obj.position.y - 24, "BOOST!", "#00ff88");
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
                const stickyCarry =
                    wasGrounded &&
                    obj.speed > 0 &&
                    overlapX &&
                    this.player.velocity.y >= 0 &&
                    Math.abs(playerBottom - oy) <= Math.max(12, Math.abs(obj.dy) + 5);

                if (overlapX && (overlapY || stickyCarry)) {
                    if (obj.isGoal) {
                        this.WinGame();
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
                // Check emitter body stomp / kill
                if (CheckOverlap(this.player, obj)) {
                    const py = this.player.position.y - this.player.height / 2;
                    const oy = obj.position.y - obj.height / 2;
                    const previousBottom = py + this.player.height - (this.player.velocity.y * dt);
                    if (this.player.velocity.y > 0 && previousBottom <= oy + 18) {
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
                        this.TriggerPlayerDeath();
                        return;
                    }
                }
                // Check deadly beam hitbox when firing
                if (obj.state === 'firing') {
                    const b = obj.GetBeamRect();
                    if (CheckOverlapRect(this.player, b.x, b.y, b.w, b.h)) {
                        if (!this.player.activePowerUps.invincibility && this.player.spawnInvulnTimer <= 0) {
                            this.TriggerPlayerDeath();
                            return;
                        }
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

                    if (this.player.velocity.y > 0 && previousBottom <= oy + 20) {
                        this.player.velocity.y = obj instanceof HoverDrone ? -560 : -520;
                        this.player.hasDoubleJumped = false;
                        this.player.ResetDash();
                        this.player.TriggerSquash(0.84, 1.18);
                        const ex = obj.position.x;
                        const ey = obj.position.y;
                        const pts = obj.killScore || 100;
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.RegisterEnemyKill(ex, ey, pts);
                        continue;
                    }
                    else if (this.player.activePowerUps.invincibility) {
                        const ex = obj.position.x;
                        const ey = obj.position.y;
                        const pts = obj.killScore || 100;
                        this.gameObjects.splice(i, 1);
                        i--;
                        this.RegisterEnemyKill(ex, ey, pts);
                        continue;
                    }
                    else if (this.player.spawnInvulnTimer <= 0) {
                        this.TriggerPlayerDeath();
                        return;
                    }
                }
            }
        }

        if (this.camera) this.camera.Update(dt);
        this.UpdateProgressHUD();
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
        const canvas = document.getElementById('myCanvas');
        const cw = canvas.width;
        const ch = canvas.height;
        const ctx = canvas.getContext('2d');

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

        // Sector atmosphere wash
        ctx.fillStyle = theme.tint;
        ctx.fillRect(0, 0, cw, ch);

        // Diagonal neon rain (Stage 1 Sector 2+, or all of Stage 2!)
        if (this.currentSector >= 1 || this.stageTheme === "overdrive") {
            ctx.save();
            ctx.strokeStyle = this.stageTheme === "overdrive"
                ? "rgba(255, 80, 120, 0.24)"
                : (this.currentSector >= 3 ? "rgba(8, 255, 16, 0.22)" : "rgba(0, 243, 255, 0.2)");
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

        // Foreground drifting neon embers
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
        if (this.gameStarted) this.DrawEntityLighting(ctx);
        super.Draw();
        if (this.gameStarted) this.DrawVFXWorld(ctx);
        if (this.gameStarted && this.camera) this.camera.PostDraw(this.renderer);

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
