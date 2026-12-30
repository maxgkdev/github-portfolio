const KEY_K_CODE = 75;

const INLINE_POWERUP_ICONS = {
    magnet: "data:image/svg+xml;utf8," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
        '<path d="M7 6h6v11a3 3 0 0 0 6 0V6h6v11a9 9 0 0 1-18 0V6z" fill="#ff2e88" stroke="#00f3ff" stroke-width="2"/>' +
        '<rect x="7" y="6" width="6" height="5" fill="#e0faff"/>' +
        '<rect x="19" y="6" width="6" height="5" fill="#e0faff"/>' +
        '</svg>'
    ),
    overclock: "data:image/svg+xml;utf8," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
        '<circle cx="16" cy="16" r="12" fill="#180a2e" stroke="#c084fc" stroke-width="2.5"/>' +
        '<path d="M18 6L10 17h6l-2 9 8-11h-6l2-9z" fill="#00f3ff" stroke="#ffffff" stroke-width="1"/>' +
        '</svg>'
    )
};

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

        // Low-Gravity & Speed-Boost states
        this.inLowGravity = false;
        this.gravityScale = 1.0;
        this.speedBoostTimer = 0;

        // 3-Pip Cyber Shield
        this.maxShield = 3;
        this.shield = 3;
        this.hitFlashTimer = 0;
        this.knockbackTimer = 0;

        // Neon Dash-Strike + Phase i-Frames (Shift / K)
        this.dashSpeed = 780;
        this.dashDuration = 0.15;
        this.dashCooldown = 0.62;
        this.dashTimer = 0;
        this.dashCooldownTimer = 0;
        this.dashIFramesTimer = 0;
        this.dashReadyGlowTimer = 0;
        this.wasDashReady = true;
        this.dashDir = 1;

        // Air Slam (S / Down in mid-air)
        this.isSlamming = false;
        this.slamWindupTimer = 0;

        // Wall-Slide & Wall-Jump
        this.wallContactDir = 0; // -1 wall on left, +1 wall on right
        this.wallCoyoteTimer = 0;
        this.lastWallDir = 0;
        this.wallJumpLockTimer = 0;
        this.isWallSliding = false;
        this.wallSparkTimer = 0;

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
        this.activePowerUps = {
            doubleJump: false,
            invincibility: false,
            gun: false,
            magnet: false,
            overclock: false
        };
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

    get isPhaseInvuln() {
        return this.dashTimer > 0 || this.dashIFramesTimer > 0;
    }

    ResetDash() {
        this.dashCooldownTimer = 0;
        this.dashReadyGlowTimer = 1.2;
    }

    CancelSlam() {
        this.isSlamming = false;
        this.slamWindupTimer = 0;
    }

    RestoreShield(amount = 1) {
        const before = this.shield;
        this.shield = Math.min(this.maxShield, this.shield + amount);
        if (typeof game !== 'undefined' && game && game.UpdateShieldHUD) {
            game.UpdateShieldHUD();
        }
        return this.shield > before;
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
        if (type === 'magnet') return INLINE_POWERUP_ICONS.magnet;
        if (type === 'overclock') return INLINE_POWERUP_ICONS.overclock;
        return "";
    }

    GetPowerUpLabel(type) {
        if (type === 'doubleJump') return "2X JUMP";
        if (type === 'gun') return "GUN [F]";
        if (type === 'invincibility') return "SHIELD";
        if (type === 'magnet') return "MAGNET";
        if (type === 'overclock') return "OVERCLK";
        return type.toUpperCase();
    }

    GetPowerUpDuration(type) {
        return type === 'overclock' ? 6 : 10;
    }

    AddPowerUp(type) {
        // Smart extension: if matching power-up is already active, extend timer (+5s)
        for (let s = 0; s < 3; s++) {
            const slot = this.inventory[s];
            if (slot && slot.isActive && slot.type === type) {
                const cap = slot.maxTime * 1.5;
                slot.time = Math.min(cap, slot.time + 5);
                if (typeof game !== 'undefined' && game && game.SpawnFloatingText) {
                    game.SpawnFloatingText(this.position.x, this.position.y - 26, "EXTEND +5s!", "#00f3ff");
                }
                return true;
            }
        }
        // Otherwise place in first empty slot
        for (let s = 0; s < 3; s++) {
            if (!this.inventory[s]) {
                const dur = this.GetPowerUpDuration(type);
                this.inventory[s] = { type: type, time: dur, maxTime: dur, isActive: false };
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
        if (typeof game !== 'undefined' && game) {
            if (slot.type === 'overclock' && game.PlaySynth) {
                game.PlaySynth('overclock');
            } else if (game.PlaySound) {
                game.PlaySound('powerup', 1.08);
            }
            if (game.SpawnBurst) {
                const colors = {
                    doubleJump: "#00ff88",
                    gun: "#00f3ff",
                    invincibility: "#ffff00",
                    magnet: "#ff2e88",
                    overclock: "#c084fc"
                };
                game.SpawnBurst(this.position.x, this.position.y, colors[slot.type] || "#00f3ff", 14, { speed: 180 });
            }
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
        this.activePowerUps = {
            doubleJump: false,
            invincibility: false,
            gun: false,
            magnet: false,
            overclock: false
        };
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
        if (this.dashIFramesTimer > 0) this.dashIFramesTimer = Math.max(0, this.dashIFramesTimer - deltaTime);
        if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - deltaTime);
        if (this.knockbackTimer > 0) this.knockbackTimer = Math.max(0, this.knockbackTimer - deltaTime);
        if (this.speedBoostTimer > 0) this.speedBoostTimer = Math.max(0, this.speedBoostTimer - deltaTime);
        if (this.wallJumpLockTimer > 0) this.wallJumpLockTimer = Math.max(0, this.wallJumpLockTimer - deltaTime);

        const isDashReady = this.dashCooldownTimer <= 0;
        if (!this.wasDashReady && isDashReady) {
            this.dashReadyGlowTimer = 1.2;
        } else if (this.dashReadyGlowTimer > 0) {
            this.dashReadyGlowTimer = Math.max(0, this.dashReadyGlowTimer - deltaTime);
        }
        this.wasDashReady = isDashReady;

        // Landing detection (including Air Slam impact!)
        if (!this.wasGrounded && this.isGrounded) {
            const wasSlamming = this.isSlamming;
            this.CancelSlam();
            this.hasDoubleJumped = false;
            if (wasSlamming) {
                this.TriggerSquash(1.42, 0.62);
                if (typeof game !== 'undefined' && game && game.OnPlayerSlamLand) {
                    game.OnPlayerSlamLand(this.position.x, this.position.y + this.height / 2);
                }
            } else {
                this.TriggerSquash(1.18, 0.84);
                if (typeof game !== 'undefined' && game) {
                    if (game.PlaySynth) game.PlaySynth('land');
                    if (game.SpawnDust) {
                        game.SpawnDust(this.position.x, this.position.y + this.height / 2, 7, "#00f3ff");
                    }
                }
            }
        }

        // Coyote timer update
        if (this.isGrounded) {
            this.coyoteTimer = this.coyoteTime;
        } else {
            this.coyoteTimer = Math.max(0, this.coyoteTimer - deltaTime);
        }

        // Wall coyote timer update
        if (this.wallContactDir !== 0 && !this.isGrounded) {
            this.wallCoyoteTimer = 0.12;
            this.lastWallDir = this.wallContactDir;
        } else {
            this.wallCoyoteTimer = Math.max(0, this.wallCoyoteTimer - deltaTime);
        }

        const ctrl = (typeof NeonControls !== 'undefined') ? NeonControls : null;

        // Manual inventory activation
        if (Input.IsKeyDown(KEY_1)) this.ActivateSlot(0);
        if (Input.IsKeyDown(KEY_2)) this.ActivateSlot(1);
        if (Input.IsKeyDown(KEY_3)) this.ActivateSlot(2);
        if (ctrl ? ctrl.IsItemDown() : Input.IsKeyDown(KEY_E)) this.ActivateFirstReady();

        // Update active power-ups
        this.activePowerUps = {
            doubleJump: false,
            invincibility: false,
            gun: false,
            magnet: false,
            overclock: false
        };
        for (let i = 0; i < 3; i++) {
            let slot = this.inventory[i];
            if (slot && slot.isActive) {
                slot.time -= deltaTime;
                this.activePowerUps[slot.type] = true;

                let pct = Math.max(0, Math.min(100, (slot.time / slot.maxTime) * 100));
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
        let moveDir = ctrl ? ctrl.GetMoveDir() : (
            (Input.IsKeyPressed(KEY_D) || Input.IsKeyPressed(KEY_RIGHT) ? 1 : 0) -
            (Input.IsKeyPressed(KEY_A) || Input.IsKeyPressed(KEY_LEFT) ? 1 : 0)
        );

        if (this.knockbackTimer <= 0 && this.wallJumpLockTimer <= 0) {
            if (moveDir < 0) this.facingRight = false;
            if (moveDir > 0) this.facingRight = true;
        }

        // Neon Dash-Strike + Phase i-Frames trigger (Shift / K / Gamepad X/RB/RT)
        const dashPressed = ctrl ? ctrl.IsDashDown() : (Input.IsKeyDown(KEY_LSHIFT) || Input.IsKeyDown(KEY_K_CODE));
        if (dashPressed && this.dashCooldownTimer <= 0 && this.dashTimer <= 0) {
            this.CancelSlam();
            this.dashDir = moveDir !== 0 ? moveDir : (this.facingRight ? 1 : -1);
            this.facingRight = this.dashDir > 0;
            this.dashTimer = this.dashDuration;
            this.dashCooldownTimer = this.dashCooldown;
            this.dashIFramesTimer = this.dashDuration + 0.06;
            this.trailBoostTimer = this.dashDuration + 0.14;
            this.TriggerSquash(1.32, 0.72);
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

        // Air Slam trigger (S / Down mid-air)
        const slamPressed = ctrl ? ctrl.IsSlamDown() : (Input.IsKeyDown(KEY_S) || Input.IsKeyDown(KEY_DOWN));
        if (slamPressed && !this.isGrounded && !this.isDashing && !this.isSlamming && this.slamWindupTimer <= 0) {
            this.slamWindupTimer = 0.055;
            this.velocity.y = 0;
            this.velocity.x *= 0.2;
            this.TriggerSquash(1.26, 0.76);
            if (typeof game !== 'undefined' && game && game.PlaySynth) {
                game.PlaySynth('slamWindup');
            }
        }

        this.isWallSliding = false;

        if (this.dashTimer > 0) {
            // Zero-gravity high-speed horizontal dash-strike
            this.dashTimer = Math.max(0, this.dashTimer - deltaTime);
            this.velocity.x = this.dashDir * this.dashSpeed;
            this.velocity.y = 0;
            if (this.dashTimer <= 0) {
                this.velocity.x = this.dashDir * this.maxSpeed * 0.92;
            }
        } else if (this.slamWindupTimer > 0) {
            this.slamWindupTimer = Math.max(0, this.slamWindupTimer - deltaTime);
            this.velocity.y = 0;
            if (this.slamWindupTimer <= 0) {
                this.isSlamming = true;
                this.velocity.y = 1080;
                this.velocity.x *= 0.25;
                this.trailBoostTimer = 0.25;
                this.TriggerSquash(0.72, 1.34);
            }
        } else if (this.isSlamming) {
            this.velocity.y = 1080;
            this.velocity.x *= Math.max(0, 1 - 6 * deltaTime);
            if (typeof game !== 'undefined' && game && game.SpawnBurst && Math.random() < 0.65) {
                game.SpawnBurst(this.position.x, this.position.y - 8, "#ff2e88", 2, { speed: 70, size: 3, gravity: -120, life: 0.18 });
            }
        } else {
            // Horizontal movement with gentle preservation during speed boosts / wall-jump lock / knockback
            if (this.knockbackTimer <= 0) {
                const effectiveDir = this.wallJumpLockTimer > 0 ? 0 : moveDir;
                const isMoving = effectiveDir !== 0;
                const targetVx = effectiveDir * this.maxSpeed;
                const boostKeep = this.speedBoostTimer > 0 && Math.abs(this.velocity.x) > this.maxSpeed && Math.sign(this.velocity.x) === Math.sign(effectiveDir);

                if (boostKeep) {
                    // Gently decay speed boost momentum above maxSpeed
                    const drag = 260;
                    this.velocity.x -= Math.sign(this.velocity.x) * drag * deltaTime;
                } else if (isMoving) {
                    const accel = this.isGrounded ? this.groundAccel : this.airAccel;
                    if (this.velocity.x < targetVx) {
                        this.velocity.x = Math.min(targetVx, this.velocity.x + accel * deltaTime);
                    } else if (this.velocity.x > targetVx) {
                        this.velocity.x = Math.max(targetVx, this.velocity.x - accel * deltaTime);
                    }
                } else if (this.wallJumpLockTimer <= 0) {
                    const decel = this.isGrounded ? this.groundDecel : (this.speedBoostTimer > 0 ? 280 : this.airDrag);
                    if (Math.abs(this.velocity.x) <= decel * deltaTime) {
                        this.velocity.x = 0;
                    } else {
                        this.velocity.x -= Math.sign(this.velocity.x) * decel * deltaTime;
                    }
                }
            }

            // Jump buffer
            const jumpDown = ctrl ? ctrl.IsJumpDown() : (Input.IsKeyDown(KEY_SPACE) || Input.IsKeyDown(KEY_W) || Input.IsKeyDown(KEY_UP));
            const jumpUp = ctrl ? ctrl.IsJumpUp() : (Input.IsKeyUp(KEY_SPACE) || Input.IsKeyUp(KEY_W) || Input.IsKeyUp(KEY_UP));
            if (jumpDown) {
                this.jumpBufferTimer = this.jumpBufferTime;
            } else {
                this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - deltaTime);
            }

            // 1) Ground / Coyote Jump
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
            }
            // 2) Wall-Jump
            else if (this.jumpBufferTimer > 0 && this.wallCoyoteTimer > 0) {
                const kickDir = -this.lastWallDir;
                this.velocity.x = kickDir * 375;
                this.velocity.y = -595;
                this.facingRight = kickDir > 0;
                this.wallJumpLockTimer = 0.12;
                this.wallCoyoteTimer = 0;
                this.jumpBufferTimer = 0;
                this.hasDoubleJumped = false;
                this.trailBoostTimer = 0.22;
                this.TriggerSquash(0.8, 1.22);
                if (typeof game !== 'undefined' && game) {
                    if (game.PlaySynth) game.PlaySynth('wallJump');
                    if (game.SpawnBurst) {
                        game.SpawnBurst(this.position.x + this.lastWallDir * (this.width / 2), this.position.y, "#00f3ff", 10, { speed: 170, size: 3 });
                    }
                }
            }
            // 3) Double Jump (with smart auto-trigger)
            else if (jumpDown && !this.hasDoubleJumped) {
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

            // Gravity (scaled cleanly inside Low-G zones)
            const gScale = this.inLowGravity ? this.gravityScale : 1.0;
            const grav = (this.velocity.y < 0 ? this.upGravity : this.fallGravity) * gScale;
            const capFall = this.inLowGravity ? 460 : this.maxFallSpeed;
            this.velocity.y = Math.min(capFall, this.velocity.y + grav * deltaTime);

            // Wall-Slide friction & sparks
            if (this.wallContactDir !== 0 && !this.isGrounded && this.velocity.y > 0 && (moveDir === this.wallContactDir || this.velocity.y > 90)) {
                this.isWallSliding = true;
                this.velocity.y = Math.min(this.velocity.y, 145);
                this.wallSparkTimer -= deltaTime;
                if (this.wallSparkTimer <= 0) {
                    this.wallSparkTimer = 0.07;
                    if (typeof game !== 'undefined' && game) {
                        if (game.PlaySynth) game.PlaySynth('wallSlide');
                        if (game.SpawnDust) {
                            game.SpawnDust(this.position.x + this.wallContactDir * (this.width / 2), this.position.y, 2, "#00f3ff");
                        }
                    }
                }
            }
        }

        // Shooting with smart auto-trigger + cooldown
        const shootDown = ctrl ? ctrl.IsShootDown() : Input.IsKeyDown(KEY_F);
        if (shootDown && this.shootTimer <= 0) {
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

        // Emit afterimages when dashing, slamming, invincible, or boosting
        if (this.dashTimer > 0 || this.isSlamming || this.activePowerUps.invincibility || this.trailBoostTimer > 0 || this.speedBoostTimer > 0) {
            this.afterimageTimer -= deltaTime;
            if (this.afterimageTimer <= 0) {
                this.afterimageTimer = (this.dashTimer > 0 || this.isSlamming) ? 0.022 : 0.038;
                this.afterimages.push({
                    x: this.position.x,
                    y: this.position.y,
                    facingRight: this.facingRight,
                    state: this.currentState,
                    frame: this.currentFrame,
                    color: this.activePowerUps.invincibility ? "#ffff00" : ((this.dashTimer > 0 || this.isSlamming) ? "#ff2e88" : "#00f3ff"),
                    alpha: (this.dashTimer > 0 || this.isSlamming) ? 0.56 : 0.42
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
        const ctx = (renderer && renderer.ctx) || (typeof game !== 'undefined' && game && game.ctx) || document.getElementById('myCanvas').getContext('2d');

        // Afterimage trail
        for (let i = 0; i < this.afterimages.length; i++) {
            const ghost = this.afterimages[i];
            ctx.save();
            ctx.shadowColor = ghost.color;
            ctx.shadowBlur = 10;
            this.DrawSpriteFrame(ctx, ghost.state, ghost.frame, ghost.x, ghost.y, ghost.facingRight, 1, 1, ghost.alpha);
            ctx.restore();
        }

        // Magnet aura
        if (this.activePowerUps.magnet) {
            const r = 26 + ((performance.now() * 0.04) % 18);
            ctx.save();
            ctx.globalAlpha = 0.52 * (1 - (r - 26) / 18);
            ctx.strokeStyle = "#00f3ff";
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.arc(this.position.x, this.position.y, 44 - (r - 26), 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        // Diegetic dash energy ring / pip near player's shoulder
        const readyPct = this.dashReadyPct;
        const pipX = this.position.x + (this.facingRight ? -22 : 22);
        const pipY = this.position.y - 24;
        ctx.save();
        if (readyPct >= 1) {
            ctx.globalAlpha = this.dashReadyGlowTimer > 0 ? 0.92 : 0.42;
            ctx.fillStyle = "#00f3ff";
            ctx.shadowColor = "#00f3ff";
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(pipX, pipY, 3.6, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.globalAlpha = 0.85;
            ctx.strokeStyle = "rgba(255, 46, 136, 0.35)";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(pipX, pipY, 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "#ff2e88";
            ctx.beginPath();
            ctx.arc(pipX, pipY, 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * readyPct);
            ctx.stroke();
        }
        ctx.restore();

        // Air Slam energy cone
        if (this.isSlamming) {
            ctx.save();
            ctx.strokeStyle = "#ff2e88";
            ctx.fillStyle = "rgba(255, 46, 136, 0.28)";
            ctx.lineWidth = 2.5;
            ctx.shadowColor = "#ff2e88";
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.moveTo(this.position.x, this.position.y + 24);
            ctx.lineTo(this.position.x - 22, this.position.y - 12);
            ctx.lineTo(this.position.x + 22, this.position.y - 12);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // Phase Dash aura ring
        if (this.isDashing) {
            ctx.save();
            ctx.strokeStyle = "#00f3ff";
            ctx.lineWidth = 2.5;
            ctx.shadowColor = "#00f3ff";
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.ellipse(this.position.x, this.position.y, 26, 18, 0, 0, Math.PI * 2);
            ctx.stroke();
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

        if (this.hitFlashTimer > 0) {
            ctx.save();
            const g = ctx.createRadialGradient(this.position.x, this.position.y, 4, this.position.x, this.position.y, 30);
            g.addColorStop(0, "rgba(255, 255, 255, 0.72)");
            g.addColorStop(0.6, "rgba(255, 42, 85, 0.35)");
            g.addColorStop(1, "rgba(255, 42, 85, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(this.position.x, this.position.y, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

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
