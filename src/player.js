// Player Management System
// Handles player connections, state, and data

class PlayerManager {
  constructor() {
    this.players = new Map();
    this.nextPlayerId = 1;
  }

  createPlayer(ws) {
    const playerId = `player_${this.nextPlayerId++}`;
    
    const player = {
      id: playerId,
      ws: ws,
      position: { x: 0, y: 0, z: 0 },
      roomId: null,
      baseId: null,
      coins: 0,
      rebirthLevel: 0,
      upgrades: {
        captureSpeed: 0,
        movementSpeed: 0,
        coinMultiplier: 0,
        luck: 0
      },
      capturingCatId: null,
      captureStartTime: null,
      lastMoveTime: Date.now(),
      joinedAt: Date.now()
    };
    
    this.players.set(playerId, player);
    return playerId;
  }

  getPlayer(playerId) {
    return this.players.get(playerId);
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
  }

  updatePlayerPosition(playerId, position) {
    const player = this.players.get(playerId);
    if (player) {
      player.position = position;
      player.lastMoveTime = Date.now();
    }
  }

  addCoins(playerId, amount) {
    const player = this.players.get(playerId);
    if (player) {
      // Apply coin multiplier from upgrades
      const multiplier = 1 + (player.upgrades.coinMultiplier * 0.1);
      player.coins += Math.floor(amount * multiplier);
      return player.coins;
    }
    return 0;
  }

  removeCoins(playerId, amount) {
    const player = this.players.get(playerId);
    if (player && player.coins >= amount) {
      player.coins -= amount;
      return true;
    }
    return false;
  }

  getPlayerCount() {
    return this.players.size;
  }

  getPlayersInRoom(roomId) {
    const playersInRoom = [];
    for (const [playerId, player] of this.players) {
      if (player.roomId === roomId) {
        playersInRoom.push(player);
      }
    }
    return playersInRoom;
  }
}

module.exports = PlayerManager;
