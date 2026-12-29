const KEY_K_CODE = 75;

class Player extends RectangleGO {
    constructor(position, imgIdle, imgRun, imgJump, imgRunJump) {
        super(position, 32, 32, "#ff00ff");
        this.neonColor = "lime";

        this.velocity = new Vector2(0, 0);

        // Tuned platforming physics
        this.maxSpeed = 340;
        this.groundAccel = 2800;
        this.groundDecel = 2600;
        this.airAccel = 1900;
        this.airDrag = 750;
        this.upGravity = 1480;
        this.fallGravity = 2050;
        this.maxFallSpeed = 950;
        this.jumpSpeed = 620;
        this.doubleJumpSpeed = 540;

        // Neon Dash (Shift / K)
        this.dashSpeed = 760;
        this.dashDuration = 0.13;
        this.dashCooldown = 0.65;
        this.dashTimer = 0;
        this.dashCooldownTimer = 0;
        this.dashDir = 1;

        this.isGrounded = false;
        this.wasGrounded = false;

        // Forgiving input helpers
        this.coyoteTime = 0.11;
        this.coyoteTimer = 0;
        this.jumpBufferTime = 0.12;
        this.jumpBufferTimer = 0;

        // Combat & respawn timers
        this.shootCooldown = 0.16;
        this.shootTimer = 0;
        this.spawnInvulnTimer = 0;
        this.hidden = false;

        // Squash & stretch visual juice
        this.visualScaleX = 1;
        this.visualScaleY = 1;

        // Afterimage ghost trail
        this.afterimages = [];
        this.afterimageTimer = 0;
        this.trailBoostTimer = 0;

        this.inventory = [null, null, null];
        this.activePowerUps = { doubleJump: false, invincibility: false, gun: false };
        this.hasDoubleJumped = false;

        this.animations = {
            idle:     { img: imgIdle,    frames: 4, cols: 5, rows: 1, speed: 0.15, loop: true },
            run:      { img: imgRun,     frames: 6, cols: 5, rows: 2, speed: 0.1,  loop: true },
            jump:     { img: imgJump,    frames: 9, cols: 5, rows: 2, speed: 0.08, loop: false },
            run_jump: { img: imgRunJump, frames: 8, cols: 5, rows: 2, speed: 0.08, loop: false }
        };

        this.currentState = 'idle';
        this.currentFrame = 0;
        this.frameTimer = 0;
        this.facingRight = true;

        this.spriteScale = 2.5;
        this.spriteOffsetY = -8;
    }

    get dashReadyPct() {
        if (this.dashCooldownTimer <= 0) return 1;
        return Math.max(0, Math.min(1, 1 - this.dashCooldownTimer / this.dashCooldown));
    }

    get isDashing() {
        return this.dashTimer > 0;
    }

    ResetDash() {
        this.dashCooldownTimer = 0;
    }

    SetState(newState) {
        if (this.currentState !== newState) {
            this.currentState = newState;
            this.currentFrame = 0;
            this.frameTimer = 0;
        }
    }

    TriggerSquash(sx, sy) {
        this.visualScaleX = sx;
        this.visualScaleY = sy;
    }

    GetPowerUpIconPath(type) {
        if (type === 'doubleJump') return "assets/double_jump.png";
        if (type === 'gun') return "assets/gun.png";
        if (type === 'invincibility') return "assets/invincibility.png";
        return "";
    }

    GetPowerUpLabel(type) {
        if (type === 'doubleJump') return "2X JUMP";
        if (type === 'gun') return "GUN [F]";
        if (type === 'invincibility') return "SHIELD";
        return type.toUpperCase();
    }

    AddPowerUp(type) {
        for (let s = 0; s < 3; s++) {
            if (!this.inventory[s]) {
                this.inventory[s] = { type: type, time: 10, maxTime: 10, isActive: false };
                this.UpdateSlotUI(s, this.GetPowerUpLabel(type), this.GetPowerUpIconPath(type), true, false);
                return true;
            }
        }
        return false;
    }

    ActivateSlot(index) {
        let slot = this.inventory[index];
        if (!slot || slot.isActive) return false;
        slot.isActive = true;
        this.UpdateSlotUI(index, this.GetPowerUpLabel(slot.type), this.GetPowerUpIconPath(slot.type), true, true);
        if (typeof game !== 'undefined' && game && game.PlaySound) {
            game.PlaySound('powerup', 1.08);
        }
        if (typeof game !== 'undefined' && game && game.SpawnBurst) {
            const colors = { doubleJump: "#00ff88", gun: "#00f3ff", invincibility: "#ffff00" };
            game.SpawnBurst(this.position.x, this.position.y, colors[slot.type] || "#00f3ff", 14, { speed: 180 });
        }
        return true;
    }

    ActivateFirstReadyOfType(type) {
        for (let s = 0; s < 3; s++) {
            let slot = this.inventory[s];
            if (slot && slot.type === type && !slot.isActive) {
                return this.ActivateSlot(s);
            }
        }
        return false;
    }

    ActivateFirstReady() {
        for (let s = 0; s < 3; s++) {
            let slot = this.inventory[s];
            if (slot && !slot.isActive) {
                return this.ActivateSlot(s);
            }
        }
        return false;
    }

    ClearInventory() {
        for (let i = 0; i < 3; i++) {
            this.inventory[i] = null;
            this.UpdateSlotUI(i, "EMPTY", "", false, false);
            const slotEl = document.getElementById(`slot-${i + 1}`);
            const timerEl = slotEl ? slotEl.querySelector('.timer') : null;
            if (timerEl) timerEl.style.width = "0%";
        }
        this.activePowerUps = { doubleJump: false, invincibility: false, gun: false };
    }

    UpdateSlotUI(index, text, iconPath, hasItem, isActive) {
        const slotEl = document.getElementById(`slot-${index + 1}`);
        if (!slotEl) return;

        const labelEl = slotEl.querySelector('.label');
        if (labelEl) labelEl.innerText = text;

        const iconEl = slotEl.querySelector('.icon');
        if (iconEl) {
            if (iconPath) {
                iconEl.src = iconPath;
                iconEl.style.display = "block";
            } else {
                iconEl.style.display = "none";
                iconEl.src = "";
            }
        }

        slotEl.classList.toggle('has-item', Boolean(hasItem));
        slotEl.classList.toggle('active', Boolean(isActive));
    }

    Update(deltaTime) {
        if (this.hidden) return;

        // Tick timers
        if (this.spawnInvulnTimer > 0) this.spawnInvulnTimer = Math.max(0, this.spawnInvulnTimer - deltaTime);
        if (this.shootTimer > 0) this.shootTimer = Math.max(0, this.shootTimer - deltaTime);
        if (this.trailBoostTimer > 0) this.trailBoostTimer = Math.max(0, this.trailBoostTimer - deltaTime);
        if (this.dashCooldownTimer > 0) this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - deltaTime);

        // Landing squash detection
        if (!this.wasGrounded && this.isGrounded) {
            this.TriggerSquash(1.18, 0.84);
            this.hasDoubleJumped = false;
            if (typeof game !== 'undefined' && game && game.SpawnDust) {
                game.SpawnDust(this.position.x, this.position.y + this.height / 2, 7, "#00f3ff");
            }
        }

        // Coyote timer update
        if (this.isGrounded) {
            this.coyoteTimer = this.coyoteTime;
        } else {
            this.coyoteTimer = Math.max(0, this.coyoteTimer - deltaTime);
        }

        // Manual inventory activation
        if (Input.IsKeyDown(KEY_1)) this.ActivateSlot(0);
        if (Input.IsKeyDown(KEY_2)) this.ActivateSlot(1);
        if (Input.IsKeyDown(KEY_3)) this.ActivateSlot(2);
        if (Input.IsKeyDown(KEY_E)) this.ActivateFirstReady();

        // Update active power-ups
        this.activePowerUps = { doubleJump: false, invincibility: false, gun: false };
        for (let i = 0; i < 3; i++) {
            let slot = this.inventory[i];
            if (slot && slot.isActive) {
                slot.time -= deltaTime;
                this.activePowerUps[slot.type] = true;

                let pct = Math.max(0, (slot.time / slot.maxTime) * 100);
                const slotEl = document.getElementById(`slot-${i + 1}`);
                const timerEl = slotEl ? slotEl.querySelector('.timer') : null;
                if (timerEl) timerEl.style.width = pct + "%";

                if (slot.time <= 0) {
                    this.inventory[i] = null;
                    this.UpdateSlotUI(i, "EMPTY", "", false, false);
                    if (timerEl) timerEl.style.width = "0%";
                    this.activePowerUps[slot.type] = false;
                }
            }
        }

        // Directional input
        let moveDir = 0;
        if (Input.IsKeyPressed(KEY_A) || Input.IsKeyPressed(KEY_LEFT)) moveDir -= 1;
        if (Input.IsKeyPressed(KEY_D) || Input.IsKeyPressed(KEY_RIGHT)) moveDir += 1;

        if (moveDir < 0) this.facingRight = false;
        if (moveDir > 0) this.facingRight = true;

        // Neon Dash trigger (Shift / K)
        const dashPressed = Input.IsKeyDown(KEY_LSHIFT) || Input.IsKeyDown(KEY_K_CODE);
        if (dashPressed && this.dashCooldownTimer <= 0 && this.dashTimer <= 0) {
            this.dashDir = moveDir !== 0 ? moveDir : (this.facingRight ? 1 : -1);
            this.facingRight = this.dashDir > 0;
            this.dashTimer = this.dashDuration;
            this.dashCooldownTimer = this.dashCooldown;
            this.trailBoostTimer = this.dashDuration + 0.14;
            this.TriggerSquash(1.28, 0.76);
            if (typeof game !== 'undefined' && game) {
                if (game.PlaySynth) game.PlaySynth('dash');
                if (game.SpawnBurst) {
                    game.SpawnBurst(this.position.x, this.position.y, "#00f3ff", 10, { speed: 190, size: 3.5, gravity: 0, life: 0.25 });
                }
                if (game.camera && game.camera.Shake) {
                    game.camera.Shake(0.08, 52, 2.5);
                }
            }
        }

        if (this.dashTimer > 0) {
            // Zero-gravity high-speed horizontal dash
            this.dashTimer = Math.max(0, this.dashTimer - deltaTime);
            this.velocity.x = this.dashDir * this.dashSpeed;
            this.velocity.y = 0;
            if (this.dashTimer <= 0) {
                this.velocity.x = this.dashDir * this.maxSpeed * 0.92;
            }
        } else {
            const isMoving = moveDir !== 0;
            const targetVx = moveDir * this.maxSpeed;
            if (isMoving) {
                const accel = this.isGrounded ? this.groundAccel : this.airAccel;
                if (this.velocity.x < targetVx) {
                    this.velocity.x = Math.min(targetVx, this.velocity.x + accel * deltaTime);
                } else if (this.velocity.x > targetVx) {
                    this.velocity.x = Math.max(targetVx, this.velocity.x - accel * deltaTime);
                }
            } else {
                const decel = this.isGrounded ? this.groundDecel : this.airDrag;
                if (Math.abs(this.velocity.x) <= decel * deltaTime) {
                    this.velocity.x = 0;
                } else {
                    this.velocity.x -= Math.sign(this.velocity.x) * decel * deltaTime;
                }
            }

            // Jump buffer (Space, W, Up Arrow)
            const jumpDown = Input.IsKeyDown(KEY_SPACE) || Input.IsKeyDown(KEY_W) || Input.IsKeyDown(KEY_UP);
            const jumpUp = Input.IsKeyUp(KEY_SPACE) || Input.IsKeyUp(KEY_W) || Input.IsKeyUp(KEY_UP);
            if (jumpDown) {
                this.jumpBufferTimer = this.jumpBufferTime;
            } else {
                this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - deltaTime);
            }

            // Execute jump (ground / coyote) or double jump (with smart auto-trigger)
            if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
                this.velocity.y = -this.jumpSpeed;
                this.isGrounded = false;
                this.coyoteTimer = 0;
                this.jumpBufferTimer = 0;
                this.hasDoubleJumped = false;
                this.TriggerSquash(0.86, 1.16);
                game.PlaySound('jump');
                if (game.SpawnDust) {
                    game.SpawnDust(this.position.x, this.position.y + this.height / 2, 6, "#ffffff");
                }
            } else if (jumpDown && !this.hasDoubleJumped) {
                if (!this.activePowerUps.doubleJump) {
                    if (this.ActivateFirstReadyOfType('doubleJump')) {
                        this.activePowerUps.doubleJump = true;
                    }
                }
                if (this.activePowerUps.doubleJump) {
                    this.velocity.y = -this.doubleJumpSpeed;
                    this.hasDoubleJumped = true;
                    this.currentFrame = 0;
                    this.jumpBufferTimer = 0;
                    this.trailBoostTimer = 0.28;
                    this.TriggerSquash(0.82, 1.2);
                    game.PlaySound('jump', 1.22);
                    if (game.SpawnBurst) {
                        game.SpawnBurst(this.position.x, this.position.y + this.height / 2, "#00ff88", 10, { speed: 140 });
                    }
                }
            }

            // Variable jump height cut on early release
            if (jumpUp && this.velocity.y < -180) {
                this.velocity.y *= 0.55;
            }

            // Asymmetric gravity (crisper falls)
            const grav = this.velocity.y < 0 ? this.upGravity : this.fallGravity;
            this.velocity.y = Math.min(this.maxFallSpeed, this.velocity.y + grav * deltaTime);
        }

        // Shooting with smart auto-trigger + cooldown
        if (Input.IsKeyDown(KEY_F) && this.shootTimer <= 0) {
            if (!this.activePowerUps.gun) {
                if (this.ActivateFirstReadyOfType('gun')) {
                    this.activePowerUps.gun = true;
                }
            }
            if (this.activePowerUps.gun) {
                let dir = this.facingRight ? 0 : Math.PI;
                let offsetX = this.facingRight ? 36 : -36;
                let offsetY = -10;
                let spawnX = this.position.x + offsetX;
                let spawnY = this.position.y + offsetY;

                this.shootTimer = this.shootCooldown;
                if (this.dashTimer <= 0) this.position.x += this.facingRight ? -2 : 2;
                game.SpawnBullet(new Vector2(spawnX, spawnY), dir);
                game.PlaySound('shoot');
                if (game.OnPlayerShoot) {
                    game.OnPlayerShoot(spawnX, spawnY, this.facingRight);
                }
            }
        }

        this.position.x += this.velocity.x * deltaTime;
        this.position.y += this.velocity.y * deltaTime;

        // Keep player from running off left boundary
        if (this.position.x < 16) {
            this.position.x = 16;
            if (this.velocity.x < 0) this.velocity.x = 0;
        }

        // Animation FSM
        if (!this.isGrounded) {
            if (Math.abs(this.velocity.x) > 25) this.SetState('run_jump');
            else this.SetState('jump');
        } else {
            if (Math.abs(this.velocity.x) > 20) this.SetState('run');
            else this.SetState('idle');
        }

        let anim = this.animations[this.currentState];
        if (anim.img) {
            this.frameTimer += deltaTime;
            if (this.frameTimer >= anim.speed) {
                this.frameTimer = 0;
                this.currentFrame++;
                if (this.currentFrame >= anim.frames) {
                    if (anim.loop) this.currentFrame = 0;
                    else this.currentFrame = anim.frames - 1;
                }
            }
        }

        // Smooth squash & stretch recovery
        const recover = Math.min(1, 14 * deltaTime);
        this.visualScaleX += (1 - this.visualScaleX) * recover;
        this.visualScaleY += (1 - this.visualScaleY) * recover;

        // Emit afterimages when dashing, invincible, or boosting
        if (this.dashTimer > 0 || this.activePowerUps.invincibility || this.trailBoostTimer > 0) {
            this.afterimageTimer -= deltaTime;
            if (this.afterimageTimer <= 0) {
                this.afterimageTimer = this.dashTimer > 0 ? 0.022 : 0.038;
                this.afterimages.push({
                    x: this.position.x,
                    y: this.position.y,
                    facingRight: this.facingRight,
                    state: this.currentState,
                    frame: this.currentFrame,
                    color: this.activePowerUps.invincibility ? "#ffff00" : (this.dashTimer > 0 ? "#ff2e88" : "#00f3ff"),
                    alpha: this.dashTimer > 0 ? 0.56 : 0.42
                });
                if (this.afterimages.length > 10) {
                    this.afterimages.shift();
                }
            }
        }
        for (let i = this.afterimages.length - 1; i >= 0; i--) {
            this.afterimages[i].alpha -= 2.0 * deltaTime;
            if (this.afterimages[i].alpha <= 0) {
                this.afterimages.splice(i, 1);
            }
        }

        this.wasGrounded = this.isGrounded;
        super.Update(deltaTime);
    }

    DrawSpriteFrame(ctx, state, frame, x, y, facingRight, sx, sy, alpha) {
        const anim = this.animations[state];
        if (!anim || !anim.img || !anim.img.complete || anim.img.naturalWidth === 0) return false;

        ctx.imageSmoothingEnabled = false;
        const frameWidth = anim.img.width / anim.cols;
        const frameHeight = anim.img.height / anim.rows;
        const col = frame % anim.cols;
        const row = Math.floor(frame / anim.cols);

        const sourceX = col * frameWidth;
        const sourceY = row * frameHeight;
        const destWidth = frameWidth * this.spriteScale * sx;
        const destHeight = frameHeight * this.spriteScale * sy;

        ctx.save();
        ctx.globalAlpha = alpha;
        const footY = y + this.height / 2;
        ctx.translate(x, footY);
        if (!facingRight) {
            ctx.scale(-1, 1);
        }
        ctx.drawImage(
            anim.img,
            sourceX,
            sourceY,
            frameWidth,
            frameHeight,
            -destWidth / 2,
            -destHeight + 5,
            destWidth,
            destHeight
        );
        ctx.restore();
        return true;
    }

    Draw(renderer) {
        if (this.hidden) return;
        const ctx = document.getElementById('myCanvas').getContext('2d');

        for (let i = 0; i < this.afterimages.length; i++) {
            const ghost = this.afterimages[i];
            ctx.save();
            ctx.shadowColor = ghost.color;
            ctx.shadowBlur = 10;
            this.DrawSpriteFrame(ctx, ghost.state, ghost.frame, ghost.x, ghost.y, ghost.facingRight, 1, 1, ghost.alpha);
            ctx.restore();
        }

        const isBlinkHidden = this.spawnInvulnTimer > 0 && Math.floor(this.spawnInvulnTimer * 18) % 2 === 0;
        const playerAlpha = isBlinkHidden ? 0.35 : 1.0;

        if (this.activePowerUps.invincibility) {
            ctx.save();
            const pulse = 34 + Math.sin(performance.now() * 0.014) * 3;
            ctx.beginPath();
            ctx.arc(this.position.x, this.position.y + (this.spriteOffsetY / 2), pulse, 0, Math.PI * 2);
            ctx.strokeStyle = "#ffff00";
            ctx.lineWidth = 3.5;
            ctx.shadowColor = "#ffff00";
            ctx.shadowBlur = 18;
            ctx.stroke();
            ctx.restore();
        }

        const drew = this.DrawSpriteFrame(
            ctx,
            this.currentState,
            this.currentFrame,
            this.position.x,
            this.position.y,
            this.facingRight,
            this.visualScaleX,
            this.visualScaleY,
            playerAlpha
        );

        if (!drew) {
            renderer.DrawFillBasicRectangle(
                this.position.x - this.width / 2,
                this.position.y - this.height / 2,
                this.width,
                this.height,
                this.neonColor
            );
        }
    }
}
