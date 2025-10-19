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
        for (let i = skillPool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [skillPool[i], skillPool[j]] = [skillPool[j], skillPool[i]];
        }
        
        this.currentSkillOptions = skillPool.slice(0, 3);
    }
    
    selectSkill(index) {
        if (index >= 0 && index < this.currentSkillOptions.length) {
            const selectedSkill = this.currentSkillOptions[index];
            selectedSkill.effect();
            this.showSkillUpgradeEffect(selectedSkill.name);
        }
    }
    
    showSkillUpgradeEffect(skillName) {
        // Create floating text effect
        const effectElement = document.createElement('div');
        effectElement.textContent = `${skillName} 升级!`;
        effectElement.style.position = 'fixed';
        effectElement.style.left = '50%';
        effectElement.style.top = '30%';
        effectElement.style.transform = 'translateX(-50%)';
        effectElement.style.color = '#FFD700';
        effectElement.style.fontSize = '24px';
        effectElement.style.fontWeight = 'bold';
        effectElement.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
        effectElement.style.zIndex = '10000';
        effectElement.style.pointerEvents = 'none';
        effectElement.style.animation = 'skillUpgrade 2s ease-out forwards';
        
        // Add CSS animation if not already added
        if (!document.querySelector('#skillUpgradeStyle')) {
            const style = document.createElement('style');
            style.id = 'skillUpgradeStyle';
            style.textContent = `
                @keyframes skillUpgrade {
                    0% { opacity: 1; transform: translateX(-50%) translateY(0px) scale(1); }
                    50% { opacity: 1; transform: translateX(-50%) translateY(-20px) scale(1.2); }
                    100% { opacity: 0; transform: translateX(-50%) translateY(-40px) scale(1); }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(effectElement);
        
        setTimeout(() => {
            if (effectElement.parentNode) {
                effectElement.parentNode.removeChild(effectElement);
            }
        }, 2000);
    }
    
    update(deltaTime) {
        // Update any skill system related timers or effects
    }
    
    render(ctx) {
        // Render skill effects
        this.renderChainLightningEffects(ctx);
        this.renderEnergyPulseEffects(ctx);
    }
    
    renderChainLightningEffects(ctx) {
        if (this.player.chainLightningEffects && this.player.chainLightningEffects.length > 0) {
            ctx.save();
            
            for (let i = this.player.chainLightningEffects.length - 1; i >= 0; i--) {
                const effect = this.player.chainLightningEffects[i];
                
                // Update effect
                effect.timer -= 16; // Assuming 60 FPS
                
                if (effect.timer <= 0) {
                    this.player.chainLightningEffects.splice(i, 1);
                    continue;
                }
                
                // Draw lightning bolt
                const alpha = effect.timer / effect.duration;
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = '#00FFFF';
                ctx.lineWidth = 3;
                ctx.shadowColor = '#00FFFF';
                ctx.shadowBlur = 10;
                
                ctx.beginPath();
                ctx.moveTo(effect.startX, effect.startY);
                
                // Create zigzag lightning effect
                const segments = 5;
                const dx = (effect.endX - effect.startX) / segments;
                const dy = (effect.endY - effect.startY) / segments;
                
                for (let j = 1; j <= segments; j++) {
                    const x = effect.startX + dx * j + (Math.random() - 0.5) * 20;
                    const y = effect.startY + dy * j + (Math.random() - 0.5) * 20;
                    ctx.lineTo(x, y);
                }
                
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
            
            ctx.restore();
        }
    }
    
    renderEnergyPulseEffects(ctx) {
        if (this.player.energyPulseEffects && this.player.energyPulseEffects.length > 0) {
            ctx.save();
            
            for (let i = this.player.energyPulseEffects.length - 1; i >= 0; i--) {
                const effect = this.player.energyPulseEffects[i];
                
                // Update effect
                effect.timer -= 16; // Assuming 60 FPS
                effect.radius += effect.expansionSpeed;
                
                if (effect.timer <= 0) {
                    this.player.energyPulseEffects.splice(i, 1);
                    continue;
                }
                
                // Draw energy pulse ring
                const alpha = effect.timer / effect.duration;
                ctx.globalAlpha = alpha * 0.7;
                ctx.strokeStyle = '#FF6B35';
                ctx.lineWidth = 4;
                ctx.shadowColor = '#FF6B35';
                ctx.shadowBlur = 15;
                
                ctx.beginPath();
                ctx.arc(effect.x, effect.y, effect.radius, 0, Math.PI * 2);
                ctx.stroke();
                
                // Inner glow
                ctx.globalAlpha = alpha * 0.3;
                ctx.strokeStyle = '#FFAA00';
                ctx.lineWidth = 2;
                ctx.stroke();
                
                ctx.shadowBlur = 0;
            }
            
            ctx.restore();
        }
    }
    
    reset() {
        this.currentSkillOptions = [];
        if (this.player.chainLightningEffects) {
            this.player.chainLightningEffects = [];
        }
        if (this.player.energyPulseEffects) {
            this.player.energyPulseEffects = [];
        }
    }
}