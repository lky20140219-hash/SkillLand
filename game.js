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

// Initialize and start the game
const game = new Game();
game.start();