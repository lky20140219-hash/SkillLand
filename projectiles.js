// Projectile classes - 投射物类
class PlayerArrow {
    constructor(x, y, angle, damage, pierceLevel = 0) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = 600; // Increased speed for bullets
        this.damage = damage;
        this.pierceLevel = pierceLevel;
        this.pierceCount = 0;
        this.width = 6; // Smaller width for bullets
        this.height = 2; // Smaller height for bullets
        this.shouldRemove = false;
    }
    
    update(deltaTime, game) {
        // Move bullet
        this.x += Math.cos(this.angle) * this.speed * deltaTime;
        this.y += Math.sin(this.angle) * this.speed * deltaTime;
        
        // Check bounds
        if (this.x < 0 || this.x > game.canvas.width || 
            this.y < 0 || this.y > game.canvas.height) {
            this.shouldRemove = true;
            return;
        }
        
        // Check collision with enemies
        for (let i = game.enemies.length - 1; i >= 0; i--) {
            const enemy = game.enemies[i];
            if (this.checkCollision(enemy)) {
                console.log(`=== BULLET HIT DETECTED ===`);
                console.log(`Bullet damage: ${this.damage}`);
                console.log(`Enemy type: ${enemy.constructor.name}`);
                console.log(`Enemy health before: ${enemy.health}`);
                console.log(`Enemy markedForDeath before: ${enemy.markedForDeath}`);
                
                enemy.takeDamage(this.damage);
                game.addScreenShake(2, 0.1);
                
                console.log(`Enemy health after takeDamage: ${enemy.health}`);
                console.log(`Enemy markedForDeath after takeDamage: ${enemy.markedForDeath}`);
                
                // Apply vampire strike healing if player has the skill
                if (game.player && game.player.skills.vampireStrike.level > 0) {
                    game.player.applyVampireStrike(this.damage);
                }
                
                // Mark enemy for removal if dead (will be handled in main game loop)
                if (enemy.health <= 0) {
                    enemy.markedForDeath = true;
                    console.log(`Bullet logic: Enemy marked for death! Health: ${enemy.health}`);
                }
                
                this.pierceCount++;
                console.log(`Pierce count: ${this.pierceCount}, Pierce level: ${this.pierceLevel}`);
                
                // Remove bullet if it has no pierce ability OR if it has exceeded pierce level
                // Don't remove just because enemy died - let piercing bullets continue
                if (this.pierceLevel === 0 || this.pierceCount > this.pierceLevel) {
                    this.shouldRemove = true;
                    console.log(`Bullet marked for removal`);
                }
                console.log(`=== END BULLET HIT ===`);
                break;
            }
        }
    }
    
    checkCollision(enemy) {
        // More precise collision detection using bullet dimensions
        const bulletLeft = this.x - this.width / 2;
        const bulletRight = this.x + this.width / 2;
        const bulletTop = this.y - this.height / 2;
        const bulletBottom = this.y + this.height / 2;
        
        const enemyLeft = enemy.x - enemy.width / 2;
        const enemyRight = enemy.x + enemy.width / 2;
        const enemyTop = enemy.y - enemy.height / 2;
        const enemyBottom = enemy.y + enemy.height / 2;
        
        return bulletRight > enemyLeft &&
            bulletLeft < enemyRight &&
            bulletBottom > enemyTop &&
            bulletTop < enemyBottom;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        // Draw bullet with modern appearance
        // Bullet body (cylindrical)
        ctx.fillStyle = '#FFD700'; // Golden brass casing
        ctx.fillRect(-this.width / 2, -this.height / 4, this.width * 0.7, this.height / 2);
        
        // Bullet tip (pointed)
        ctx.fillStyle = '#C0C0C0'; // Silver bullet tip
        ctx.beginPath();
        ctx.moveTo(this.width / 2, 0);
        ctx.lineTo(this.width / 2 - 4, -this.height / 4);
        ctx.lineTo(this.width / 2 - 4, this.height / 4);
        ctx.closePath();
        ctx.fill();
        
        // Bullet trail effect
        ctx.fillStyle = 'rgba(255, 255, 0, 0.3)'; // Yellow glow trail
        ctx.fillRect(-this.width / 2 - 8, -this.height / 6, 8, this.height / 3);
        
        ctx.restore();
    }
}

class EnemyArrow {
    constructor(x, y, angle, damage) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = 300;
        this.damage = damage;
        this.width = 6;
        this.height = 2;
        this.shouldRemove = false;
    }
    
    update(deltaTime, game) {
        // Move arrow
        this.x += Math.cos(this.angle) * this.speed * deltaTime;
        this.y += Math.sin(this.angle) * this.speed * deltaTime;
        
        // Check bounds
        if (this.x < 0 || this.x > game.canvas.width || 
            this.y < 0 || this.y > game.canvas.height) {
            this.shouldRemove = true;
            return;
        }
        
        // Check collision with player
        if (game.player && this.checkCollision(game.player)) {
            game.player.takeDamage(this.damage);
            game.addScreenShake(3, 0.15);
            this.shouldRemove = true;
        }
    }
    
    checkCollision(player) {
        return this.x > player.x - player.width / 2 &&
               this.x < player.x + player.width / 2 &&
               this.y > player.y - player.height / 2 &&
               this.y < player.y + player.height / 2;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        ctx.fillStyle = '#ff4444';
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        
        ctx.restore();
    }
}

// Ice Shard projectile class
class IceShard {
    constructor(x, y, angle, damage, level) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = 350 + (level * 25); // Faster with higher level
        this.damage = damage;
        this.level = level;
        this.width = 6;
        this.height = 6;
        this.shouldRemove = false;
        this.slowDuration = 2000 + (level * 500); // 2-7 seconds slow
    }
    
    update(deltaTime, game) {
        // Move shard
        this.x += Math.cos(this.angle) * this.speed * deltaTime;
        this.y += Math.sin(this.angle) * this.speed * deltaTime;
        
        // Check bounds
        if (this.x < 0 || this.x > game.canvas.width || 
            this.y < 0 || this.y > game.canvas.height) {
            this.shouldRemove = true;
            return;
        }
        
        // Check collision with enemies
        for (let i = game.enemies.length - 1; i >= 0; i--) {
            const enemy = game.enemies[i];
            if (this.checkCollision(enemy)) {
                enemy.takeDamage(this.damage);
                
                // Apply slow effect
                enemy.slowedUntil = performance.now() + this.slowDuration;
                enemy.slowFactor = 0.3 + (this.level * 0.05); // 30-80% speed reduction
                
                this.shouldRemove = true;
                break;
            }
        }
    }
    
    checkCollision(enemy) {
        return this.x < enemy.x + enemy.width &&
               this.x + this.width > enemy.x &&
               this.y < enemy.y + enemy.height &&
               this.y + this.height > enemy.y;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        // Draw ice shard with enhanced visual effects
        const time = Date.now() * 0.01;
        
        // Ice crystal glow effect
        ctx.shadowColor = '#87CEEB';
        ctx.shadowBlur = 8;
        
        // Main ice shard body
        ctx.fillStyle = '#B0E0E6';
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
        
        // Ice crystal core
        ctx.fillStyle = '#87CEEB';
        ctx.fillRect(-this.width/3, -this.height/3, this.width * 2/3, this.height * 2/3);
        
        // Crystalline structure lines
        ctx.strokeStyle = '#E0FFFF';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-this.width/2, 0);
        ctx.lineTo(this.width/2, 0);
        ctx.moveTo(0, -this.height/2);
        ctx.lineTo(0, this.height/2);
        ctx.moveTo(-this.width/3, -this.height/3);
        ctx.lineTo(this.width/3, this.height/3);
        ctx.moveTo(-this.width/3, this.height/3);
        ctx.lineTo(this.width/3, -this.height/3);
        ctx.stroke();
        
        // Trailing ice particles
        for (let i = 0; i < 3; i++) {
            const trailX = -Math.cos(0) * (i + 1) * 8;
            const trailY = -Math.sin(0) * (i + 1) * 8;
            const alpha = 0.6 - i * 0.2;
            
            ctx.fillStyle = `rgba(176, 224, 230, ${alpha})`;
            ctx.beginPath();
            ctx.arc(trailX, trailY, 2 - i * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
}