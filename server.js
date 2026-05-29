const WebSocket = require('ws');
const PlayerManager = require('./src/player');
const CatSystem = require('./src/cat');
const MovementSystem = require('./src/movement');
const CollisionSystem = require('./src/collision');
const EconomySystem = require('./src/economy');
const BaseSystem = require('./src/base');
const EventSystem = require('./src/events');
const RebirthSystem = require('./src/rebirth');
const Matchmaking = require('./src/matchmaking');

// Game Configuration
const CONFIG = {
  PORT: process.env.PORT || 8080,
  TICK_RATE: 30, // ticks per second
  TICK_INTERVAL: 1000 / 30, // milliseconds per tick
  MAX_PLAYERS_PER_ROOM: 8,
  MIN_PLAYERS_PER_ROOM: 3
};

// Game Server
class GameServer {
  constructor() {
    this.wss = null;
    this.rooms = new Map();
    this.playerManager = new PlayerManager();
    this.catSystem = new CatSystem();
    this.movementSystem = new MovementSystem();
    this.collisionSystem = new CollisionSystem();
    this.economySystem = new EconomySystem();
    this.baseSystem = new BaseSystem();
    this.eventSystem = new EventSystem();
    this.rebirthSystem = new RebirthSystem();
    this.matchmaking = new Matchmaking(CONFIG.MIN_PLAYERS_PER_ROOM, CONFIG.MAX_PLAYERS_PER_ROOM);
    
    this.tickCount = 0;
    this.isRunning = false;
  }

  start() {
    this.wss = new WebSocket.Server({ port: CONFIG.PORT });
    
    this.wss.on('connection', (ws) => this.handleConnection(ws));
    
    console.log(`Game server running on port ${CONFIG.PORT}`);
    console.log(`Tick rate: ${CONFIG.TICK_RATE} ticks/sec`);
    
    this.startGameLoop();
    this.startEventSystem();
  }

  handleConnection(ws) {
    const playerId = this.playerManager.createPlayer(ws);
    console.log(`Player connected: ${playerId}`);
    
    ws.on('message', (data) => this.handleMessage(playerId, data));
    ws.on('close', () => this.handleDisconnect(playerId));
    ws.on('error', (error) => console.error(`WebSocket error for player ${playerId}:`, error));
    
    // Send initial connection confirmation
    this.sendToPlayer(playerId, {
      type: 'connected',
      playerId: playerId
    });
  }

  handleMessage(playerId, data) {
    try {
      const message = JSON.parse(data);
      const player = this.playerManager.getPlayer(playerId);
      
      if (!player) return;
      
      switch (message.type) {
        case 'joinMatch':
          this.matchmaking.addPlayer(playerId, player);
          break;
          
        case 'leaveMatch':
          this.matchmaking.removePlayer(playerId);
          break;
          
        case 'playerMove':
          this.handlePlayerMove(playerId, message);
          break;
          
        case 'startCapture':
          this.handleStartCapture(playerId, message);
          break;
          
        case 'cancelCapture':
          this.handleCancelCapture(playerId);
          break;
          
        case 'raidBase':
          this.handleRaidBase(playerId, message);
          break;
          
        case 'rebirth':
          this.handleRebirth(playerId);
          break;
          
        case 'upgrade':
          this.handleUpgrade(playerId, message);
          break;
          
        default:
          console.warn(`Unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error(`Error handling message from player ${playerId}:`, error);
    }
  }

  handlePlayerMove(playerId, message) {
    const player = this.playerManager.getPlayer(playerId);
    if (!player || !player.roomId) return;
    
    const room = this.rooms.get(player.roomId);
    if (!room) return;
    
    // Validate movement (anti-cheat)
    const isValidMove = this.movementSystem.validateMove(player, message.position, message.timestamp);
    if (!isValidMove) {
      console.warn(`Invalid move from player ${playerId}`);
      return;
    }
    
    // Update player position
    player.position = message.position;
    player.lastMoveTime = Date.now();
    
    // Broadcast to other players in room
    this.broadcastToRoom(player.roomId, {
      type: 'playerMoved',
      playerId: playerId,
      position: player.position
    }, playerId);
  }

  handleStartCapture(playerId, message) {
    const player = this.playerManager.getPlayer(playerId);
    if (!player || !player.roomId) return;
    
    const room = this.rooms.get(player.roomId);
    if (!room) return;
    
    const cat = this.catSystem.getCat(message.catId);
    if (!cat || cat.roomId !== player.roomId) return;
    
    // Check if cat can be captured (not owned, not being captured by someone else)
    if (cat.ownerId || cat.beingCapturedBy) return;
    
    // Check distance (anti-cheat)
    const distance = this.movementSystem.getDistance(player.position, cat.position);
    if (distance > 3) { // Max capture distance
      console.warn(`Player ${playerId} too far to capture cat ${message.catId}`);
      return;
    }
    
    // Start capture
    cat.beingCapturedBy = playerId;
    player.capturingCatId = message.catId;
    player.captureStartTime = Date.now();
    
    // Broadcast capture start
    this.broadcastToRoom(player.roomId, {
      type: 'captureStarted',
      playerId: playerId,
      catId: message.catId
    });
  }

  handleCancelCapture(playerId) {
    const player = this.playerManager.getPlayer(playerId);
    if (!player || !player.capturingCatId) return;
    
    const cat = this.catSystem.getCat(player.capturingCatId);
    if (cat && cat.beingCapturedBy === playerId) {
      cat.beingCapturedBy = null;
    }
    
    player.capturingCatId = null;
    player.captureStartTime = null;
    
    if (player.roomId) {
      this.broadcastToRoom(player.roomId, {
        type: 'captureCancelled',
        playerId: playerId
      });
    }
  }

  handleRaidBase(playerId, message) {
    const player = this.playerManager.getPlayer(playerId);
    if (!player || !player.roomId) return;
    
    const room = this.rooms.get(player.roomId);
    if (!room) return;
    
    const targetBase = this.baseSystem.getBase(message.baseId);
    if (!targetBase || targetBase.roomId !== player.roomId) return;
    
    // Check if base is locked
    if (targetBase.isLocked) {
      this.sendToPlayer(playerId, {
        type: 'raidFailed',
        reason: 'Base is locked'
      });
      return;
    }
    
    // Check distance (anti-cheat)
    const distance = this.movementSystem.getDistance(player.position, targetBase.position);
    if (distance > 5) {
      console.warn(`Player ${playerId} too far to raid base ${message.baseId}`);
      return;
    }
    
    // Execute raid
    const stolenCats = this.baseSystem.raidBase(targetBase, playerId);
    
    // Broadcast raid result
    this.broadcastToRoom(player.roomId, {
      type: 'baseRaided',
      baseId: message.baseId,
      raiderId: playerId,
      stolenCats: stolenCats
    });
  }

  handleRebirth(playerId) {
    const player = this.playerManager.getPlayer(playerId);
    if (!player) return;
    
    const rebirthResult = this.rebirthSystem.performRebirth(player);
    
    this.sendToPlayer(playerId, {
      type: 'rebirthResult',
      success: rebirthResult.success,
      newLevel: rebirthResult.newLevel,
      upgrades: rebirthResult.upgrades
    });
  }

  handleUpgrade(playerId, message) {
    const player = this.playerManager.getPlayer(playerId);
    if (!player) return;
    
    const upgradeResult = this.rebirthSystem.purchaseUpgrade(player, message.upgradeType);
    
    this.sendToPlayer(playerId, {
      type: 'upgradeResult',
      success: upgradeResult.success,
      upgradeType: message.upgradeType,
      newLevel: upgradeResult.newLevel
    });
  }

  handleDisconnect(playerId) {
    console.log(`Player disconnected: ${playerId}`);
    
    const player = this.playerManager.getPlayer(playerId);
    if (player) {
      // Cancel any ongoing capture
      if (player.capturingCatId) {
        const cat = this.catSystem.getCat(player.capturingCatId);
        if (cat && cat.beingCapturedBy === playerId) {
          cat.beingCapturedBy = null;
        }
      }
      
      // Remove from matchmaking
      this.matchmaking.removePlayer(playerId);
      
      // Remove from room
      if (player.roomId) {
        this.removePlayerFromRoom(playerId);
      }
      
      // Remove player
      this.playerManager.removePlayer(playerId);
    }
  }

  startGameLoop() {
    this.isRunning = true;
    
    setInterval(() => {
      this.gameTick();
    }, CONFIG.TICK_INTERVAL);
  }

  gameTick() {
    this.tickCount++;
    
    // Process matchmaking
    const match = this.matchmaking.tryCreateMatch();
    if (match) {
      this.createRoom(match);
    }
    
    // Update each room
    for (const [roomId, room] of this.rooms) {
      this.updateRoom(room);
    }
    
    // Process global events
    this.eventSystem.tick(this.tickCount);
  }

  createRoom(match) {
    const roomId = `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const room = {
      id: roomId,
      players: new Map(),
      cats: new Map(),
      bases: new Map(),
      createdAt: Date.now(),
      tickCount: 0
    };
    
    // Add players to room
    for (const playerId of match.players) {
      const player = this.playerManager.getPlayer(playerId);
      if (player) {
        player.roomId = roomId;
        room.players.set(playerId, player);
        
        // Assign base position
        const base = this.baseSystem.createBase(playerId, roomId);
        room.bases.set(base.id, base);
        player.baseId = base.id;
      }
    }
    
    // Spawn initial cats
    this.catSystem.spawnInitialCats(roomId, room);
    
    this.rooms.set(roomId, room);
    
    // Notify players
    for (const playerId of match.players) {
      this.sendToPlayer(playerId, {
        type: 'matchFound',
        roomId: roomId,
        players: Array.from(room.players.values()).map(p => ({
          id: p.id,
          position: p.position,
          baseId: p.baseId
        }))
      });
    }
    
    console.log(`Room created: ${roomId} with ${room.players.size} players`);
  }

  updateRoom(room) {
    room.tickCount++;
    
    // Update cats (movement on conveyor)
    this.catSystem.updateCats(room);
    
    // Update captures (check if 1.7 seconds elapsed)
    this.updateCaptures(room);
    
    // Update cats walking to bases
    this.catSystem.updateWalkingCats(room);
    
    // Generate coins
    this.economySystem.generateCoins(room);
    
    // Update base locks
    this.baseSystem.updateBaseLocks(room);
    
    // Sync state to clients (every 3 ticks to save bandwidth)
    if (room.tickCount % 3 === 0) {
      this.syncRoomState(room);
    }
  }

  updateCaptures(room) {
    const now = Date.now();
    const CAPTURE_DURATION = 1700; // 1.7 seconds
    
    for (const [catId, cat] of room.cats) {
      if (cat.beingCapturedBy) {
        const player = room.players.get(cat.beingCapturedBy);
        if (!player || player.capturingCatId !== catId) {
          cat.beingCapturedBy = null;
          continue;
        }
        
        const captureTime = now - player.captureStartTime;
        
        if (captureTime >= CAPTURE_DURATION) {
          // Capture successful
          cat.ownerId = playerId;
          cat.beingCapturedBy = null;
          cat.state = 'walking';
          cat.targetBaseId = player.baseId;
          
          player.capturingCatId = null;
          player.captureStartTime = null;
          
          // Broadcast capture success
          this.broadcastToRoom(room.id, {
            type: 'catCaptured',
            catId: catId,
            playerId: player.id,
            rarity: cat.rarity
          });
        }
      }
    }
  }

  removePlayerFromRoom(playerId) {
    const player = this.playerManager.getPlayer(playerId);
    if (!player || !player.roomId) return;
    
    const room = this.rooms.get(player.roomId);
    if (!room) return;
    
    room.players.delete(playerId);
    
    // If room is empty, close it
    if (room.players.size === 0) {
      this.rooms.delete(player.roomId);
      console.log(`Room closed: ${player.roomId}`);
    } else {
      // Notify remaining players
      this.broadcastToRoom(player.roomId, {
        type: 'playerLeft',
        playerId: playerId
      });
    }
    
    player.roomId = null;
  }

  syncRoomState(room) {
    const state = {
      type: 'worldState',
      tick: room.tickCount,
      cats: Array.from(room.cats.values()).map(cat => ({
        id: cat.id,
        position: cat.position,
        ownerId: cat.ownerId,
        state: cat.state,
        rarity: cat.rarity
      })),
      bases: Array.from(room.bases.values()).map(base => ({
        id: base.id,
        ownerId: base.ownerId,
        isLocked: base.isLocked,
        lockEndTime: base.lockEndTime,
        catCount: base.cats.size
      }))
    };
    
    for (const [playerId] of room.players) {
      this.sendToPlayer(playerId, state);
    }
  }

  startEventSystem() {
    this.eventSystem.on('eventStarted', (event) => {
      console.log(`Global event started: ${event.type}`);
      this.broadcastGlobalEvent(event);
    });
    
    this.eventSystem.on('eventEnded', (event) => {
      console.log(`Global event ended: ${event.type}`);
      this.broadcastGlobalEvent({ type: 'eventEnded', eventType: event.type });
    });
  }

  broadcastGlobalEvent(event) {
    for (const [roomId, room] of this.rooms) {
      this.broadcastToRoom(roomId, {
        type: 'globalEvent',
        event: event
      });
    }
  }

  sendToPlayer(playerId, data) {
    const player = this.playerManager.getPlayer(playerId);
    if (player && player.ws && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(JSON.stringify(data));
    }
  }

  broadcastToRoom(roomId, data, excludePlayerId = null) {
    const room = this.rooms.get(roomId);
    if (!room) return;
    
    const message = JSON.stringify(data);
    
    for (const [playerId, player] of room.players) {
      if (playerId !== excludePlayerId && player.ws.readyState === WebSocket.OPEN) {
        player.ws.send(message);
      }
    }
  }
}

// Start server
const server = new GameServer();
server.start();
