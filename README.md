# Rob a Cat - Multiplayer Game Backend

A real-time multiplayer PvP game backend built with Node.js and WebSockets. Players compete to capture cats, steal from opponents, and build the ultimate cat collection.

## Game Overview

**Core Gameplay:**
- Cats continuously move along a central conveyor system
- Players hold E for 1.7 seconds to capture a cat
- Captured cats automatically walk back to the player's base
- Cats generate coins over time while inside a player's base
- Other players can steal cats from conveyors, intercept cats walking home, or raid unlocked bases

**Player Count:** 3-8 players per server

## Project Structure

```
rob-a-cat/
├── server.js              # Main server entry point
├── package.json           # Dependencies and scripts
├── src/
│   ├── player.js          # Player management system
│   ├── cat.js             # Cat entity system with rarity
│   ├── movement.js        # Movement validation and syncing
│   ├── collision.js       # Collision detection and steal logic
│   ├── economy.js         # Coin generation and transactions
│   ├── base.js            # Base management and locking
│   ├── events.js          # Global events system
│   ├── rebirth.js         # Rebirth and upgrade system
│   └── matchmaking.js     # Matchmaking and room creation
└── README.md              # This file
```

## Architecture

### What Runs on the Server

The server is **authoritative** - it controls all game logic and validates all player actions:

1. **Game Loop** (`server.js`)
   - Runs at 30 ticks per second
   - Updates all game state
   - Validates player inputs
   - Broadcasts state to clients

2. **Player Management** (`src/player.js`)
   - Player connections and disconnections
   - Player state (position, coins, upgrades)
   - Room assignments

3. **Cat System** (`src/cat.js`)
   - Cat spawning and rarity generation
   - Cat movement on conveyor belt
   - Cat ownership tracking
   - Cat walking to bases

4. **Movement Validation** (`src/movement.js`)
   - Validates player movement (anti-cheat)
   - Distance calculations
   - Position history tracking

5. **Collision & Stealing** (`src/collision.js`)
   - Cat steal validation
   - Interception logic
   - Collision detection
   - Anti-cheat cooldowns

6. **Economy System** (`src/economy.js`)
   - Coin generation from cats
   - Transaction validation
   - Upgrade costs
   - Rebirth costs

7. **Base System** (`src/base.js`)
   - Base creation and positioning
   - Base locking with timers
   - Raid validation
   - Cat storage in bases

8. **Event System** (`src/events.js`)
   - Global event triggers (Ethereal Spawn, Meteor Shower, 10x Luck)
   - Event duration management
   - Lucky bonuses

9. **Rebirth System** (`src/rebirth.js`)
   - Permanent upgrade tracking
   - Rebirth level progression
   - Upgrade purchases

10. **Matchmaking** (`src/matchmaking.js`)
    - Player queuing
    - Room creation (3-8 players)
    - Timeout-based forced matches

### What Runs on the Client

The client is responsible for:

1. **Rendering**
   - 3D/2D visualization of the game world
   - Player character rendering
   - Cat rendering with rarity effects
   - Base visualization
   - UI elements (coins, upgrades, etc.)

2. **Input Handling**
   - Player movement (WASD or controller)
   - Capture input (hold E)
   - Raid input
   - Menu navigation

3. **Prediction** (optional, for smoother gameplay)
   - Client-side movement prediction
   - Visual feedback before server confirmation
   - Reconciliation with server state

4. **Network Communication**
   - WebSocket connection to server
   - Message sending (playerMove, startCapture, etc.)
   - Message receiving (worldState, events, etc.)

5. **UI/UX**
   - HUD display
   - Menus (upgrades, rebirth)
   - Event notifications
   - Player list

### How Synchronization Works

**Tick-Based Synchronization:**
- Server runs at 30 ticks per second (33ms per tick)
- Each tick updates all game state
- State is broadcast to clients every 3 ticks (100ms) to save bandwidth

**Message Flow:**

1. **Client → Server** (Player Actions)
   ```json
   {
     "type": "playerMove",
     "position": { "x": 10, "y": 0, "z": 5 },
     "timestamp": 1716984000000
   }
   ```

2. **Server Validation**
   - Movement system validates speed and position
   - Collision system checks distance
   - Anti-cheat checks cooldowns

3. **Server → Client** (World State)
   ```json
   {
     "type": "worldState",
     "tick": 1234,
     "cats": [
       {
         "id": "cat_1",
         "position": { "x": 20, "y": 0, "z": 0 },
         "ownerId": "player_1",
         "state": "walking",
         "rarity": "rare"
       }
     ],
     "bases": [
       {
         "id": "base_1",
         "ownerId": "player_1",
         "isLocked": false,
         "lockEndTime": 0,
         "catCount": 3
       }
     ]
   }
   ```

4. **Event Broadcasting**
   ```json
   {
     "type": "globalEvent",
     "event": {
       "type": "etherealSpawn",
       "name": "Ethereal Spawn",
       "duration": 60000
     }
   }
   ```

**Anti-Cheat Measures:**
- Movement speed validation
- Distance checks for captures and raids
- Steal cooldowns
- Position history tracking
- Server-authoritative state

## Installation

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Server**
   ```bash
   npm start
   ```

The server will start on port 8080 (or the PORT environment variable).

## WebSocket Message Protocol

### Client → Server Messages

**Join Matchmaking**
```json
{
  "type": "joinMatch"
}
```

**Player Movement**
```json
{
  "type": "playerMove",
  "position": { "x": 10, "y": 0, "z": 5 },
  "timestamp": 1716984000000
}
```

**Start Cat Capture**
```json
{
  "type": "startCapture",
  "catId": "cat_123"
}
```

**Cancel Capture**
```json
{
  "type": "cancelCapture"
}
```

**Raid Base**
```json
{
  "type": "raidBase",
  "baseId": "base_456"
}
```

**Rebirth**
```json
{
  "type": "rebirth"
}
```

**Purchase Upgrade**
```json
{
  "type": "upgrade",
  "upgradeType": "captureSpeed"
}
```

### Server → Client Messages

**Connection Confirmed**
```json
{
  "type": "connected",
  "playerId": "player_1"
}
```

**Match Found**
```json
{
  "type": "matchFound",
  "roomId": "room_123",
  "players": [
    {
      "id": "player_1",
      "position": { "x": 0, "y": 0, "z": 0 },
      "baseId": "base_1"
    }
  ]
}
```

**World State** (sent every 3 ticks)
```json
{
  "type": "worldState",
  "tick": 1234,
  "cats": [...],
  "bases": [...]
}
```

**Player Moved**
```json
{
  "type": "playerMoved",
  "playerId": "player_1",
  "position": { "x": 10, "y": 0, "z": 5 }
}
```

**Capture Started**
```json
{
  "type": "captureStarted",
  "playerId": "player_1",
  "catId": "cat_123"
}
```

**Cat Captured**
```json
{
  "type": "catCaptured",
  "catId": "cat_123",
  "playerId": "player_1",
  "rarity": "rare"
}
```

**Base Raided**
```json
{
  "type": "baseRaided",
  "baseId": "base_456",
  "raiderId": "player_2",
  "stolenCats": [...]
}
```

**Global Event**
```json
{
  "type": "globalEvent",
  "event": {
    "type": "etherealSpawn",
    "name": "Ethereal Spawn",
    "duration": 60000
  }
}
```

## Cat Rarity System

| Rarity | Weight | Coin Rate | Color |
|--------|--------|-----------|-------|
| Common | 60% | 1x | Gray (#808080) |
| Rare | 25% | 2x | Blue (#4169E1) |
| Legendary | 10% | 5x | Gold (#FFD700) |
| Divine | 4% | 10x | Pink (#FF69B4) |
| Ethereal | 1% | 25x | Purple (#9400D3) |

## Global Events

**Ethereal Spawn**
- Duration: 1 minute
- Cooldown: 5 minutes
- Spawns an Ethereal cat in the center of the map

**Meteor Cat Shower**
- Duration: 30 seconds
- Cooldown: 3 minutes
- Spawns 5 cats from the sky with high luck bonus

**10x Luck**
- Duration: 45 seconds
- Cooldown: 4 minutes
- Increases rare cat spawn chance by 10x

**Double Coins**
- Duration: 1 minute
- Cooldown: 5 minutes
- Doubles coin generation from all cats

## Upgrade System

| Upgrade | Max Level | Effect | Cost (Level 1) |
|---------|-----------|--------|----------------|
| Capture Speed | 10 | -5% capture time per level | 500 coins |
| Movement Speed | 10 | +3% movement speed per level | 500 coins |
| Coin Multiplier | 10 | +10% coin generation per level | 750 coins |
| Luck | 10 | +5% rare cat chance per level | 1000 coins |

## Rebirth System

- **Cost:** 1000 × 1.5^level coins
- **Effect:** Permanent +2% luck and +1% coin bonus per rebirth level
- **Reset:** Keeps upgrades but increases permanent bonuses

## Deployment on Render

### Prerequisites
- Render account (free tier works for testing)
- Git repository with this code

### Steps

1. **Create `render.yaml`** (optional, for configuration)
   ```yaml
   services:
     - type: web
       name: rob-a-cat-server
       env: node
       buildCommand: npm install
       startCommand: node server.js
       envVars:
         - key: PORT
           value: 8080
   ```

2. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

3. **Create New Web Service on Render**
   - Go to render.com
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select "Node" as runtime
   - Set build command: `npm install`
   - Set start command: `node server.js`
   - Click "Create Web Service"

4. **Configure Environment Variables** (if needed)
   - PORT: 8080 (default)

5. **WebSocket Support**
   - Render supports WebSockets automatically
   - No additional configuration needed

6. **Access Your Server**
   - Render will provide a URL like: `https://rob-a-cat-server.onrender.com`
   - WebSocket URL: `wss://rob-a-cat-server.onrender.com`

### Important Notes for Render

- **Free Tier Limitations:** Free services spin down after 15 minutes of inactivity. The first request may take up to 30 seconds to respond.
- **WebSocket Persistence:** Free tier may have connection limits. For production, consider a paid plan.
- **Environment Variables:** Set PORT to 8080 or use the default Render port (process.env.PORT).

## Scaling to Multiple Servers

### Current Architecture (Single Server)

```
[Client] ←→ [Single Game Server (port 8080)]
```

### Scaling Strategy

#### Phase 1: Multiple Game Servers (Horizontal Scaling)

```
                    [Load Balancer / Matchmaking Service]
                           /              |              \
                  [Game Server 1]    [Game Server 2]    [Game Server 3]
                  (port 8080)        (port 8081)        (port 8082)
```

**Implementation:**
1. **Create a Matchmaking/Lobby Service**
   - Handles player queuing
   - Assigns players to least-loaded game server
   - Manages server health checks

2. **Game Server Discovery**
   - Each game server registers with matchmaking service
   - Heartbeat mechanism to detect server failures
   - Dynamic server addition/removal

3. **Client Connection Flow**
   ```
   Client → Matchmaking Service (request match)
   Matchmaking → Assigns to Game Server 2
   Matchmaking → Client (server URL)
   Client → Connects directly to Game Server 2
   ```

**Code Changes Required:**

Create `matchmaking-service.js`:
```javascript
const WebSocket = require('ws');
const http = require('http');

class MatchmakingService {
  constructor() {
    this.gameServers = new Map();
    this.playerQueue = new Map();
    this.wss = new WebSocket.Server({ port: 8080 });
    
    this.wss.on('connection', (ws) => this.handleConnection(ws));
  }
  
  registerGameServer(serverId, url, capacity) {
    this.gameServers.set(serverId, {
      url: url,
      capacity: capacity,
      currentPlayers: 0,
      lastHeartbeat: Date.now()
    });
  }
  
  assignPlayerToServer(playerId) {
    // Find least-loaded server
    let bestServer = null;
    let lowestLoad = Infinity;
    
    for (const [serverId, server] of this.gameServers) {
      const load = server.currentPlayers / server.capacity;
      if (load < lowestLoad) {
        lowestLoad = load;
        bestServer = server;
      }
    }
    
    return bestServer;
  }
}
```

Modify `server.js` to register with matchmaking:
```javascript
// Add to GameServer constructor
this.matchmakingServiceUrl = process.env.MATCHMAKING_URL || 'ws://localhost:9000';

// On startup
this.registerWithMatchmaking();

registerWithMatchmaking() {
  const ws = new WebSocket(this.matchmakingServiceUrl);
  ws.on('open', () => {
    ws.send(JSON.stringify({
      type: 'register',
      serverId: process.env.SERVER_ID || 'server_1',
      url: `ws://${process.env.HOST || 'localhost'}:${CONFIG.PORT}`,
      capacity: CONFIG.MAX_PLAYERS_PER_ROOM * 10 // Max rooms
    }));
  });
}
```

#### Phase 2: Regional Servers

```
[Client (US East)] ←→ [US East Game Server]
[Client (EU West)] ←→ [EU West Game Server]
[Client (Asia)]    ←→ [Asia Game Server]
         ↓                ↓                ↓
   [Global Matchmaking Service]
```

**Implementation:**
- Deploy game servers in multiple regions
- Matchmaking service routes players to nearest region
- Cross-region play via global matchmaking

#### Phase 3: Database Integration

For persistent player data across servers:

```
[Game Servers] ←→ [Redis/MongoDB] ←→ [Player Database]
```

**Implementation:**
- Store player progress (coins, upgrades, rebirth level) in database
- Load player data on connection
- Save player data on disconnect
- Use Redis for fast session data

**Code Changes:**

Add database integration to `player.js`:
```javascript
const redis = require('redis');
const client = redis.createClient();

async function loadPlayerData(playerId) {
  const data = await client.hGetAll(`player:${playerId}`);
  return {
    coins: parseInt(data.coins) || 0,
    rebirthLevel: parseInt(data.rebirthLevel) || 0,
    upgrades: JSON.parse(data.upgrades) || {}
  };
}

async function savePlayerData(player) {
  await client.hSet(`player:${player.id}`, {
    coins: player.coins,
    rebirthLevel: player.rebirthLevel,
    upgrades: JSON.stringify(player.upgrades)
  });
}
```

#### Phase 4: Microservices Architecture

```
[Game Servers] ←→ [API Gateway] ←→ [Matchmaking Service]
                              ↓
                        [Player Service]
                        [Economy Service]
                        [Event Service]
                        [Database Cluster]
```

**Implementation:**
- Split functionality into separate services
- API Gateway routes requests
- Each service handles specific domain
- Shared database cluster

### Scaling Checklist

- [ ] Add matchmaking/lobby service
- [ ] Implement server registration/discovery
- [ ] Add health checks and heartbeat
- [ ] Implement graceful shutdown
- [ ] Add database for persistent data
- [ ] Implement cross-server communication
- [ ] Add monitoring and logging
- [ ] Implement load balancing
- [ ] Add regional deployment
- [ ] Implement auto-scaling

## Testing

### Local Testing

1. **Start the server**
   ```bash
   npm start
   ```

2. **Connect with a WebSocket client**
   ```javascript
   const WebSocket = require('ws');
   const ws = new WebSocket('ws://localhost:8080');
   
   ws.on('open', () => {
     console.log('Connected to server');
     ws.send(JSON.stringify({ type: 'joinMatch' }));
   });
   
   ws.on('message', (data) => {
     console.log('Received:', JSON.parse(data));
   });
   ```

### Multiple Clients

Open multiple terminal windows and run the client script to simulate multiple players.

## Configuration

Edit `CONFIG` object in `server.js` to adjust:

```javascript
const CONFIG = {
  PORT: process.env.PORT || 8080,
  TICK_RATE: 30,              // Ticks per second
  TICK_INTERVAL: 1000 / 30,   // Milliseconds per tick
  MAX_PLAYERS_PER_ROOM: 8,    // Maximum players per room
  MIN_PLAYERS_PER_ROOM: 3      // Minimum players per room
};
```

## Performance Considerations

- **Tick Rate:** 30 ticks/sec provides good balance between responsiveness and CPU usage
- **State Sync:** Broadcasting every 3 ticks reduces bandwidth usage
- **Player Limit:** 8 players per room is optimal for performance
- **Memory:** Each room uses ~50-100MB with 8 players
- **CPU:** Single room uses ~5-10% CPU on modern hardware

## Security Notes

- All game logic is server-authoritative
- Movement validation prevents speed hacks
- Distance checks prevent teleportation
- Cooldowns prevent action spamming
- Consider adding rate limiting for production
- Implement authentication for production deployment

## Future Enhancements

- Add player authentication (JWT, OAuth)
- Implement skill-based matchmaking
- Add leaderboards
- Implement spectator mode
- Add replay system
- Implement guild/team system
- Add more cat rarities and abilities
- Implement seasonal events
- Add analytics and telemetry

## License

MIT

## Support

For issues or questions, please open an issue on the GitHub repository.
