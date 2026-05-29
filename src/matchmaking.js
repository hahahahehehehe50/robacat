// Matchmaking System
// Handles player queuing and room creation

class Matchmaking {
  constructor(minPlayers = 3, maxPlayers = 8) {
    this.queue = new Map();
    this.minPlayers = minPlayers;
    this.maxPlayers = maxPlayers;
    this.matchmakingTimeout = 30000; // 30 seconds
    this.priorityQueue = []; // For prioritized players (optional)
  }

  addPlayer(playerId, playerData) {
    const queueEntry = {
      playerId: playerId,
      playerData: playerData,
      queuedAt: Date.now(),
      priority: 0
    };
    
    this.queue.set(playerId, queueEntry);
    console.log(`Player ${playerId} added to matchmaking queue. Queue size: ${this.queue.size}`);
    
    return true;
  }

  removePlayer(playerId) {
    const removed = this.queue.delete(playerId);
    if (removed) {
      console.log(`Player ${playerId} removed from matchmaking queue. Queue size: ${this.queue.size}`);
    }
    return removed;
  }

  tryCreateMatch() {
    const queueSize = this.queue.size;
    
    if (queueSize < this.minPlayers) {
      return null;
    }
    
    // Check for timeout (force match with available players)
    const now = Date.now();
    const oldestEntry = this.getOldestQueueEntry();
    
    if (oldestEntry && now - oldestEntry.queuedAt > this.matchmakingTimeout) {
      // Create match with available players
      return this.createMatchWithAvailable(queueSize);
    }
    
    // Try to create optimal match (max players)
    if (queueSize >= this.maxPlayers) {
      return this.createMatch(this.maxPlayers);
    }
    
    // Create match with available players if we have enough
    if (queueSize >= this.minPlayers) {
      return this.createMatch(queueSize);
    }
    
    return null;
  }

  createMatch(playerCount) {
    const players = [];
    
    // Get players from queue
    for (const [playerId, entry] of this.queue) {
      if (players.length < playerCount) {
        players.push(playerId);
      } else {
        break;
      }
    }
    
    // Remove players from queue
    for (const playerId of players) {
      this.queue.delete(playerId);
    }
    
    const match = {
      id: `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      players: players,
      playerCount: players.length,
      createdAt: Date.now()
    };
    
    console.log(`Match created with ${players.length} players: ${players.join(', ')}`);
    
    return match;
  }

  createMatchWithAvailable(maxPlayers) {
    const players = [];
    
    for (const [playerId, entry] of this.queue) {
      if (players.length < maxPlayers) {
        players.push(playerId);
      } else {
        break;
      }
    }
    
    // Remove players from queue
    for (const playerId of players) {
      this.queue.delete(playerId);
    }
    
    const match = {
      id: `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      players: players,
      playerCount: players.length,
      createdAt: Date.now(),
      forced: true // Mark as forced due to timeout
    };
    
    console.log(`Forced match created with ${players.length} players (timeout): ${players.join(', ')}`);
    
    return match;
  }

  getOldestQueueEntry() {
    let oldest = null;
    let oldestTime = Date.now();
    
    for (const [playerId, entry] of this.queue) {
      if (entry.queuedAt < oldestTime) {
        oldest = entry;
        oldestTime = entry.queuedAt;
      }
    }
    
    return oldest;
  }

  getQueueSize() {
    return this.queue.size;
  }

  getQueueStatus() {
    const entries = Array.from(this.queue.values());
    const now = Date.now();
    
    return {
      totalPlayers: entries.length,
      averageWaitTime: entries.length > 0 
        ? entries.reduce((sum, entry) => sum + (now - entry.queuedAt), 0) / entries.length 
        : 0,
      oldestWaitTime: entries.length > 0 
        ? now - this.getOldestQueueEntry().queuedAt 
        : 0
    };
  }

  clearQueue() {
    const count = this.queue.size;
    this.queue.clear();
    console.log(`Matchmaking queue cleared. Removed ${count} players.`);
    return count;
  }

  // Set player priority (for future use with skill-based matchmaking)
  setPlayerPriority(playerId, priority) {
    const entry = this.queue.get(playerId);
    if (entry) {
      entry.priority = priority;
      return true;
    }
    return false;
  }

  // Get estimated wait time
  getEstimatedWaitTime() {
    const queueSize = this.queue.size;
    
    if (queueSize >= this.maxPlayers) {
      return 0; // Immediate match
    }
    
    if (queueSize >= this.minPlayers) {
      return 5000; // Should match soon
    }
    
    // Rough estimate based on typical join rates
    const needed = this.minPlayers - queueSize;
    return needed * 10000; // 10 seconds per needed player
  }
}

module.exports = Matchmaking;
