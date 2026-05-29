// Cat Entity System
// Handles cat spawning, movement, rarity, and state

class CatSystem {
  constructor() {
    this.cats = new Map();
    this.nextCatId = 1;
    
    // Cat rarity configuration
    this.rarities = {
      common: { 
        name: 'Common', 
        weight: 60, 
        coinRate: 1,
        color: '#808080'
      },
      rare: { 
        name: 'Rare', 
        weight: 25, 
        coinRate: 2,
        color: '#4169E1'
      },
      legendary: { 
        name: 'Legendary', 
        weight: 10, 
        coinRate: 5,
        color: '#FFD700'
      },
      divine: { 
        name: 'Divine', 
        weight: 4, 
        coinRate: 10,
        color: '#FF69B4'
      },
      ethereal: { 
        name: 'Ethereal', 
        weight: 1, 
        coinRate: 25,
        color: '#9400D3'
      }
    };
  }

  spawnInitialCats(roomId, room) {
    const catCount = 10 + Math.floor(Math.random() * 5); // 10-15 cats
    
    for (let i = 0; i < catCount; i++) {
      const cat = this.createCat(roomId);
      // Position cats along conveyor belt
      cat.position = this.getConveyorPosition(i, catCount);
      room.cats.set(cat.id, cat);
      this.cats.set(cat.id, cat);
    }
    
    console.log(`Spawned ${catCount} cats in room ${roomId}`);
  }

  createCat(roomId) {
    const catId = `cat_${this.nextCatId++}`;
    const rarity = this.rollRarity();
    
    const cat = {
      id: catId,
      roomId: roomId,
      rarity: rarity,
      position: { x: 0, y: 0, z: 0 },
      ownerId: null,
      beingCapturedBy: null,
      state: 'conveyor', // 'conveyor', 'walking', 'inBase'
      targetBaseId: null,
      baseId: null,
      spawnTime: Date.now(),
      lastCoinTime: Date.now()
    };
    
    return cat;
  }

  rollRarity(luckBonus = 0) {
    const totalWeight = this.getTotalWeight(luckBonus);
    let random = Math.random() * totalWeight;
    
    for (const [rarityKey, rarity] of Object.entries(this.rarities)) {
      const adjustedWeight = rarity.weight + (luckBonus * rarity.weight * 0.1);
      random -= adjustedWeight;
      if (random <= 0) {
        return rarityKey;
      }
    }
    
    return 'common';
  }

  getTotalWeight(luckBonus = 0) {
    let total = 0;
    for (const rarity of Object.values(this.rarities)) {
      total += rarity.weight + (luckBonus * rarity.weight * 0.1);
    }
    return total;
  }

  getConveyorPosition(index, total) {
    // Cats move along a circular conveyor belt
    const angle = (index / total) * Math.PI * 2;
    const radius = 20;
    
    return {
      x: Math.cos(angle) * radius,
      y: 0,
      z: Math.sin(angle) * radius
    };
  }

  updateCats(room) {
    const conveyorSpeed = 0.05; // Units per tick
    
    for (const [catId, cat] of room.cats) {
      if (cat.state === 'conveyor' && !cat.ownerId && !cat.beingCapturedBy) {
        // Move along conveyor belt
        const currentAngle = Math.atan2(cat.position.z, cat.position.x);
        const newAngle = currentAngle + conveyorSpeed;
        const radius = 20;
        
        cat.position.x = Math.cos(newAngle) * radius;
        cat.position.z = Math.sin(newAngle) * radius;
      }
    }
  }

  updateWalkingCats(room) {
    const walkSpeed = 0.08; // Units per tick
    
    for (const [catId, cat] of room.cats) {
      if (cat.state === 'walking' && cat.targetBaseId) {
        const base = room.bases.get(cat.targetBaseId);
        if (!base) {
          cat.state = 'conveyor';
          cat.targetBaseId = null;
          continue;
        }
        
        // Move towards base
        const dx = base.position.x - cat.position.x;
        const dz = base.position.z - cat.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        
        if (distance < 1) {
          // Arrived at base
          cat.state = 'inBase';
          cat.baseId = base.id;
          cat.targetBaseId = null;
          base.cats.set(catId, cat);
        } else {
          // Move towards base
          const moveX = (dx / distance) * walkSpeed;
          const moveZ = (dz / distance) * walkSpeed;
          
          cat.position.x += moveX;
          cat.position.z += moveZ;
        }
      }
    }
  }

  getCat(catId) {
    return this.cats.get(catId);
  }

  removeCat(catId) {
    this.cats.delete(catId);
  }

  spawnEtherealCat(roomId) {
    const cat = this.createCat(roomId);
    cat.rarity = 'ethereal';
    cat.position = { x: 0, y: 5, z: 0 }; // Spawn in center, elevated
    cat.state = 'conveyor';
    
    this.cats.set(cat.id, cat);
    
    return cat;
  }

  spawnMeteorShower(roomId, count = 5) {
    const spawnedCats = [];
    
    for (let i = 0; i < count; i++) {
      const cat = this.createCat(roomId);
      cat.rarity = this.rollRarity(50); // High luck bonus
      cat.position = {
        x: (Math.random() - 0.5) * 40,
        y: 10 + Math.random() * 10,
        z: (Math.random() - 0.5) * 40
      };
      cat.state = 'conveyor';
      
      this.cats.set(cat.id, cat);
      spawnedCats.push(cat);
    }
    
    return spawnedCats;
  }

  getRarityInfo(rarity) {
    return this.rarities[rarity] || this.rarities.common;
  }
}

module.exports = CatSystem;
