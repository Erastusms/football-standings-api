const express = require('express');
const router = express.Router();
const standingsController = require('../controllers/standings.controller');

// Health check
router.get('/health', standingsController.healthCheck.bind(standingsController));

// Get supported leagues
router.get('/leagues', standingsController.getLeagues.bind(standingsController));

// Get standings for any league (main endpoint)
router.get('/:leagueCode', standingsController.getStandings.bind(standingsController));

// Combined standings (must be before /:leagueCode to avoid conflict)
router.post('/combined', standingsController.getCombinedStandings.bind(standingsController));

// Clear cache for specific league
router.delete('/:leagueCode/cache', standingsController.clearCache.bind(standingsController));

module.exports = router;