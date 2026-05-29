// Rebirth System
// Handles permanent upgrades and rebirth mechanics

class RebirthSystem {
  constructor() {
    this.upgradeConfig = {
      captureSpeed: {
        name: 'Capture Speed',
        description: 'Reduces capture time by 5% per level',
        maxLevel: 10,
        effect: (level) => 1 - (level * 0.05)
      },
      movementSpeed: {
        name: 'Movement Speed',
        description: 'Increases movement speed by 3% per level',
        maxLevel: 10,
        effect: (level) => 1 + (level * 0.03)
      },
      coinMultiplier: {
        name: 'Coin Multiplier',
        description: 'Increases coin generation by 10% per level',
        maxLevel: 10,
        effect: (level) => 1 + (level * 0.1)
      },
      luck: {
        name: 'Luck',
        description: 'Increases rare cat spawn chance by 5% per level',
        maxLevel: 10,
        effect: (level) => level * 0.05
      }
    };
  }

  performRebirth(player) {
    const rebirthCost = this.getRebirthCost(player.rebirthLevel);
    
    if (player.coins < rebirthCost) {
      return {
        success: false,
        reason: 'Not enough coins'
      };
    }
    
    // Deduct coins
    player.coins -= rebirthCost;
    
    // Increase rebirth level
    player.rebirthLevel++;
    
    // Reset temporary state (but keep upgrades)
    // In a full implementation, you might reset coins, cats, etc.
    // For now, we just increase the level and give a permanent bonus
    
    // Give permanent bonus based on rebirth level
    const permanentBonus = this.getRebirthBonus(player.rebirthLevel);
    
    return {
      success: true,
      newLevel: player.rebirthLevel,
      permanentBonus: permanentBonus,
      upgrades: player.upgrades
    };
  }

  getRebirthCost(level) {
    // Exponential cost scaling
    return Math.floor(1000 * Math.pow(1.5, level));
  }

  getRebirthBonus(level) {
    // Rebirth gives a small permanent bonus to all stats
    return {
      luckBonus: level * 0.02,
      coinBonus: level * 0.01
    };
  }

  purchaseUpgrade(player, upgradeType) {
    const config = this.upgradeConfig[upgradeType];
    if (!config) {
      return {
        success: false,
        reason: 'Unknown upgrade type'
      };
    }
    
    const currentLevel = player.upgrades[upgradeType] || 0;
    
    if (currentLevel >= config.maxLevel) {
      return {
        success: false,
        reason: 'Upgrade at max level'
      };
    }
    
    const cost = this.getUpgradeCost(upgradeType, currentLevel);
    
    if (player.coins < cost) {
      return {
        success: false,
        reason: 'Not enough coins'
      };
    }
    
    // Deduct coins
    player.coins -= cost;
    
    // Increase upgrade level
    player.upgrades[upgradeType] = currentLevel + 1;
    
    return {
      success: true,
      upgradeType: upgradeType,
      newLevel: player.upgrades[upgradeType],
      effect: config.effect(player.upgrades[upgradeType])
    };
  }

  getUpgradeCost(upgradeType, currentLevel) {
    const baseCosts = {
      captureSpeed: 500,
      movementSpeed: 500,
      coinMultiplier: 750,
      luck: 1000
    };
    
    const baseCost = baseCosts[upgradeType] || 500;
    return Math.floor(baseCost * Math.pow(1.3, currentLevel));
  }

  getUpgradeInfo(upgradeType) {
    return this.upgradeConfig[upgradeType] || null;
  }

  getAllUpgrades() {
    return this.upgradeConfig;
  }

  getPlayerUpgradeLevel(player, upgradeType) {
    return player.upgrades[upgradeType] || 0;
  }

  getPlayerUpgradeEffect(player, upgradeType) {
    const config = this.upgradeConfig[upgradeType];
    if (!config) return 1;
    
    const level = player.upgrades[upgradeType] || 0;
    return config.effect(level);
  }

  // Get total capture time reduction for a player
  getCaptureTimeReduction(player) {
    const upgradeLevel = player.upgrades.captureSpeed || 0;
    const rebirthBonus = player.rebirthLevel * 0.02;
    
    return (upgradeLevel * 0.05) + rebirthBonus;
  }

  // Get total movement speed bonus for a player
  getMovementSpeedBonus(player) {
    const upgradeLevel = player.upgrades.movementSpeed || 0;
    const rebirthBonus = player.rebirthLevel * 0.01;
    
    return (upgradeLevel * 0.03) + rebirthBonus;
  }

  // Get total coin multiplier for a player
  getTotalCoinMultiplier(player) {
    const upgradeLevel = player.upgrades.coinMultiplier || 0;
    const rebirthBonus = player.rebirthLevel * 0.01;
    
    return 1 + (upgradeLevel * 0.1) + rebirthBonus;
  }

  // Get total luck bonus for a player
  getTotalLuckBonus(player) {
    const upgradeLevel = player.upgrades.luck || 0;
    const rebirthBonus = player.rebirthLevel * 0.02;
    
    return (upgradeLevel * 0.05) + rebirthBonus;
  }

  // Reset all upgrades (for testing or special events)
  resetUpgrades(player) {
    player.upgrades = {
      captureSpeed: 0,
      movementSpeed: 0,
      coinMultiplier: 0,
      luck: 0
    };
    
    return true;
  }
}

module.exports = RebirthSystem;
