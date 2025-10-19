// Player class - 玩家角色类
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.speed = 200;
        this.health = 100;
        this.maxHealth = 100;
        
        // Combat stats
        this.damage = 35; // 增加伤害，确保能够快速击杀敌人
        this.attackSpeed = 1.0;
        this.lastAttackTime = 0;
        this.range = 300;
        
        // Movement
        this.velocity = { x: 0, y: 0 };
        this.acceleration = 20000;
        this.friction = 0.8;
        
        // New Advanced Skills System
        this.skills = {
            // Active skills with cooldowns
            chainLightning: { level: 0, cooldown: 0, maxCooldown: 5000 },
            flameRing: { level: 0, cooldown: 0, maxCooldown: 12000, active: false, duration: 0 },
            timeSlow: { level: 0, cooldown: 0, maxCooldown: 15000, active: false, duration: 0 },
            shadowClone: { level: 0, cooldown: 0, maxCooldown: 20000, active: false, duration: 0, clones: [] },
            energyPulse: { level: 0, cooldown: 0, maxCooldown: 8000 },
            iceShard: { level: 0, cooldown: 0, maxCooldown: 6000 },
            rageBurst: { level: 0, cooldown: 0, maxCooldown: 15000, active: false, duration: 0 },
            
            // Passive skills
            vampireStrike: { level: 0 }
        };
        
        // Skill effects storage
        this.skillEffects = [];
        
        // Skill hotkeys (1-8 for skills)
        this.skillHotkeys = ['1', '2', '3', '4', '5', '6', '7', '8'];
        
        // Bow charging system
        this.isCharging = false;
        this.chargeStartTime = 0;
        this.maxChargeTime = 2000; // 2 seconds for full charge
        this.currentCharge = 0;
    }
    
    update(deltaTime, game) {
        this.handleInput(deltaTime, game);
        this.updateMovement(deltaTime, game);
        this.updateSkills(deltaTime);
        this.handleCombat(deltaTime, game);
        this.constrainToCanvas(game);
    }
    
    handleInput(deltaTime, game) {
        const input = { x: 0, y: 0 };
        
        if (game.keys['w'] || game.keys['arrowup']) input.y -= 1;
        if (game.keys['s'] || game.keys['arrowdown']) input.y += 1;
        if (game.keys['a'] || game.keys['arrowleft']) input.x -= 1;
        if (game.keys['d'] || game.keys['arrowright']) input.x += 1;
        
        // Normalize diagonal movement
        if (input.x !== 0 && input.y !== 0) {
            input.x *= 0.707;
            input.y *= 0.707;
        }
        
        // Apply acceleration
        const currentSpeed = this.speed * (1 + this.skills.speedBoostLevel * 0.2);
        this.velocity.x += input.x * this.acceleration * deltaTime;
        this.velocity.y += input.y * this.acceleration * deltaTime;
        
        // Limit velocity
        const maxSpeed = currentSpeed;
        const currentVelMag = Math.sqrt(this.velocity.x ** 2 + this.velocity.y ** 2);
        if (currentVelMag > maxSpeed) {
            this.velocity.x = (this.velocity.x / currentVelMag) * maxSpeed;
            this.velocity.y = (this.velocity.y / currentVelMag) * maxSpeed;
        }
        
        // Handle skill activation
        if (game.keys['1']) this.activateChainLightning(game);
        if (game.keys['2']) this.activateFlameRing(game);
        if (game.keys['3']) this.activateTimeSlow(game);
        if (game.keys['4']) this.activateShadowClone(game);
        if (game.keys['5']) this.activateEnergyPulse(game);
        if (game.keys['6']) this.activateIceShard(game);
        if (game.keys['7']) this.activateRageBurst(game);
    }
    
    updateMovement(deltaTime, game) {
        // Apply friction
        this.velocity.x *= this.friction;
        this.velocity.y *= this.friction;
        
        // Store old position for collision detection
        const oldX = this.x;
        const oldY = this.y;
        
        // Update position
        const newX = this.x + this.velocity.x * deltaTime;
        const newY = this.y + this.velocity.y * deltaTime;
        
        // Check collision with obstacles
        let canMoveX = true;
        let canMoveY = true;
        
        for (const obstacle of game.obstacles) {
            // Check X movement collision
            if (this.checkObstacleCollision(newX, oldY, obstacle)) {
                canMoveX = false;
            }
            
            // Check Y movement collision
            if (this.checkObstacleCollision(oldX, newY, obstacle)) {
                canMoveY = false;
            }
        }
        
        // Apply movement if no collision
        if (canMoveX) {
            this.x = newX;
        } else {
            this.velocity.x = 0; // Stop horizontal movement
        }
        
        if (canMoveY) {
            this.y = newY;
        } else {
            this.velocity.y = 0; // Stop vertical movement
        }
    }
    
    checkObstacleCollision(x, y, obstacle) {
        const playerLeft = x - this.width / 2;
        const playerRight = x + this.width / 2;
        const playerTop = y - this.height / 2;
        const playerBottom = y + this.height / 2;
        
        const obstacleLeft = obstacle.x - obstacle.width / 2;
        const obstacleRight = obstacle.x + obstacle.width / 2;
        const obstacleTop = obstacle.y - obstacle.height / 2;
        const obstacleBottom = obstacle.y + obstacle.height / 2;
        
        return playerLeft < obstacleRight &&
               playerRight > obstacleLeft &&
               playerTop < obstacleBottom &&
               playerBottom > obstacleTop;
    }
    
    updateSkills(deltaTime) {
        // Update all skill cooldowns
        for (const skillName in this.skills) {
            const skill = this.skills[skillName];
            if (skill.cooldown > 0) {
                skill.cooldown -= deltaTime;
                if (skill.cooldown < 0) skill.cooldown = 0;
            }
        }
        
        // Update active skill durations
        // Flame Ring
        if (this.skills.flameRing.active && this.skills.flameRing.duration > 0) {
            this.skills.flameRing.duration -= deltaTime;
            if (this.skills.flameRing.duration <= 0) {
                this.skills.flameRing.active = false;
            }
        }
        
        // Time Slow
        if (this.skills.timeSlow.active && this.skills.timeSlow.duration > 0) {
            this.skills.timeSlow.duration -= deltaTime;
            if (this.skills.timeSlow.duration <= 0) {
                this.skills.timeSlow.active = false;
            }
        }
        
        // Shadow Clone
        if (this.skills.shadowClone.active && this.skills.shadowClone.duration > 0) {
            this.skills.shadowClone.duration -= deltaTime;
            if (this.skills.shadowClone.duration <= 0) {
                this.skills.shadowClone.active = false;
                this.skills.shadowClone.clones = [];
            }
        }
        
        // Rage Burst
        if (this.skills.rageBurst.active && this.skills.rageBurst.duration > 0) {
            this.skills.rageBurst.duration -= deltaTime;
            if (this.skills.rageBurst.duration <= 0) {
                this.skills.rageBurst.active = false;
            }
        }
        
        // Update skill effects
        for (let i = this.skillEffects.length - 1; i >= 0; i--) {
            const effect = this.skillEffects[i];
            effect.duration -= deltaTime;
            if (effect.duration <= 0) {
                this.skillEffects.splice(i, 1);
            }
        }
    }
    
    handleCombat(deltaTime, game) {
        // Handle bow charging system
        if (game.mouse.rightPressed) {
            if (!this.isCharging) {
                // Start charging
                this.isCharging = true;
                this.chargeStartTime = performance.now();
            } else {
                // Update charge
                const elapsed = performance.now() - this.chargeStartTime;
                this.currentCharge = Math.min(elapsed / this.maxChargeTime, 1.0);
            }
        } else if (this.isCharging) {
            // Release charged shot
            this.shootChargedBullet(game);
            this.isCharging = false;
            this.currentCharge = 0;
        }
        
        // Handle sword attack with spacebar
        if (game.keys[' ']) {
            const currentTime = performance.now() / 1000;
            const swordCooldown = 0.5; // Sword attack cooldown
            
            if (currentTime - (this.lastSwordAttack || 0) >= swordCooldown) {
                this.performSwordAttack(game);
                this.lastSwordAttack = currentTime;
            }
        }
    }
    
    performSwordAttack(game) {
        const swordRange = 80; // Sword attack range
        const swordDamage = this.damage * 2; // Sword does more damage than bullets
        
        // Find enemies within sword range
        for (const enemy of game.enemies) {
            const distance = Math.sqrt((enemy.x - this.x) ** 2 + (enemy.y - this.y) ** 2);
            if (distance <= swordRange) {
                enemy.takeDamage(swordDamage);
                
                // Apply vampire strike healing if player has the skill
                if (this.skills.vampireStrike.level > 0) {
                    this.applyVampireStrike(swordDamage);
                }
                
                // Mark enemy for removal if dead
                if (enemy.health <= 0) {
                    enemy.markedForDeath = true;
                }
            }
        }
        
        // Create visual effect for sword attack
        this.swordAttackEffect = {
            active: true,
            startTime: performance.now(),
            duration: 300 // 300ms effect
        };
    }

    attack(target, game) {
        const angle = Math.atan2(target.y - this.y, target.x - this.x);
        const damage = this.damage * (1 + this.skills.damageBoostLevel * 0.3);
        
        // Create bullets based on multi-shot level
        const bulletCount = 1 + this.skills.multiShotLevel;
        const spreadAngle = this.skills.multiShotLevel > 0 ? 0.3 : 0;
        
        for (let i = 0; i < bulletCount; i++) {
            let bulletAngle = angle;
            if (bulletCount > 1) {
                bulletAngle += (i - (bulletCount - 1) / 2) * spreadAngle;
            }
            
            const bullet = new PlayerArrow(
                this.x, this.y, bulletAngle, damage, this.skills.pierceLevel
            );
            game.projectiles.push(bullet);
        }
    }
    
    takeDamage(amount) {
        if (this.skills.shieldActive) {
            return; // Shield blocks all damage
        }
        
        this.health -= amount;
        if (this.health < 0) this.health = 0;
    }
    
    constrainToCanvas(game) {
        const margin = this.width / 2;
        this.x = Math.max(margin, Math.min(game.canvas.width - margin, this.x));
        this.y = Math.max(margin, Math.min(game.canvas.height - margin, this.y));
    }
    
    render(ctx) {
        ctx.save();
        
        // Draw shield effect
        if (this.skills.shieldActive) {
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.width / 2 + 10, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Draw sword attack effect
        if (this.swordAttackEffect && this.swordAttackEffect.active) {
            const elapsed = performance.now() - this.swordAttackEffect.startTime;
            if (elapsed < this.swordAttackEffect.duration) {
                const progress = elapsed / this.swordAttackEffect.duration;
                const radius = 80 * (1 - progress * 0.3); // Slightly shrinking circle
                const alpha = 1 - progress;
                
                // Draw sword attack range
                ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
                ctx.stroke();
                
                // Draw only 3 sword emojis around the player
                ctx.font = '24px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                const swordCount = 3; // Changed from 8 to 3
                for (let i = 0; i < swordCount; i++) {
                    const angle = (i / swordCount) * Math.PI * 2 + (elapsed * 0.008); // Slower rotation
                    const swordX = this.x + Math.cos(angle) * (radius * 0.7);
                    const swordY = this.y + Math.sin(angle) * (radius * 0.7);
                    
                    ctx.save();
                    ctx.translate(swordX, swordY);
                    ctx.rotate(angle + Math.PI / 2);
                    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
                    ctx.fillText('🗡️', 0, 0);
                    ctx.restore();
                }
            } else {
                this.swordAttackEffect.active = false;
            }
        }
        
        // Draw player
        ctx.fillStyle = '#0066ff';
        ctx.fillRect(this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
        
        // Draw health bar
        const barWidth = this.width;
        const barHeight = 4;
        const barY = this.y - this.height / 2 - 10;
        
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(this.x - barWidth / 2, barY, barWidth, barHeight);
        
        ctx.fillStyle = '#00ff00';
        const healthPercent = this.health / this.maxHealth;
        ctx.fillRect(this.x - barWidth / 2, barY, barWidth * healthPercent, barHeight);
        
        // Draw charge indicator
        if (this.isCharging) {
            const chargeBarWidth = 60;
            const chargeBarHeight = 8;
            const chargeBarY = this.y - this.height / 2 - 25;
            
            // Background
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(this.x - chargeBarWidth / 2, chargeBarY, chargeBarWidth, chargeBarHeight);
            
            // Charge fill
            const chargeColor = this.currentCharge < 0.5 ? '#ffff00' : 
                               this.currentCharge < 0.8 ? '#ff8800' : '#ff0000';
            ctx.fillStyle = chargeColor;
            ctx.fillRect(this.x - chargeBarWidth / 2, chargeBarY, chargeBarWidth * this.currentCharge, chargeBarHeight);
            
            // Border
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.strokeRect(this.x - chargeBarWidth / 2, chargeBarY, chargeBarWidth, chargeBarHeight);
        }
        
        ctx.restore();
    }
    
    shootChargedBullet(game) {
        // Shoot towards mouse position
        const dx = game.mouse.x - this.x;
        const dy = game.mouse.y - this.y;
        const angle = Math.atan2(dy, dx);
        
        // Calculate enhanced damage based on charge - only significant damage increase after 50% charge
        const baseDamage = this.damage * (1 + this.skills.damageBoostLevel * 0.3);
        const chargeMultiplier = this.currentCharge < 0.5 ? 
            (1 + this.currentCharge * 0.2) : // Minimal increase for low charge (1x to 1.1x)
            (1.1 + (this.currentCharge - 0.5) * 3.8); // Significant increase for high charge (1.1x to 3x)
        const chargeDamage = baseDamage * chargeMultiplier;
        
        const bullet = new PlayerArrow(
            this.x, this.y, angle, chargeDamage, this.skills.pierceLevel
        );
        
        game.projectiles.push(bullet);
        
        // Multi-shot based on charge level
        if (this.skills.multiShotLevel > 0) {
            const spreadAngle = 0.3;
            const multiShotCount = Math.floor(this.skills.multiShotLevel * (1 + this.currentCharge));
            
            for (let i = 1; i <= multiShotCount; i++) {
                const leftAngle = angle - spreadAngle * i;
                const rightAngle = angle + spreadAngle * i;
                game.projectiles.push(new PlayerArrow(this.x, this.y, leftAngle, chargeDamage, this.skills.pierceLevel));
                game.projectiles.push(new PlayerArrow(this.x, this.y, rightAngle, chargeDamage, this.skills.pierceLevel));
            }
        }
    }
    
    updateChargeIndicator() {
        const chargeIndicator = document.getElementById('chargeIndicator');
        const chargeFill = document.getElementById('chargeFill');
        
        if (this.bowCharging) {
            const chargeTime = performance.now() - this.chargeStartTime;
            const chargePercent = Math.min(chargeTime / 2000, 1); // 2 second max charge
            
            chargeIndicator.style.display = 'block';
            chargeFill.style.width = (chargePercent * 100) + '%';
            
            // Change color based on charge level
            if (chargePercent < 0.5) {
                chargeFill.style.backgroundColor = '#ffff00'; // Yellow
            } else if (chargePercent < 0.8) {
                chargeFill.style.backgroundColor = '#ff8800'; // Orange
            } else {
                chargeFill.style.backgroundColor = '#ff0000'; // Red
            }
        }
    }
    
    hideChargeIndicator() {
        const chargeIndicator = document.getElementById('chargeIndicator');
        chargeIndicator.style.display = 'none';
    }
    
    // ========== NEW SKILL SYSTEM METHODS ==========
    
    // Skill activation methods
    activateChainLightning(game) {
        if (this.skills.chainLightning.level === 0 || this.skills.chainLightning.cooldown > 0) return;
        
        this.skills.chainLightning.cooldown = this.skills.chainLightning.maxCooldown;
        
        // Find nearest enemy to start chain
        let nearestEnemy = null;
        let nearestDistance = Infinity;
        
        for (const enemy of game.enemies) {
            const distance = Math.sqrt((enemy.x - this.x) ** 2 + (enemy.y - this.y) ** 2);
            if (distance < nearestDistance && distance <= 200) {
                nearestDistance = distance;
                nearestEnemy = enemy;
            }
        }
        
        if (nearestEnemy) {
            this.createChainLightning(game, nearestEnemy, this.skills.chainLightning.level);
        }
    }
    
    createChainLightning(game, startEnemy, chainsLeft, hitEnemies = []) {
        if (chainsLeft <= 0 || hitEnemies.includes(startEnemy)) return;
        
        // Damage current enemy
        const damage = this.damage * (1 + this.skills.chainLightning.level * 0.1);
        startEnemy.takeDamage(damage);
        hitEnemies.push(startEnemy);
        
        // Add visual effect
        this.skillEffects.push({
            type: 'chainLightning',
            x: startEnemy.x,
            y: startEnemy.y,
            duration: 300
        });
        
        // Find next enemy to chain to
        if (chainsLeft > 1) {
            let nextEnemy = null;
            let nearestDistance = Infinity;
            
            for (const enemy of game.enemies) {
                if (hitEnemies.includes(enemy)) continue;
                const distance = Math.sqrt((enemy.x - startEnemy.x) ** 2 + (enemy.y - startEnemy.y) ** 2);
                if (distance < nearestDistance && distance <= 150) {
                    nearestDistance = distance;
                    nextEnemy = enemy;
                }
            }
            
            if (nextEnemy) {
                setTimeout(() => {
                    this.createChainLightning(game, nextEnemy, chainsLeft - 1, hitEnemies);
                }, 100);
            }
        }
    }
    
    activateFlameRing(game) {
        if (this.skills.flameRing.level === 0 || this.skills.flameRing.cooldown > 0) return;
        
        this.skills.flameRing.cooldown = this.skills.flameRing.maxCooldown;
        this.skills.flameRing.active = true;
        this.skills.flameRing.duration = 6000 + (this.skills.flameRing.level * 1000); // 6-16 seconds
    }
    
    activateTimeSlow(game) {
        if (this.skills.timeSlow.level === 0 || this.skills.timeSlow.cooldown > 0) return;
        
        this.skills.timeSlow.cooldown = this.skills.timeSlow.maxCooldown;
        this.skills.timeSlow.active = true;
        this.skills.timeSlow.duration = 3000 + (this.skills.timeSlow.level * 500); // 3-8 seconds
    }
    
    activateShadowClone(game) {
        if (this.skills.shadowClone.level === 0 || this.skills.shadowClone.cooldown > 0) return;
        
        this.skills.shadowClone.cooldown = this.skills.shadowClone.maxCooldown;
        this.skills.shadowClone.active = true;
        this.skills.shadowClone.duration = 10000 + (this.skills.shadowClone.level * 2000); // 10-30 seconds
        
        // Create shadow clones
        this.skills.shadowClone.clones = [];
        const cloneCount = Math.min(this.skills.shadowClone.level, 3);
        for (let i = 0; i < cloneCount; i++) {
            this.skills.shadowClone.clones.push({
                x: this.x + (Math.random() - 0.5) * 100,
                y: this.y + (Math.random() - 0.5) * 100,
                lastAttackTime: 0
            });
        }
    }
    
    activateEnergyPulse(game) {
        if (this.skills.energyPulse.level === 0 || this.skills.energyPulse.cooldown > 0) return;
        
        this.skills.energyPulse.cooldown = this.skills.energyPulse.maxCooldown;
        
        const range = 100 + (this.skills.energyPulse.level * 20); // 100-300 range
        const damage = this.damage * (1.5 + this.skills.energyPulse.level * 0.3);
        
        // Damage and knockback enemies
        for (const enemy of game.enemies) {
            const distance = Math.sqrt((enemy.x - this.x) ** 2 + (enemy.y - this.y) ** 2);
            if (distance <= range) {
                enemy.takeDamage(damage);
                
                // Knockback effect
                const angle = Math.atan2(enemy.y - this.y, enemy.x - this.x);
                const knockbackForce = 200 + (this.skills.energyPulse.level * 50);
                enemy.x += Math.cos(angle) * knockbackForce * 0.1;
                enemy.y += Math.sin(angle) * knockbackForce * 0.1;
            }
        }
        
        // Add visual effect
        this.skillEffects.push({
            type: 'energyPulse',
            x: this.x,
            y: this.y,
            range: range,
            duration: 500
        });
    }
    
    activateIceShard(game) {
        if (this.skills.iceShard.level === 0 || this.skills.iceShard.cooldown > 0) return;
        
        this.skills.iceShard.cooldown = this.skills.iceShard.maxCooldown;
        
        const shardCount = 3 + this.skills.iceShard.level; // 4-13 shards
        const damage = this.damage * (0.8 + this.skills.iceShard.level * 0.1);
        
        // Find nearest enemy for targeting
        let targetAngle = 0;
        let nearestEnemy = null;
        let nearestDistance = Infinity;
        
        for (const enemy of game.enemies) {
            const distance = Math.sqrt((enemy.x - this.x) ** 2 + (enemy.y - this.y) ** 2);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestEnemy = enemy;
            }
        }
        
        if (nearestEnemy) {
            targetAngle = Math.atan2(nearestEnemy.y - this.y, nearestEnemy.x - this.x);
        }
        
        // Create ice shards
        for (let i = 0; i < shardCount; i++) {
            const spreadAngle = (i - (shardCount - 1) / 2) * 0.2;
            const angle = targetAngle + spreadAngle;
            
            game.projectiles.push(new IceShard(this.x, this.y, angle, damage, this.skills.iceShard.level));
        }
    }
    
    activateRageBurst(game) {
        if (this.skills.rageBurst.level === 0 || this.skills.rageBurst.cooldown > 0) return;
        
        this.skills.rageBurst.cooldown = this.skills.rageBurst.maxCooldown;
        this.skills.rageBurst.active = true;
        this.skills.rageBurst.duration = 5000 + (this.skills.rageBurst.level * 1000); // 5-15 seconds
    }
    
    // Passive skill effects
    applyVampireStrike(damage) {
        if (this.skills.vampireStrike.level === 0) return;
        
        const healAmount = damage * (0.05 + this.skills.vampireStrike.level * 0.02); // 5-25% lifesteal
        this.health = Math.min(this.maxHealth, this.health + healAmount);
        
        // Add visual effect
        this.skillEffects.push({
            type: 'vampireStrike',
            x: this.x,
            y: this.y - 30,
            healAmount: healAmount,
            duration: 1000
        });
    }
    
    // Get current damage with skill modifiers
    getCurrentDamage() {
        let damage = this.damage;
        
        // Rage Burst bonus
        if (this.skills.rageBurst.active) {
            damage *= (1.5 + this.skills.rageBurst.level * 0.1); // 150-250% damage
        }
        
        return damage;
    }
    
    // Get current speed with skill modifiers
    getCurrentSpeed() {
        let speed = this.speed;
        
        // Rage Burst bonus
        if (this.skills.rageBurst.active) {
            speed *= (1.3 + this.skills.rageBurst.level * 0.05); // 130-180% speed
        }
        
        return speed;
    }
}