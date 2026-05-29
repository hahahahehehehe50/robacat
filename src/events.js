// Global Events System
// Handles special game events like Ethereal Spawn, Meteor Shower, etc.

const EventEmitter = require('events');

class EventSystem extends EventEmitter {
  constructor() {
    super();
    
    this.activeEvents = new Map();
    this.tickCount = 0;
    
    // Event configuration
    this.eventTypes = {
      etherealSpawn: {
        name: 'Ethereal Spawn',
        duration: 60000, // 1 minute
        cooldown: 300000, // 5 minutes
        chance: 0.001 // Per tick
      },
      meteorShower: {
        name: 'Meteor Cat Shower',
        duration: 30000, // 30 seconds
        cooldown: 180000, // 3 minutes
        chance: 0.002 // Per tick
      },
      tenXLuck: {
        name: '10x Luck',
        duration: 45000, // 45 seconds
        cooldown: 240000, // 4 minutes
        chance: 0.003 // Per tick
      },
      doubleCoins: {
        name: 'Double Coins',
        duration: 60000, // 1 minute
        cooldown: 300000, // 5 minutes
        chance: 0.002 // Per tick
      }
    };
    
    this.lastEventTimes = new Map();
  }

  tick(tickCount) {
    this.tickCount = tickCount;
    
    // Check for new events
    for (const [eventType, config] of Object.entries(this.eventTypes)) {
      this.checkEventTrigger(eventType, config);
    }
    
    // Update active events
    this.updateActiveEvents();
  }

  checkEventTrigger(eventType, config) {
    const now = Date.now();
    const lastTrigger = this.lastEventTimes.get(eventType) || 0;
    
    // Check cooldown
    if (now - lastTrigger < config.cooldown) {
      return;
    }
    
    // Random chance to trigger
    if (Math.random() < config.chance) {
      this.startEvent(eventType, config);
      this.lastEventTimes.set(eventType, now);
    }
  }

  startEvent(eventType, config) {
    const event = {
      type: eventType,
      name: config.name,
      startTime: Date.now(),
      endTime: Date.now() + config.duration,
      duration: config.duration
    };
    
    this.activeEvents.set(eventType, event);
    this.emit('eventStarted', event);
    
    console.log(`Event started: ${config.name}`);
  }

  endEvent(eventType) {
    const event = this.activeEvents.get(eventType);
    if (event) {
      this.activeEvents.delete(eventType);
      this.emit('eventEnded', event);
      
      console.log(`Event ended: ${event.name}`);
    }
  }

  updateActiveEvents() {
    const now = Date.now();
    
    for (const [eventType, event] of this.activeEvents) {
      if (now >= event.endTime) {
        this.endEvent(eventType);
      }
    }
  }

  isEventActive(eventType) {
    return this.activeEvents.has(eventType);
  }

  getActiveEvents() {
    return Array.from(this.activeEvents.values());
  }

  getEventInfo(eventType) {
    const event = this.activeEvents.get(eventType);
    if (!event) return null;
    
    const now = Date.now();
    return {
      type: event.type,
      name: event.name,
      remainingTime: Math.max(0, event.endTime - now),
      duration: event.duration
    };
  }

  // Force start an event (for testing or admin commands)
  forceStartEvent(eventType) {
    const config = this.eventTypes[eventType];
    if (!config) {
      console.error(`Unknown event type: ${eventType}`);
      return false;
    }
    
    this.startEvent(eventType, config);
    this.lastEventTimes.set(eventType, Date.now());
    return true;
  }

  // Force end an event
  forceEndEvent(eventType) {
    if (this.activeEvents.has(eventType)) {
      this.endEvent(eventType);
      return true;
    }
    return false;
  }

  // Get luck bonus from active events
  getLuckBonus() {
    let bonus = 0;
    
    if (this.isEventActive('tenXLuck')) {
      bonus += 10;
    }
    
    return bonus;
  }

  // Get coin multiplier from active events
  getCoinMultiplier() {
    let multiplier = 1;
    
    if (this.isEventActive('doubleCoins')) {
      multiplier *= 2;
    }
    
    return multiplier;
  }

  // Check if ethereal spawn is active
  isEtherealSpawnActive() {
    return this.isEventActive('etherealSpawn');
  }

  // Check if meteor shower is active
  isMeteorShowerActive() {
    return this.isEventActive('meteorShower');
  }
}

module.exports = EventSystem;
