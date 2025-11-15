const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const standingsRoutes = require('./routes/standings.routes');
const standingsController = require('./controllers/standings.controller');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const responseHelper = require('./utils/response.helper');

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: process.env.NODE_ENV === 'production'
        ? process.env.ALLOWED_ORIGINS?.split(',')
        : '*',
    methods: ['GET', 'POST', 'DELETE'],
    credentials: true
}));

// Logging middleware
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root endpoint
app.get('/', (req, res) => {
    return responseHelper.success(res, 'Welcome to Football Standings API', {
        version: '1.0.0',
        endpoints: {
            health: 'GET /api/health',
            leagues: 'GET /api/leagues',
            standings: 'GET /api/standings/:leagueCode?season=2025&refresh=false',
            combinedStandings: 'POST /api/standings/combined',
            clearCache: 'DELETE /api/standings/:leagueCode/cache'
        },
        examples: {
            getSingleLeague: {
                serieA: '/api/standings/ita.1',
                ligue1: '/api/standings/fra.1',
                premierLeague: '/api/standings/eng.1',
                laLiga: '/api/standings/esp.1',
                bundesliga: '/api/standings/ger.1'
            },
            getCombinedLeagues: {
                endpoint: 'POST /api/standings/combined',
                body: {
                    leagues: ['ita.1', 'ger.1', 'fra.1'],
                    showTeamsPerLeague: 5,
                    season: '2025',
                    refresh: false
                }
            }
        },
        supportedLeagues: [
            { code: 'ita.1', name: 'Serie A' },
            { code: 'fra.1', name: 'Ligue 1' },
            { code: 'eng.1', name: 'Premier League' },
            { code: 'esp.1', name: 'La Liga' },
            { code: 'ger.1', name: 'Bundesliga' }
        ]
    });
});

// API Routes
app.get('/api/health', standingsController.healthCheck);
app.get('/api/leagues', standingsController.getLeagues);
app.use('/api/standings', standingsRoutes);

// 404 handler (must be after all routes)
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;