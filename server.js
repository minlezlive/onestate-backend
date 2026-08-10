const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Mock-Datenbank
const database = {
  players: [
    {
      id: 1,
      name: "Player1",
      serverId: "srv_001",
      level: 10,
      money: 5000,
      status: "online"
    },
    {
      id: 2,
      name: "Player2",
      serverId: "srv_002",
      level: 15,
      money: 10000,
      status: "offline"
    }
  ],
  items: [
    { id: "item_001", name: "Pistol", type: "weapon" },
    { id: "item_002", name: "Rifle", type: "weapon" },
    { id: "item_003", name: "Medkit", type: "consumable" },
    { id: "item_004", name: "Food", type: "consumable" }
  ],
  locations: [
    { id: "loc_001", name: "Downtown" },
    { id: "loc_002", name: "Bank" },
    { id: "loc_003", name: "Hospital" }
  ],
  vehicles: [
    { id: "veh_001", name: "Police Car", type: "car" },
    { id: "veh_002", name: "Helicopter", type: "helicopter" },
    { id: "veh_003", name: "Truck", type: "truck" },
    { id: "veh_004", name: "Bike", type: "bike" }
  ],
  transactions: []
};

// API-Key Middleware (optional)
const validateApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (process.env.API_KEY && apiKey !== process.env.API_KEY) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      code: 'UNAUTHORIZED'
    });
  }
  next();
};

// Routes

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Spieler abrufen
app.get('/api/players', validateApiKey, (req, res) => {
  res.json({
    success: true,
    data: database.players
  });
});

// Geld geben
app.post('/api/players/:id/money/give', validateApiKey, (req, res) => {
  const { amount, reason } = req.body;
  const playerId = parseInt(req.params.id);
  const player = database.players.find(p => p.id === playerId);

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Player not found'
    });
  }

  const previousBalance = player.money;
  player.money += amount;

  const transaction = {
    id: `txn_${Date.now()}`,
    timestamp: new Date().toISOString(),
    amount: amount,
    type: 'admin_give',
    reason: reason
  };

  database.transactions.push(transaction);

  res.json({
    success: true,
    message: `${amount}$ gegeben`,
    data: {
      playerId: playerId,
      previousBalance: previousBalance,
      newBalance: player.money,
      transaction: transaction
    }
  });
});

// Item geben
app.post('/api/players/:id/inventory/give', validateApiKey, (req, res) => {
  const { itemId, quantity, reason } = req.body;
  const playerId = parseInt(req.params.id);
  const player = database.players.find(p => p.id === playerId);
  const item = database.items.find(i => i.id === itemId);

  if (!player) {
    return res.status(404).json({ success: false, error: 'Player not found' });
  }

  if (!item) {
    return res.status(404).json({ success: false, error: 'Item not found' });
  }

  const transaction = {
    id: `txn_${Date.now()}`,
    timestamp: new Date().toISOString(),
    itemId: itemId,
    quantity: quantity,
    type: 'admin_give_item',
    reason: reason
  };

  database.transactions.push(transaction);

  res.json({
    success: true,
    message: `${item.name} gegeben`,
    data: {
      playerId: playerId,
      item: item,
      quantity: quantity,
      transaction: transaction
    }
  });
});

// Teleportieren
app.post('/api/players/:id/teleport', validateApiKey, (req, res) => {
  const { locationId, reason } = req.body;
  const playerId = parseInt(req.params.id);
  const player = database.players.find(p => p.id === playerId);
  const location = database.locations.find(l => l.id === locationId);

  if (!player) {
    return res.status(404).json({ success: false, error: 'Player not found' });
  }

  if (!location) {
    return res.status(404).json({ success: false, error: 'Location not found' });
  }

  const transaction = {
    id: `txn_${Date.now()}`,
    timestamp: new Date().toISOString(),
    locationId: locationId,
    type: 'teleport',
    reason: reason
  };

  database.transactions.push(transaction);

  res.json({
    success: true,
    message: `Spieler zu ${location.name} teleportiert`,
    data: {
      playerId: playerId,
      location: location,
      transaction: transaction
    }
  });
});

// Fahrzeug spawnen
app.post('/api/players/:id/vehicle/spawn', validateApiKey, (req, res) => {
  const { vehicleId, reason } = req.body;
  const playerId = parseInt(req.params.id);
  const player = database.players.find(p => p.id === playerId);
  const vehicle = database.vehicles.find(v => v.id === vehicleId);

  if (!player) {
    return res.status(404).json({ success: false, error: 'Player not found' });
  }

  if (!vehicle) {
    return res.status(404).json({ success: false, error: 'Vehicle not found' });
  }

  const transaction = {
    id: `txn_${Date.now()}`,
    timestamp: new Date().toISOString(),
    vehicleId: vehicleId,
    type: 'vehicle_spawn',
    reason: reason
  };

  database.transactions.push(transaction);

  res.json({
    success: true,
    message: `${vehicle.name} gespawnt`,
    data: {
      playerId: playerId,
      vehicle: vehicle,
      transaction: transaction
    }
  });
});

// Statistiken
app.get('/api/stats', validateApiKey, (req, res) => {
  res.json({
    success: true,
    data: {
      totalPlayers: database.players.length,
      onlinePlayers: database.players.filter(p => p.status === 'online').length,
      totalItems: database.items.length,
      totalLocations: database.locations.length,
      totalVehicles: database.vehicles.length,
      totalTransactions: database.transactions.length,
      totalActions: database.transactions.length
    }
  });
});

// Server starten
app.listen(PORT, () => {
  console.log('');
  console.log('🚀 OneState Backend Server läuft auf Port ' + PORT);
  console.log('📡 API verfügbar unter http://localhost:' + PORT + '/api');
  console.log('💚 Health Check: http://localhost:' + PORT + '/api/health');
  console.log('');
});
