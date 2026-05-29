// Base System
// Handles player bases, locking, and raiding

class BaseSystem {
  constructor() {
    this.bases = new Map();
    this.nextBaseId = 1;
    this.lockDuration = 30000; // 30 seconds
  }

  createBase(playerId, roomId) {
    const baseId = `base_${this.nextBaseId++}`;
    
    // Position bases around the map
    const basePosition = this.getBasePosition(playerId, roomId);
    
    const base = {
      id: baseId,
      ownerId: playerId,
      roomId: roomId,
      position: basePosition,
      cats: new Map(),
      isLocked: false,
      lockEndTime: 0,
      lockCount: 0,
      createdAt: Date.now()
    };
    
    this.bases.set(baseId, base);
    return base;
  }

  getBasePosition(playerId, roomId) {
    // For simplicity, position bases in a circle around the center
    // In a real implementation, you'd have predefined spawn points
    const hash = this.hashCode(playerId);
    const angle = (hash % 360) * (Math.PI / 180);
    const radius = 15;
    
    return {
      x: Math.cos(angle) * radius,
      y: 0,
      z: Math.sin(angle) * radius
    };
  }

  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  getBase(baseId) {
    return this.bases.get(baseId);
  }

  getPlayerBase(playerId) {
    for (const [baseId, base] of this.bases) {
      if (base.ownerId === playerId) {
        return base;
      }
    }
    return null;
  }

  lockBase(baseId, duration = null) {
    const base = this.bases.get(baseId);
    if (!base) return false;
    
    base.isLocked = true;
    base.lockEndTime = Date.now() + (duration || this.lockDuration);
    base.lockCount++;
    
    return true;
  }

  unlockBase(baseId) {
    const base = this.bases.get(baseId);
    if (!base) return false;
    
    base.isLocked = false;
    base.lockEndTime = 0;
    
    return true;
  }

  updateBaseLocks(room) {
    const now = Date.now();
    
    for (const [baseId, base] of room.bases) {
      if (base.isLocked && now >= base.lockEndTime) {
        base.isLocked = false;
        base.lockEndTime = 0;
        
        // Notify players that base is unlocked
        // In a real implementation, you'd broadcast this
      }
    }
  }

  raidBase(base, raiderId) {
    if (base.isLocked) {
      return [];
    }
    
    if (base.ownerId === raiderId) {
      return []; // Can't raid your own base
    }
    
    // Steal all cats from the base
    const stolenCats = [];
    
    for (const [catId, cat] of base.cats) {
      cat.ownerId = raiderId;
      cat.baseId = null;
      cat.state = 'walking';
      cat.targetBaseId = this.getPlayerBase(raiderId)?.id;
      
      stolenCats.push({
        catId: catId,
        rarity: cat.rarity
      });
    }
    
    // Clear cats from base
    base.cats.clear();
    
    // Lock the base to prevent immediate re-raid
    this.lockBase(base.id);
    
    return stolenCats;
  }

  addCatToBase(baseId, cat) {
    const base = this.bases.get(baseId);
    if (!base) return false;
    
    cat.baseId = baseId;
    cat.state = 'inBase';
    cat.position = { ...base.position };
    base.cats.set(cat.id, cat);
    
    return true;
  }

  removeCatFromBase(baseId, catId) {
    const base = this.bases.get(baseId);
    if (!base) return false;
    
    const cat = base.cats.get(catId);
    if (cat) {
      cat.baseId = null;
      cat.state = 'walking';
      base.cats.delete(catId);
      return true;
    }
    
    return false;
  }

  getBaseCatCount(baseId) {
    const base = this.bases.get(baseId);
    return base ? base.cats.size : 0;
  }

  removeBase(baseId) {
    const base = this.bases.get(baseId);
    if (base) {
      // Release all cats back to conveyor
      for (const [catId, cat] of base.cats) {
        cat.baseId = null;
        cat.state = 'conveyor';
        cat.ownerId = null;
      }
      
      this.bases.delete(baseId);
      return true;
    }
    return false;
  }

  // Get all bases in a room
  getBasesInRoom(roomId) {
    const basesInRoom = [];
    for (const [baseId, base] of this.bases) {
      if (base.roomId === roomId) {
        basesInRoom.push(base);
      }
    }
    return basesInRoom;
  }

  // Check if base is locked
  isBaseLocked(baseId) {
    const base = this.bases.get(baseId);
    return base ? base.isLocked : false;
  }

  // Get remaining lock time in milliseconds
  getLockRemainingTime(baseId) {
    const base = this.bases.get(baseId);
    if (!base || !base.isLocked) return 0;
    
    const remaining = base.lockEndTime - Date.now();
    return Math.max(0, remaining);
  }
}

module.exports = BaseSystem;
