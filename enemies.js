// Enemy classes - 敌人类
class MeleeEnemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 25;
        this.height = 25;
        this.speed = 80;
        this.health = 50;
        this.maxHealth = 50;
        this.damage = 15;
        this.expValue = 10;
        this.scoreValue = 100;
        this.markedForDeath = false;
        
        this.lastAttackTime = 0;
        this.attackCooldown = 1.5;
    }
    
    update(deltaTime, game) {
        if (!game.player) return;
        
        // Don't move if enemy is dead
        if (this.health <= 0 || this.markedForDeath) return;
        
        // Check for ice shard slow effect
        let speedMultiplier = 1.0;
        if (this.slowedUntil && performance.now() < this.slowedUntil) {
            speedMultiplier = this.slowFactor || 0.5;
        }
        
        // Move towards player
        const dx = game.player.x - this.x;
        const dy = game.player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0) {
            let moveSpeed = this.speed;
            
            // Apply time slow effect
            if (game.player.skills.timeSlowActive) {
                moveSpeed *= 0.3;
            }
            
            // Apply ice shard slow effect
            moveSpeed *= speedMultiplier;
            
            // Calculate new position
            const newX = this.x + (dx / distance) * moveSpeed * deltaTime;
            const newY = this.y + (dy / distance) * moveSpeed * deltaTime;
            
            // Check collision with obstacles before moving
            if (!this.checkObstacleCollision(newX, newY, game)) {
                this.x = newX;
                this.y = newY;
            }
        }
        
        // Attack player if close enough
        if (distance < 40) {
            const currentTime = performance.now() / 1000;
            if (currentTime - this.lastAttackTime >= this.attackCooldown) {
                game.player.takeDamage(this.damage);
                game.addScreenShake(5, 0.2);
                this.lastAttackTime = currentTime;
            }
        }
    }
    
    checkObstacleCollision(x, y, game) {
        for (const obstacle of game.obstacles) {
            if (x - this.width / 2 < obstacle.x + obstacle.width &&
                x + this.width / 2 > obstacle.x &&
                y - this.height / 2 < obstacle.y + obstacle.height &&
                y + this.height / 2 > obstacle.y) {
                return true;
            }
        }
        return false;
    }
    
    takeDamage(amount) {
        console.log(`MeleeEnemy takeDamage: health before=${this.health}, damage=${amount}`);
        this.health -= amount;
        console.log(`MeleeEnemy takeDamage: health after=${this.health}`);
        if (this.health <= 0) {
            this.markedForDeath = true;
            console.log(`MeleeEnemy marked for death! Final health: ${this.health}`);
        }
    }
    
    render(ctx) {
        // 不渲染已死亡的敌人
        if (this.health <= 0 || this.markedForDeath) {
            return;
        }
        
        // Draw zombie (green color)
        ctx.fillStyle = '#228B22'; // 森林绿色僵尸
        ctx.fillRect(this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
        
        // Draw zombie details
        ctx.fillStyle = '#006400'; // 深绿色细节
        ctx.fillRect(this.x - this.width / 4, this.y - this.height / 4, this.width / 2, this.height / 2);
        
        // Draw health bar
        const barWidth = this.width;
        const barHeight = 3;
        const barY = this.y - this.height / 2 - 8;
        
        ctx.fillStyle = '#660000';
        ctx.fillRect(this.x - barWidth / 2, barY, barWidth, barHeight);
        
        ctx.fillStyle = '#ff0000';
        const healthPercent = this.health / this.maxHealth;
        ctx.fillRect(this.x - barWidth / 2, barY, barWidth * healthPercent, barHeight);
    }
}

class ArcherEnemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 25;
        this.height = 25;
        this.speed = 60;
        this.health = 30;
        this.maxHealth = 30;
        this.damage = 20;
        this.expValue = 15;
        this.scoreValue = 150;
        this.markedForDeath = false;
        
        this.range = 250;
        this.optimalRange = 180;
        this.lastShotTime = 0;
        this.shootCooldown = 2.0;
    }
    
    update(deltaTime, game) {
        if (!game.player) return;
        
        // Don't move or shoot if enemy is dead
        if (this.health <= 0 || this.markedForDeath) return;
        
        // Check for ice shard slow effect
        let speedMultiplier = 1.0;
        if (this.slowedUntil && performance.now() < this.slowedUntil) {
            speedMultiplier = this.slowFactor || 0.5;
        }
        
        const dx = game.player.x - this.x;
        const dy = game.player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        let moveSpeed = this.speed;
        
        // Apply time slow effect
        if (game.player.skills.timeSlowActive) {
            moveSpeed *= 0.3;
        }
        
        // Apply ice shard slow effect
        moveSpeed *= speedMultiplier;
        
        // AI behavior
        if (distance > this.range) {
            // Move closer if too far
            const newX = this.x + (dx / distance) * moveSpeed * deltaTime;
            const newY = this.y + (dy / distance) * moveSpeed * deltaTime;
            
            // Check collision with obstacles before moving
            if (!this.checkObstacleCollision(newX, newY, game)) {
                this.x = newX;
                this.y = newY;
            }
        } else if (distance < this.optimalRange * 0.7) {
            // Move away if too close
            const newX = this.x - (dx / distance) * moveSpeed * deltaTime;
            const newY = this.y - (dy / distance) * moveSpeed * deltaTime;
            
            // Check collision with obstacles before moving
            if (!this.checkObstacleCollision(newX, newY, game)) {
                this.x = newX;
                this.y = newY;
            }
        }
        
        // Shoot at player
        if (distance <= this.range) {
            const currentTime = performance.now() / 1000;
            const shootCooldown = this.shootCooldown * (game.player.skills.timeSlowActive ? 2.0 : 1.0);
            
            if (currentTime - this.lastShotTime >= shootCooldown) {
                this.shootAtPlayer(game);
                this.lastShotTime = currentTime;
            }
        }
    }
    
    checkObstacleCollision(x, y, game) {
        for (const obstacle of game.obstacles) {
            if (x - this.width / 2 < obstacle.x + obstacle.width &&
                x + this.width / 2 > obstacle.x &&
                y - this.height / 2 < obstacle.y + obstacle.height &&
                y + this.height / 2 > obstacle.y) {
                return true;
            }
        }
        return false;
    }
    
    shootAtPlayer(game) {
        const angle = Math.atan2(game.player.y - this.y, game.player.x - this.x);
        const arrow = new EnemyArrow(this.x, this.y, angle, this.damage);
        game.projectiles.push(arrow);
    }
    
    takeDamage(amount) {
        console.log(`ArcherEnemy takeDamage: health before=${this.health}, damage=${amount}`);
        this.health -= amount;
        console.log(`ArcherEnemy takeDamage: health after=${this.health}`);
        if (this.health <= 0) {
            this.markedForDeath = true;
            console.log(`ArcherEnemy marked for death! Final health: ${this.health}`);
        }
    }
    
    render(ctx) {
        // 不渲染已死亡的敌人
        if (this.health <= 0 || this.markedForDeath) {
            return;
        }
        
        // Draw archer (white color)
        ctx.fillStyle = '#FFFFFF'; // 白色射手
        ctx.fillRect(this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
        
        // Draw archer details
        ctx.fillStyle = '#E0E0E0'; // 浅灰色细节
        ctx.fillRect(this.x - this.width / 4, this.y - this.height / 4, this.width / 2, this.height / 2);
        
        // Draw bow indicator (darker outline)
        ctx.strokeStyle = '#808080';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.width / 2 + 5, 0, Math.PI * 2);
        ctx.stroke();
        
        // Draw health bar
        const barWidth = this.width;
        const barHeight = 3;
        const barY = this.y - this.height / 2 - 8;
        
        ctx.fillStyle = '#660000';
        ctx.fillRect(this.x - barWidth / 2, barY, barWidth, barHeight);
        
        ctx.fillStyle = '#ff6600';
        const healthPercent = this.health / this.maxHealth;
        ctx.fillRect(this.x - barWidth / 2, barY, barWidth * healthPercent, barHeight);
    }
}