// Movement System
// Handles player movement validation and distance calculations

class MovementSystem {
  constructor() {
    this.maxSpeed = 0.3; // Maximum units per tick
    this.positionHistory = new Map(); // For anti-cheat validation
  }

  validateMove(player, newPosition, timestamp) {
    // Basic validation: check if position is within reasonable bounds
    if (!newPosition || typeof newPosition.x !== 'number' || typeof newPosition.z !== 'number') {
      return false;
    }
    
    // Check if position is within map bounds (assuming 50x50 map)
    if (Math.abs(newPosition.x) > 25 || Math.abs(newPosition.z) > 25) {
      return false;
    }
    
    // Speed validation (anti-cheat)
    if (player.lastMoveTime) {
      const timeDelta = timestamp - player.lastMoveTime;
      if (timeDelta > 0 && timeDelta < 1000) { // Only validate if within 1 second
        const distance = this.getDistance(player.position, newPosition);
        const maxDistance = this.maxSpeed * (timeDelta / 33); // Assuming ~30 ticks/sec
        
        if (distance > maxDistance * 1.5) { // Allow some tolerance
          console.warn(`Player ${player.id} moving too fast: ${distance} units in ${timeDelta}ms`);
          return false;
        }
      }
    }
    
    return true;
  }

  getDistance(pos1, pos2) {
    const dx = pos2.x - pos1.x;
    const dz = pos2.z - pos1.z;
    return Math.sqrt(dx * dx + dz * dz);
  }

  getDistance3D(pos1, pos2) {
    const dx = pos2.x - pos1.x;
    const dy = pos2.y - pos1.y;
    const dz = pos2.z - pos1.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  // Get direction vector from pos1 to pos2
  getDirection(pos1, pos2) {
    const dx = pos2.x - pos1.x;
    const dz = pos2.z - pos1.z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    
    if (distance === 0) {
      return { x: 0, z: 0 };
    }
    
    return {
      x: dx / distance,
      z: dz / distance
    };
  }

  // Check if position is within capture range
  isInCaptureRange(playerPos, catPos, range = 3) {
    return this.getDistance(playerPos, catPos) <= range;
  }

  // Check if position is within raid range
  isInRaidRange(playerPos, basePos, range = 5) {
    return this.getDistance(playerPos, basePos) <= range;
  }

  // Predict position after time (for client-side prediction)
  predictPosition(position, velocity, timeMs) {
    return {
      x: position.x + velocity.x * timeMs,
      y: position.y + velocity.y * timeMs,
      z: position.z + velocity.z * timeMs
    };
  }

  // Store position history for anti-cheat
  recordPosition(playerId, position, timestamp) {
    if (!this.positionHistory.has(playerId)) {
      this.positionHistory.set(playerId, []);
    }
    
    const history = this.positionHistory.get(playerId);
    history.push({
      position: { ...position },
      timestamp: timestamp
    });
    
    // Keep only last 100 positions
    if (history.length > 100) {
      history.shift();
    }
  }

  // Get position history for a player
  getPositionHistory(playerId) {
    return this.positionHistory.get(playerId) || [];
  }

  // Clear position history for a player
  clearPositionHistory(playerId) {
    this.positionHistory.delete(playerId);
  }
}

module.exports = MovementSystem;
