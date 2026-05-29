// Economy System
// Handles coin generation, transactions, and rewards

class EconomySystem {
  constructor() {
    this.coinGenerationInterval = 1000; // Generate coins every second
    this.baseCoinRates = {
      common: 1,
      rare: 2,
      legendary: 5,
      divine: 10,
      ethereal: 25
    };
  }

  generateCoins(room) {
    const now = Date.now();
    
    for (const [baseId, base] of room.bases) {
      if (base.cats.size === 0) continue;
      
      let totalCoins = 0;
      
      for (const [catId, cat] of base.cats) {
        // Check if enough time has passed since last coin generation
        if (now - cat.lastCoinTime >= this.coinGenerationInterval) {
          const rarity = cat.rarity || 'common';
          const coinRate = this.baseCoinRates[rarity] || 1;
          
          // Add coins to player
          const player = room.players.get(base.ownerId);
          if (player) {
            // Apply player's coin multiplier upgrade
            const multiplier = 1 + (player.upgrades.coinMultiplier * 0.1);
            const coins = Math.floor(coinRate * multiplier);
            
            player.coins += coins;
            totalCoins += coins;
          }
          
          cat.lastCoinTime = now;
        }
      }
      
      // Notify player of coin generation (every 5 seconds to avoid spam)
      if (totalCoins > 0 && now % 5000 < 100) {
        const player = room.players.get(base.ownerId);
        if (player) {
          // In a real implementation, you'd send this to the client
          // For now, we just track it
        }
      }
    }
  }

  // Calculate coin reward for capturing a cat
  getCaptureReward(rarity) {
    const rewards = {
      common: 10,
      rare: 25,
      legendary: 100,
      divine: 250,
      ethereal: 1000
    };
    
    return rewards[rarity] || rewards.common;
  }

  // Calculate steal penalty/reward
  getStealReward(rarity) {
    const rewards = {
      common: 5,
      rare: 15,
      legendary: 50,
      divine: 125,
      ethereal: 500
    };
    
    return rewards[rarity] || rewards.common;
  }

  // Calculate rebirth cost
  getRebirthCost(currentLevel) {
    // Exponential cost scaling
    return Math.floor(1000 * Math.pow(1.5, currentLevel));
  }

  // Calculate upgrade cost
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

  // Check if player can afford something
  canAfford(player, cost) {
    return player.coins >= cost;
  }

  // Deduct coins from player
  deductCoins(player, amount) {
    if (player.coins >= amount) {
      player.coins -= amount;
      return true;
    }
    return false;
  }

  // Add coins to player
  addCoins(player, amount) {
    player.coins += amount;
    return player.coins;
  }

  // Get player's total coin generation rate
  getCoinGenerationRate(player, room) {
    if (!player.baseId) return 0;
    
    const base = room.bases.get(player.baseId);
    if (!base) return 0;
    
    let rate = 0;
    const multiplier = 1 + (player.upgrades.coinMultiplier * 0.1);
    
    for (const cat of base.cats.values()) {
      const rarity = cat.rarity || 'common';
      rate += (this.baseCoinRates[rarity] || 1) * multiplier;
    }
    
    return rate;
  }

  // Calculate total value of all cats in a base
  getBaseCatValue(base) {
    let totalValue = 0;
    
    for (const cat of base.cats.values()) {
      totalValue += this.getCaptureReward(cat.rarity);
    }
    
    return totalValue;
  }

  // Get economy statistics for a room
  getRoomEconomyStats(room) {
    const stats = {
      totalCoins: 0,
      totalCats: 0,
      averageCatsPerPlayer: 0,
      richestPlayer: null,
      richestPlayerCoins: 0
    };
    
    for (const [playerId, player] of room.players) {
      stats.totalCoins += player.coins;
      
      if (player.coins > stats.richestPlayerCoins) {
        stats.richestPlayer = playerId;
        stats.richestPlayerCoins = player.coins;
      }
    }
    
    for (const [baseId, base] of room.bases) {
      stats.totalCats += base.cats.size;
    }
    
    stats.averageCatsPerPlayer = room.players.size > 0 
      ? stats.totalCats / room.players.size 
      : 0;
    
    return stats;
  }
}

module.exports = EconomySystem;
