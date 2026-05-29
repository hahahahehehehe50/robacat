// Collision and Steal System
// Handles cat stealing, interception, and collision detection

class CollisionSystem {
  constructor() {
    this.stealCooldowns = new Map();
  }

  // Check if player can steal cat from conveyor
  canStealCat(player, cat, room) {
    // Cat must be on conveyor and not owned
    if (cat.state !== 'conveyor' || cat.ownerId) {
      return { canSteal: false, reason: 'Cat not available' };
    }
    
    // Cat must not be being captured by someone else
    if (cat.beingCapturedBy && cat.beingCapturedBy !== player.id) {
      return { canSteal: false, reason: 'Cat being captured by another player' };
    }
    
    // Check steal cooldown
    const cooldownKey = `${player.id}_${cat.id}`;
    const lastSteal = this.stealCooldowns.get(cooldownKey);
    if (lastSteal && Date.now() - lastSteal < 2000) {
      return { canSteal: false, reason: 'Steal cooldown active' };
    }
    
    // Check distance (should be validated by movement system, but double-check)
    const distance = Math.sqrt(
      Math.pow(player.position.x - cat.position.x, 2) +
      Math.pow(player.position.z - cat.position.z, 2)
    );
    
    if (distance > 3) {
      return { canSteal: false, reason: 'Too far from cat' };
    }
    
    return { canSteal: true };
  }

  // Intercept a cat walking to another player's base
  interceptCat(player, cat, room) {
    // Cat must be walking and owned by someone else
    if (cat.state !== 'walking' || !cat.ownerId || cat.ownerId === player.id) {
      return { success: false, reason: 'Cannot intercept this cat' };
    }
    
    // Check distance
    const distance = Math.sqrt(
      Math.pow(player.position.x - cat.position.x, 2) +
      Math.pow(player.position.z - cat.position.z, 2)
    );
    
    if (distance > 3) {
      return { success: false, reason: 'Too far from cat' };
    }
    
    // Steal the cat
    cat.ownerId = player.id;
    cat.targetBaseId = player.baseId;
    
    // Set cooldown
    const cooldownKey = `${player.id}_${cat.id}`;
    this.stealCooldowns.set(cooldownKey, Date.now());
    
    return { success: true, catId: cat.id };
  }

  // Check collision between two entities
  checkCollision(pos1, pos2, radius1 = 1, radius2 = 1) {
    const distance = Math.sqrt(
      Math.pow(pos1.x - pos2.x, 2) +
      Math.pow(pos1.z - pos2.z, 2)
    );
    
    return distance < (radius1 + radius2);
  }

  // Check if player is colliding with any cat
  checkCatCollisions(player, room) {
    const collisions = [];
    
    for (const [catId, cat] of room.cats) {
      if (this.checkCollision(player.position, cat.position, 1, 0.5)) {
        collisions.push({
          catId: catId,
          cat: cat
        });
      }
    }
    
    return collisions;
  }

  // Check if player is near a base
  checkBaseProximity(player, base, range = 5) {
    const distance = Math.sqrt(
      Math.pow(player.position.x - base.position.x, 2) +
      Math.pow(player.position.z - base.position.z, 2)
    );
    
    return distance <= range;
  }

  // Validate steal attempt (anti-cheat)
  validateSteal(player, cat, room) {
    // Verify cat exists in room
    if (!room.cats.has(cat.id)) {
      return { valid: false, reason: 'Cat not in room' };
    }
    
    // Verify player is in room
    if (!room.players.has(player.id)) {
      return { valid: false, reason: 'Player not in room' };
    }
    
    // Verify cat state
    if (cat.ownerId === player.id) {
      return { valid: false, reason: 'Already own this cat' };
    }
    
    // Check if player is trying to steal too quickly
    const recentSteals = this.getRecentSteals(player.id, 5); // Last 5 seconds
    if (recentSteals.length > 3) {
      return { valid: false, reason: 'Stealing too frequently' };
    }
    
    return { valid: true };
  }

  // Record a steal for anti-cheat tracking
  recordSteal(playerId, catId) {
    const key = `${playerId}_steals`;
    if (!this.stealCooldowns.has(key)) {
      this.stealCooldowns.set(key, []);
    }
    
    const steals = this.stealCooldowns.get(key);
    steals.push({
      catId: catId,
      timestamp: Date.now()
    });
    
    // Clean old steals (older than 10 seconds)
    const now = Date.now();
    this.stealCooldowns.set(key, steals.filter(s => now - s.timestamp < 10000));
  }

  // Get recent steals for a player
  getRecentSteals(playerId, timeWindowMs) {
    const key = `${playerId}_steals`;
    const steals = this.stealCooldowns.get(key) || [];
    const now = Date.now();
    
    return steals.filter(s => now - s.timestamp < timeWindowMs);
  }

  // Clear steal data for a player
  clearStealData(playerId) {
    const keysToDelete = [];
    
    for (const key of this.stealCooldowns.keys()) {
      if (key.startsWith(`${playerId}_`)) {
        keysToDelete.push(key);
      }
    }
    
    for (const key of keysToDelete) {
      this.stealCooldowns.delete(key);
    }
  }
}

module.exports = CollisionSystem;
