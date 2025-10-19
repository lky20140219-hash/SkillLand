// Game class - Main game controller
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = 1200;
        this.canvas.height = 900;
        
        // Game state
        this.isRunning = false;
        this.isPaused = false;
        this.gameOver = false;
        this.level = 1;
        this.score = 0;
        this.experience = 0;
        this.experienceToNext = 100;
        
        // Game objects
        this.player = null;
        this.enemies = [];
        this.projectiles = [];
        this.spawners = [];
        
        // Camera and effects
        this.camera = { x: 0, y: 0 };
        this.screenShake = { x: 0, y: 0, intensity: 0, duration: 0 };
        
        // Input handling
        this.keys = {};
        this.mouse = { x: 0, y: 0, pressed: false, rightPressed: false };
        
        // Audio system
        this.audioContext = null;
        this.sounds = {};
        
        // Skill system
        this.skillSystem = null;
        
        // UI elements
        this.ui = {
            healthBar: document.querySelector('.health-fill'),
            levelDisplay: document.querySelector('.level-display'),
            scoreDisplay: document.querySelector('.score-display'),
            expBar: document.querySelector('.exp-fill'),
            gameOverScreen: document.getElementById('gameOverModal'),
            levelUpScreen: document.getElementById('levelUpModal'),
            skillButtons: document.querySelectorAll('.skill-button')
        };
        
        // Add obstacles
        this.obstacles = [];
        this.generateObstacles();
        
        // Add bow charge system
        this.bowCharging = false;
        this.chargeStartTime = 0;
        this.maxChargeTime = 2000; // 2 seconds max charge
        
        // Render obstacles in render method
        this.renderObstacles = true;
        
        // Initialize systems
        this.initializeAudio();
        this.setupEventListeners();
        this.updateUI();
    }
    
    initializeGame() {
        // Create player
        this.player = new Player(this.canvas.width / 2, this.canvas.height / 2);
        
        // Initialize skill system
        this.skillSystem = new SkillSystem(this.player);
        
        // Create spawners
        this.spawners = [
            new Spawner(0, 0, this.canvas.width, this.canvas.height)
        ];
        
        // Reset game state
        this.enemies = [];
        this.projectiles = [];
        this.level = 1;
        this.score = 0;
        this.experience = 0;
        this.experienceToNext = 100;
        this.gameOver = false;
        this.isPaused = false;
        
        this.updateUI();
    }
    
    generateObstacles() {
        // Generate random obstacles (trees, rocks, etc.)
        const numObstacles = 15;
        for (let i = 0; i < numObstacles; i++) {
            let x, y;
            let validPosition = false;
            let attempts = 0;
            
            while (!validPosition && attempts < 50) {
                x = Math.random() * (this.canvas.width - 100) + 50;
                y = Math.random() * (this.canvas.height - 100) + 50;
                
                // Check distance from center (player spawn)
                const centerX = this.canvas.width / 2;
                const centerY = this.canvas.height / 2;
                const distanceFromCenter = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
                
                if (distanceFromCenter > 100) {
                    validPosition = true;
                }
                attempts++;
            }
            
            if (validPosition) {
                this.obstacles.push({
                    x: x,
                    y: y,
                    width: 40 + Math.random() * 20,
                    height: 40 + Math.random() * 20,
                    type: Math.random() > 0.5 ? 'tree' : 'rock'
                });
            }
        }
    }
    
    initializeAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Audio not supported');
        }
    }
    
    setupEventListeners() {
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
            if (e.key === ' ') e.preventDefault();
            
            // 添加重置怪物的快捷键 R
            if (e.key.toLowerCase() === 'r') {
                this.resetMonsters();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // Mouse events
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        
        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 2) { // Right mouse button
                this.mouse.rightPressed = true;
            } else {
                this.mouse.pressed = true;
            }
            if (this.audioContext && this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
        });
        
        this.canvas.addEventListener('mouseup', (e) => {
            if (e.button === 2) { // Right mouse button
                this.mouse.rightPressed = false;
            } else {
                this.mouse.pressed = false;
            }
        });
        
        // Prevent context menu on right click
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
        
        // Skill button events
        this.ui.skillButtons.forEach((button, index) => {
            button.addEventListener('click', () => {
                if (this.skillSystem) {
                    this.skillSystem.selectSkill(index);
                    this.hideLevelUpScreen();
                    this.isPaused = false;
                }
            });
        });
    }
    
    start() {
        this.initializeGame();
        this.isRunning = true;
        this.gameLoop();
    }
    
    restart() {
        // Reset all game state
        this.enemies = [];
        this.projectiles = [];
        this.spawners = [];
        
        // Reset camera and effects
        this.camera = { x: 0, y: 0 };
        this.screenShake = { x: 0, y: 0, intensity: 0, duration: 0 };
        
        // Reset input
        this.keys = {};
        this.mouse = { x: 0, y: 0, pressed: false };
        
        // Reset skill system
        if (this.skillSystem) {
            this.skillSystem.reset();
        }
        
        // Reinitialize game
        this.initializeGame();
        
        // Update UI
        this.updateUI();
        this.hideGameOverScreen();
        this.hideLevelUpScreen();
        
        // Restart game loop
        this.isRunning = true;
        this.gameLoop();
    }

    // 重置怪物但保持造型不变
    resetMonsters() {
        console.log('重置怪物中...');
        
        // 清空所有敌人
        this.enemies = [];
        
        // 确保spawners存在，如果不存在则重新创建
        if (!this.spawners || this.spawners.length === 0) {
            this.spawners = [
                new Spawner(0, 0, this.canvas.width, this.canvas.height)
            ];
        }
        
        // 重置生成器状态
        for (const spawner of this.spawners) {
            spawner.spawnTimer = 0;
            spawner.spawnInterval = 2.0; // 恢复初始生成间隔
        }
        
        // 清空敌人的子弹
        this.projectiles = this.projectiles.filter(projectile => 
            !(projectile instanceof EnemyArrow)
        );
        
        console.log('怪物重置完成！');
    }
    
    gameLoop() {
        if (!this.isRunning) return;
        
        const currentTime = performance.now();
        const deltaTime = (currentTime - (this.lastTime || currentTime)) / 1000;
        this.lastTime = currentTime;
        
        if (!this.isPaused && !this.gameOver) {
            this.update(deltaTime);
        }
        
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update(deltaTime) {
        // Update player
        if (this.player) {
            this.player.update(deltaTime, this);
        }
        
        // Update enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(deltaTime, this);
            
            // 添加更详细的调试信息
            if (enemy.health <= 0 || enemy.markedForDeath) {
                console.log(`=== REMOVING ENEMY ===`);
                console.log(`Enemy type: ${enemy.constructor.name}`);
                console.log(`Enemy health: ${enemy.health}`);
                console.log(`Enemy markedForDeath: ${enemy.markedForDeath}`);
                console.log(`Enemy index: ${i}`);
                console.log(`Total enemies before removal: ${this.enemies.length}`);
                
                this.addExperience(enemy.expValue || 10);
                this.addScore(enemy.scoreValue || 100);
                this.enemies.splice(i, 1);
                
                console.log(`Total enemies after removal: ${this.enemies.length}`);
                console.log(`=== ENEMY REMOVED ===`);
            }
        }
        
        // Update projectiles
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i];
            projectile.update(deltaTime, this);
            
            if (projectile.shouldRemove) {
                this.projectiles.splice(i, 1);
            }
        }
        
        // Update spawners
        for (const spawner of this.spawners) {
            spawner.update(deltaTime, this);
        }
        
        // Update skill system
        if (this.skillSystem) {
            this.skillSystem.update(deltaTime);
        }
        
        // Update screen shake
        if (this.screenShake.duration > 0) {
            this.screenShake.duration -= deltaTime;
            this.screenShake.x = (Math.random() - 0.5) * this.screenShake.intensity;
            this.screenShake.y = (Math.random() - 0.5) * this.screenShake.intensity;
        } else {
            this.screenShake.x = 0;
            this.screenShake.y = 0;
        }
        
        // Check game over
        if (this.player && this.player.health <= 0) {
            this.gameOver = true;
            this.showGameOverScreen();
        }
        
        this.updateUI();
    }
    
    render() {
        // Clear canvas with grass background
        this.ctx.fillStyle = '#2d5016'; // 深绿色草地背景
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw grass pattern
        this.drawGrassPattern();
        
        // Render obstacles
        this.obstacles.forEach(obstacle => {
            if (obstacle.type === 'tree') {
                // Draw tree
                this.ctx.fillStyle = '#8B4513'; // Brown trunk
                this.ctx.fillRect(obstacle.x - 5, obstacle.y - 10, 10, 20);
                
                this.ctx.fillStyle = '#228B22'; // Green leaves
                this.ctx.beginPath();
                this.ctx.arc(obstacle.x, obstacle.y - 15, obstacle.width / 2, 0, Math.PI * 2);
                this.ctx.fill();
            } else {
                // Draw rock
                this.ctx.fillStyle = '#696969'; // Gray rock
                this.ctx.fillRect(obstacle.x - obstacle.width / 2, obstacle.y - obstacle.height / 2, 
                           obstacle.width, obstacle.height);
                
                // Add rock texture
                this.ctx.fillStyle = '#808080';
                this.ctx.fillRect(obstacle.x - obstacle.width / 4, obstacle.y - obstacle.height / 4, 
                           obstacle.width / 2, obstacle.height / 2);
            }
        });
        
        // Apply screen shake
        this.ctx.save();
        this.ctx.translate(this.screenShake.x, this.screenShake.y);
        
        // Render game objects
        if (this.player) {
            this.player.render(this.ctx);
        }
        
        for (const enemy of this.enemies) {
            enemy.render(this.ctx);
        }
        
        for (const projectile of this.projectiles) {
            projectile.render(this.ctx);
        }
        
        // Render spawners
        for (const spawner of this.spawners) {
            spawner.render(this.ctx);
        }
        
        // Render skill system effects
        if (this.skillSystem) {
            this.skillSystem.render(this.ctx);
        }
        
        this.ctx.restore();
    }
    
    drawGrassPattern() {
        // 绘制草坪纹理
        this.ctx.fillStyle = '#3a6b1f';
        for (let x = 0; x < this.canvas.width; x += 20) {
            for (let y = 0; y < this.canvas.height; y += 20) {
                if ((x + y) % 40 === 0) {
                    this.ctx.fillRect(x, y, 10, 10);
                }
            }
        }
    }
    
    addExperience(amount) {
        this.experience += amount;
        
        // 显示经验获得通知在右下角
        this.showExperienceNotification(amount);
        
        if (this.experience >= this.experienceToNext) {
            this.levelUp();
        }
    }
    
    showExperienceNotification(amount) {
        // 创建经验通知元素
        const expNotification = document.createElement('div');
        expNotification.textContent = `+${amount} EXP`;
        expNotification.style.position = 'fixed';
        expNotification.style.bottom = '100px';
        expNotification.style.right = '30px';
        expNotification.style.background = 'linear-gradient(135deg, #f1c40f, #f39c12)';
        expNotification.style.color = 'white';
        expNotification.style.padding = '8px 15px';
        expNotification.style.borderRadius = '20px';
        expNotification.style.fontSize = '16px';
        expNotification.style.fontWeight = 'bold';
        expNotification.style.zIndex = '1000';
        expNotification.style.pointerEvents = 'none';
        expNotification.style.boxShadow = '0 4px 15px rgba(241, 196, 15, 0.4)';
        expNotification.style.animation = 'expNotificationSlide 2s ease-out forwards';
        
        document.body.appendChild(expNotification);
        
        // 2秒后移除通知
        setTimeout(() => {
            if (document.body.contains(expNotification)) {
                document.body.removeChild(expNotification);
            }
        }, 2000);
    }
    
    addScore(amount) {
        this.score += amount;
    }
    
    levelUp() {
        this.level++;
        this.experience -= this.experienceToNext;
        this.experienceToNext = Math.floor(this.experienceToNext * 1.2);
        
        if (this.player) {
            this.player.health = Math.min(this.player.maxHealth, this.player.health + 20);
        }
        
        this.showLevelUpScreen();
        this.isPaused = true;
    }
    
    addScreenShake(intensity, duration) {
        this.screenShake.intensity = Math.max(this.screenShake.intensity, intensity);
        this.screenShake.duration = Math.max(this.screenShake.duration, duration);
    }
    
    updateUI() {
        if (this.ui.healthBar && this.player) {
            this.ui.healthBar.style.width = `${(this.player.health / this.player.maxHealth) * 100}%`;
        }
        
        // Update health text
        const healthText = document.getElementById('healthText');
        if (healthText && this.player) {
            healthText.textContent = `${Math.ceil(this.player.health)} / ${this.player.maxHealth}`;
        }
        
        if (this.ui.levelDisplay) {
            this.ui.levelDisplay.textContent = `等级 ${this.level}`;
        }
        
        if (this.ui.scoreDisplay) {
            this.ui.scoreDisplay.textContent = `Score: ${this.score}`;
        }
        
        if (this.ui.expBar) {
            this.ui.expBar.style.width = `${(this.experience / this.experienceToNext) * 100}%`;
        }
        
        // Update experience text
        const expText = document.getElementById('expText');
        if (expText) {
            expText.textContent = `${this.experience} / ${this.experienceToNext}`;
        }
        
        // Update skill UI
        this.updateSkillUI();
        this.updateActiveSkillsPanel();
    }
    
    updateSkillUI() {
        if (!this.player) return;
        
        const skills = [
            { name: 'chainLightning', id: 'chain-lightning' },
            { name: 'flameRing', id: 'flame-ring' },
            { name: 'timeSlow', id: 'time-slow' },
            { name: 'shadowClone', id: 'shadow-clone' },
            { name: 'energyPulse', id: 'energy-pulse' },
            { name: 'iceShard', id: 'ice-shard' },
            { name: 'rageBurst', id: 'rage-burst' }
        ];
        
        skills.forEach(skill => {
            const skillData = this.player.skills[skill.name];
            const skillIcon = document.getElementById(`skill-${skill.id}`);
            const cooldownOverlay = document.getElementById(`cooldown-${skill.id}`);
            
            if (skillIcon && skillData) {
                // Update skill availability
                if (skillData.level === 0) {
                    skillIcon.style.opacity = '0.3';
                    skillIcon.style.cursor = 'not-allowed';
                } else {
                    skillIcon.style.opacity = '1';
                    skillIcon.style.cursor = 'pointer';
                }
                
                // Update cooldown state
                if (skillData.cooldown > 0) {
                    skillIcon.classList.add('cooldown');
                } else {
                    skillIcon.classList.remove('cooldown');
                }
                
                // Update active state
                if (skillData.active) {
                    skillIcon.classList.add('active');
                } else {
                    skillIcon.classList.remove('active');
                }
                
                // Update cooldown overlay
                if (cooldownOverlay && skillData.cooldown > 0) {
                    const cooldownPercent = (skillData.cooldown / skillData.maxCooldown) * 360;
                    cooldownOverlay.style.background = `conic-gradient(from 0deg, transparent ${360 - cooldownPercent}deg, rgba(0,0,0,0.7) ${360 - cooldownPercent}deg)`;
                } else if (cooldownOverlay) {
                    cooldownOverlay.style.background = 'transparent';
                }
                
                // Add or update skill level indicator
                let levelIndicator = skillIcon.querySelector('.skill-level');
                if (skillData.level > 0) {
                    if (!levelIndicator) {
                        levelIndicator = document.createElement('div');
                        levelIndicator.className = 'skill-level';
                        skillIcon.appendChild(levelIndicator);
                    }
                    levelIndicator.textContent = skillData.level;
                } else if (levelIndicator) {
                    levelIndicator.remove();
                }
            }
        });
    }
    
    updateActiveSkillsPanel() {
        if (!this.player) return;
        
        const activeSkillsList = document.getElementById('activeSkillsList');
        if (!activeSkillsList) return;
        
        // Clear existing active skills
        activeSkillsList.innerHTML = '';
        
        const skills = [
            { name: 'flameRing', displayName: '火焰之环', icon: '🔥' },
            { name: 'timeSlow', displayName: '时间延缓', icon: '⏰' },
            { name: 'shadowClone', displayName: '影分身', icon: '👤' },
            { name: 'rageBurst', displayName: '怒气狂暴', icon: '😡' }
        ];
        
        skills.forEach(skill => {
            const skillData = this.player.skills[skill.name];
            if (skillData && skillData.active && skillData.duration > 0) {
                const activeSkillDiv = document.createElement('div');
                activeSkillDiv.className = 'active-skill';
                
                const remainingTime = Math.ceil(skillData.duration / 1000);
                
                activeSkillDiv.innerHTML = `
                    <div class="active-skill-icon">${skill.icon}</div>
                    <div class="active-skill-info">
                        <div class="active-skill-name">${skill.displayName}</div>
                        <div class="active-skill-timer">${remainingTime}秒</div>
                    </div>
                `;
                
                activeSkillsList.appendChild(activeSkillDiv);
            }
        });
    }
    
    showGameOverScreen() {
        if (this.ui.gameOverScreen) {
            this.ui.gameOverScreen.style.display = 'flex';
            const finalScoreElement = this.ui.gameOverScreen.querySelector('.final-score');
            if (finalScoreElement) {
                finalScoreElement.textContent = this.score;
            }
        }
    }
    
    hideGameOverScreen() {
        if (this.ui.gameOverScreen) {
            this.ui.gameOverScreen.style.display = 'none';
        }
    }
    
    showLevelUpScreen() {
        if (this.ui.levelUpScreen && this.skillSystem) {
            this.ui.levelUpScreen.style.display = 'block';
            this.skillSystem.generateSkillOptions();
        }
    }
    
    hideLevelUpScreen() {
        if (this.ui.levelUpScreen) {
            this.ui.levelUpScreen.style.display = 'none';
        }
    }
}

// Player class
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

// Enemy classes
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

// Projectile classes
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

// Spawner class
class Spawner {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.spawnTimer = 0;
        this.spawnInterval = 2.0;
        this.maxEnemies = 20;
    }
    
    update(deltaTime, game) {
        if (game.enemies.length >= this.maxEnemies) return;
        
        this.spawnTimer += deltaTime;
        if (this.spawnTimer >= this.spawnInterval) {
            this.spawnEnemy(game);
            this.spawnTimer = 0;
            
            // Gradually increase spawn rate
            this.spawnInterval = Math.max(0.5, this.spawnInterval - 0.01);
        }
    }
    
    spawnEnemy(game) {
        // Spawn enemy within the spawner cage area
        const spawnX = this.x + Math.random() * this.width;
        const spawnY = this.y + Math.random() * this.height;
        
        // 70% chance for melee, 30% chance for archer
        const enemy = Math.random() < 0.7 ? 
            new MeleeEnemy(spawnX, spawnY) : 
            new ArcherEnemy(spawnX, spawnY);
        
        game.enemies.push(enemy);
    }
    
    render(ctx) {
        // Draw spawner cage with black border and hollow center
        const cageSize = 40;
        const cageX = this.width / 2 - cageSize / 2;
        const cageY = this.height / 2 - cageSize / 2;
        
        // Draw black border
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.strokeRect(cageX, cageY, cageSize, cageSize);
        
        // Draw inner cage bars
        ctx.strokeStyle = '#333333';
        ctx.lineWidth = 2;
        
        // Vertical bars
        for (let i = 1; i < 4; i++) {
            const x = cageX + (cageSize / 4) * i;
            ctx.beginPath();
            ctx.moveTo(x, cageY);
            ctx.lineTo(x, cageY + cageSize);
            ctx.stroke();
        }
        
        // Horizontal bars
        for (let i = 1; i < 4; i++) {
            const y = cageY + (cageSize / 4) * i;
            ctx.beginPath();
            ctx.moveTo(cageX, y);
            ctx.lineTo(cageX + cageSize, y);
            ctx.stroke();
        }
        
        // Add a subtle glow effect
        ctx.shadowColor = '#ff0000';
        ctx.shadowBlur = 5;
        ctx.strokeStyle = '#660000';
        ctx.lineWidth = 1;
        ctx.strokeRect(cageX - 2, cageY - 2, cageSize + 4, cageSize + 4);
        ctx.shadowBlur = 0;
    }
}

// Skill System
class SkillSystem {
    constructor(player) {
        this.player = player;
        this.availableSkills = [
            {
                name: '雷霆连锁',
                nameEn: 'chainLightning',
                description: '普通攻击命中敌人后，电流跳跃至附近敌人',
                icon: '⚡',
                type: 'active',
                maxLevel: 10,
                effect: (level) => {
                    if (this.player.skills.chainLightning.level === 0) {
                        this.player.skills.chainLightning.level = 1;
                    } else {
                        this.player.skills.chainLightning.level = Math.min(10, this.player.skills.chainLightning.level + 1);
                    }
                }
            },
            {
                name: '火焰之环',
                nameEn: 'flameRing',
                description: '玩家周身环绕火焰圈，持续灼烧接近的敌人',
                icon: '🔥',
                type: 'active',
                maxLevel: 10,
                effect: (level) => {
                    if (this.player.skills.flameRing.level === 0) {
                        this.player.skills.flameRing.level = 1;
                    } else {
                        this.player.skills.flameRing.level = Math.min(10, this.player.skills.flameRing.level + 1);
                    }
                }
            },
            {
                name: '时间延缓',
                nameEn: 'timeSlow',
                description: '使用后所有敌人减速50%，持续3秒',
                icon: '🌀',
                type: 'active',
                maxLevel: 10,
                effect: (level) => {
                    if (this.player.skills.timeSlow.level === 0) {
                        this.player.skills.timeSlow.level = 1;
                    } else {
                        this.player.skills.timeSlow.level = Math.min(10, this.player.skills.timeSlow.level + 1);
                    }
                }
            },
            {
                name: '影分身',
                nameEn: 'shadowClone',
                description: '召唤一个分身，模仿玩家攻击，持续10秒',
                icon: '👥',
                type: 'active',
                maxLevel: 10,
                effect: (level) => {
                    if (this.player.skills.shadowClone.level === 0) {
                        this.player.skills.shadowClone.level = 1;
                    } else {
                        this.player.skills.shadowClone.level = Math.min(10, this.player.skills.shadowClone.level + 1);
                    }
                }
            },
            {
                name: '吸血打击',
                nameEn: 'vampireStrike',
                description: '每次攻击命中敌人可恢复少量生命值',
                icon: '🩸',
                type: 'passive',
                maxLevel: 10,
                effect: (level) => {
                    if (this.player.skills.vampireStrike.level === 0) {
                        this.player.skills.vampireStrike.level = 1;
                    } else {
                        this.player.skills.vampireStrike.level = Math.min(10, this.player.skills.vampireStrike.level + 1);
                    }
                }
            },
            {
                name: '能量脉冲',
                nameEn: 'energyPulse',
                description: '释放时产生全方位能量波，击退并伤害周围敌人',
                icon: '💥',
                type: 'active',
                maxLevel: 10,
                effect: (level) => {
                    if (this.player.skills.energyPulse.level === 0) {
                        this.player.skills.energyPulse.level = 1;
                    } else {
                        this.player.skills.energyPulse.level = Math.min(10, this.player.skills.energyPulse.level + 1);
                    }
                }
            },
            {
                name: '寒冰碎片',
                nameEn: 'iceShard',
                description: '向前发射数枚冰锥，命中敌人造成伤害并减速',
                icon: '❄️',
                type: 'active',
                maxLevel: 10,
                effect: (level) => {
                    if (this.player.skills.iceShard.level === 0) {
                        this.player.skills.iceShard.level = 1;
                    } else {
                        this.player.skills.iceShard.level = Math.min(10, this.player.skills.iceShard.level + 1);
                    }
                }
            },
            {
                name: '怒气狂暴',
                nameEn: 'rageBurst',
                description: '激活后攻击力+50%，移动速度+30%，持续5秒',
                icon: '🔥',
                type: 'active',
                maxLevel: 10,
                effect: (level) => {
                    if (this.player.skills.rageBurst.level === 0) {
                        this.player.skills.rageBurst.level = 1;
                    } else {
                        this.player.skills.rageBurst.level = Math.min(10, this.player.skills.rageBurst.level + 1);
                    }
                }
            }
        ];
        
        this.currentSkillOptions = [];
    }
    
    generateSkillOptions() {
        this.currentSkillOptions = [];
        
        // Get currently owned skills (level > 0)
        const ownedSkills = this.availableSkills.filter(skill => {
            const playerSkill = this.player.skills[skill.nameEn];
            return playerSkill && playerSkill.level > 0;
        });
        
        // Get upgradeable owned skills (not at max level)
        const upgradeableOwnedSkills = ownedSkills.filter(skill => {
            const playerSkill = this.player.skills[skill.nameEn];
            return playerSkill.level < skill.maxLevel;
        });
        
        // Get new skills that can be learned (level = 0)
        const newSkills = this.availableSkills.filter(skill => {
            const playerSkill = this.player.skills[skill.nameEn];
            return !playerSkill || playerSkill.level === 0;
        });
        
        let skillPool = [];
        
        // If player has 5 or more skills, only show upgradeable owned skills
        if (ownedSkills.length >= 5) {
            skillPool = upgradeableOwnedSkills;
        } else {
            // If player has less than 5 skills, prioritize owned skills but also include new ones
            skillPool = [...upgradeableOwnedSkills];
            
            // Add new skills if we need more options or if there are no upgradeable owned skills
            if (skillPool.length < 3) {
                const availableNewSkills = newSkills.slice(0, Math.max(0, 5 - ownedSkills.length));
                skillPool = [...skillPool, ...availableNewSkills];
            }
        }
        
        // If no skills available (all maxed out), show a message or handle gracefully
        if (skillPool.length === 0) {
            // All skills are maxed out - this shouldn't happen often but handle it
            skillPool = this.availableSkills.filter(skill => {
                const playerSkill = this.player.skills[skill.nameEn];
                return playerSkill && playerSkill.level < skill.maxLevel;
            });
        }
        
        // Shuffle and select up to 3 skills
        const shuffled = [...skillPool].sort(() => Math.random() - 0.5);
        this.currentSkillOptions = shuffled.slice(0, Math.min(3, skillPool.length));
        
        // Update UI buttons
        const skillButtons = document.querySelectorAll('.skill-button');
        skillButtons.forEach((button, index) => {
            if (index < this.currentSkillOptions.length) {
                const skill = this.currentSkillOptions[index];
                const currentLevel = this.player.skills[skill.nameEn]?.level || 0;
                const isNewSkill = currentLevel === 0;
                
                button.innerHTML = `
                    <div class="skill-icon">${skill.icon}</div>
                    <div class="skill-name">${skill.name}</div>
                    <div class="skill-level">${isNewSkill ? '学习新技能' : `等级 ${currentLevel} → ${currentLevel + 1}`}</div>
                    <div class="skill-description">${skill.description}</div>
                `;
                button.style.display = 'block';
            } else {
                button.style.display = 'none';
            }
        });
    }
    
    selectSkill(index) {
        if (index < this.currentSkillOptions.length) {
            const skill = this.currentSkillOptions[index];
            skill.effect();
            
            // Show skill upgrade effect
            this.showSkillUpgradeEffect(skill.name);
        }
    }
    
    showSkillUpgradeEffect(skillName) {
        // Create screen flash effect
        const flash = document.createElement('div');
        flash.style.position = 'fixed';
        flash.style.top = '0';
        flash.style.left = '0';
        flash.style.width = '100%';
        flash.style.height = '100%';
        flash.style.backgroundColor = 'rgba(255, 255, 255, 0.8)';
        flash.style.zIndex = '9999';
        flash.style.pointerEvents = 'none';
        flash.style.transition = 'opacity 0.3s ease-out';
        document.body.appendChild(flash);
        
        // Show skill name
        const skillText = document.createElement('div');
        skillText.textContent = `${skillName} 强化！`;
        skillText.style.position = 'fixed';
        skillText.style.top = '50%';
        skillText.style.left = '50%';
        skillText.style.transform = 'translate(-50%, -50%)';
        skillText.style.fontSize = '48px';
        skillText.style.fontWeight = 'bold';
        skillText.style.color = '#FFD700';
        skillText.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
        skillText.style.zIndex = '10000';
        skillText.style.pointerEvents = 'none';
        document.body.appendChild(skillText);
        
        // Fade out effect
        setTimeout(() => {
            flash.style.opacity = '0';
            skillText.style.opacity = '0';
            setTimeout(() => {
                document.body.removeChild(flash);
                document.body.removeChild(skillText);
            }, 300);
        }, 500);
    }
    
    update(deltaTime) {
        // Skill system updates are handled in player update
    }
    
    render(ctx) {
        // Render skill effects
        if (this.player.skills.timeSlow.active) {
            ctx.save();
            ctx.fillStyle = 'rgba(0, 100, 255, 0.1)';
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            
            // Time ripple effect
            const time = Date.now() * 0.005;
            ctx.strokeStyle = 'rgba(0, 150, 255, 0.3)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                const radius = (time + i * 100) % 300;
                ctx.beginPath();
                ctx.arc(ctx.canvas.width / 2, ctx.canvas.height / 2, radius, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }
        
        // Render flame ring effect
        if (this.player.skills.flameRing.active) {
            const radius = 60 + this.player.skills.flameRing.level * 5;
            const time = Date.now() * 0.01;
            
            ctx.save();
            ctx.translate(this.player.x, this.player.y);
            
            // Draw flame particles
            for (let i = 0; i < 16; i++) {
                const angle = (i / 16) * Math.PI * 2 + time;
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;
                
                ctx.fillStyle = `hsl(${20 + Math.sin(time + i) * 20}, 100%, ${50 + Math.sin(time * 2 + i) * 20}%)`;
                ctx.beginPath();
                ctx.arc(x, y, 4 + Math.sin(time * 3 + i) * 2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
        
        // Render rage burst effect
        if (this.player.skills.rageBurst.active) {
            ctx.save();
            ctx.translate(this.player.x, this.player.y);
            
            // Red energy aura
            const time = Date.now() * 0.01;
            ctx.fillStyle = `rgba(255, 0, 0, ${0.3 + Math.sin(time * 2) * 0.1})`;
            ctx.beginPath();
            ctx.arc(0, 0, 40 + Math.sin(time) * 5, 0, Math.PI * 2);
            ctx.fill();
            
            // Glowing eyes effect (simplified)
            ctx.fillStyle = '#FF0000';
            ctx.beginPath();
            ctx.arc(-8, -10, 3, 0, Math.PI * 2);
            ctx.arc(8, -10, 3, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.restore();
        }
        
        // Render shadow clone effect
        if (this.player.skills.shadowClone.active && this.player.skills.shadowClone.clones.length > 0) {
            ctx.save();
            for (const clone of this.player.skills.shadowClone.clones) {
                ctx.globalAlpha = 0.5;
                ctx.fillStyle = '#2c3e50';
                ctx.strokeStyle = '#34495e';
                ctx.lineWidth = 2;
                
                // Draw shadow clone
                ctx.beginPath();
                ctx.arc(clone.x, clone.y, this.player.width / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                
                // Add shadow trail effect
                const time = Date.now() * 0.01;
                for (let i = 0; i < 3; i++) {
                    ctx.globalAlpha = 0.2 - i * 0.05;
                    const trailX = clone.x - Math.cos(time + i) * (i + 1) * 5;
                    const trailY = clone.y - Math.sin(time + i) * (i + 1) * 5;
                    ctx.beginPath();
                    ctx.arc(trailX, trailY, (this.player.width / 2) - i * 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.restore();
        }
        
        // Render chain lightning effects
        this.renderChainLightningEffects(ctx);
        
        // Render energy pulse effects
        this.renderEnergyPulseEffects(ctx);
    }
    
    renderChainLightningEffects(ctx) {
        // Render any active chain lightning effects
        const time = Date.now();
        for (let i = this.player.skillEffects.length - 1; i >= 0; i--) {
            const effect = this.player.skillEffects[i];
            if (effect.type === 'chainLightning') {
                ctx.save();
                ctx.strokeStyle = `rgba(255, 255, 0, ${effect.duration / effect.maxDuration})`;
                ctx.lineWidth = 3;
                ctx.shadowColor = '#ffff00';
                ctx.shadowBlur = 10;
                
                // Draw lightning bolt
                ctx.beginPath();
                ctx.moveTo(effect.startX, effect.startY);
                
                // Create jagged lightning path
                const segments = 8;
                for (let j = 1; j <= segments; j++) {
                    const progress = j / segments;
                    const x = effect.startX + (effect.endX - effect.startX) * progress;
                    const y = effect.startY + (effect.endY - effect.startY) * progress;
                    
                    // Add random offset for jagged effect
                    const offsetX = (Math.random() - 0.5) * 20;
                    const offsetY = (Math.random() - 0.5) * 20;
                    
                    ctx.lineTo(x + offsetX, y + offsetY);
                }
                
                ctx.stroke();
                ctx.restore();
            }
        }
    }
    
    renderEnergyPulseEffects(ctx) {
        // Render energy pulse wave effects
        for (let i = this.player.skillEffects.length - 1; i >= 0; i--) {
            const effect = this.player.skillEffects[i];
            if (effect.type === 'energyPulse') {
                ctx.save();
                
                const progress = 1 - (effect.duration / effect.maxDuration);
                const radius = progress * effect.maxRadius;
                const alpha = 1 - progress;
                
                ctx.translate(effect.x, effect.y);
                ctx.strokeStyle = `rgba(0, 255, 255, ${alpha * 0.8})`;
                ctx.lineWidth = 4;
                ctx.shadowColor = '#00ffff';
                ctx.shadowBlur = 15;
                
                // Draw expanding energy ring
                ctx.beginPath();
                ctx.arc(0, 0, radius, 0, Math.PI * 2);
                ctx.stroke();
                
                // Draw inner energy particles
                for (let j = 0; j < 12; j++) {
                    const angle = (j / 12) * Math.PI * 2;
                    const particleRadius = radius * 0.8;
                    const x = Math.cos(angle) * particleRadius;
                    const y = Math.sin(angle) * particleRadius;
                    
                    ctx.fillStyle = `rgba(0, 255, 255, ${alpha * 0.6})`;
                    ctx.beginPath();
                    ctx.arc(x, y, 3, 0, Math.PI * 2);
                    ctx.fill();
                }
                
                ctx.restore();
            }
        }
    }
    
    reset() {
        // Reset all skills to level 0
        for (const skill of this.availableSkills) {
            if (this.player.skills[skill.nameEn]) {
                this.player.skills[skill.nameEn].level = 0;
                this.player.skills[skill.nameEn].cooldown = 0;
                if (this.player.skills[skill.nameEn].duration !== undefined) {
                    this.player.skills[skill.nameEn].duration = 0;
                }
                if (this.player.skills[skill.nameEn].active !== undefined) {
                    this.player.skills[skill.nameEn].active = false;
                }
            }
        }
    }
}

// Initialize game when page loads
const game = new Game();
game.start();