require('dotenv').config();
const app = require('./app');
const pool = require('./config/database');

const PORT = process.env.PORT || 3000;

// Test database connection before starting server
const startServer = async () => {
    try {
        // Test database connection
        const client = await pool.connect();
        console.log('✅ Database connection successful');
        client.release();

        // Start server
        app.listen(PORT, () => {
            console.log(`
╔════════════════════════════════════════╗
║   🚀 Football Standings API Server    ║
╠════════════════════════════════════════╣
║   Environment: ${process.env.NODE_ENV || 'development'}              ║
║   Port: ${PORT}                           ║
║   Status: Running                      ║
╚════════════════════════════════════════╝

📖 API Documentation:
   • Health Check:       GET    /api/health
   • Leagues List:       GET    /api/leagues
   • Single League:      GET    /api/standings/:leagueCode
   • Combined Leagues:   POST   /api/standings/combined ⭐ NEW
   • Clear Cache:        DELETE /api/standings/:leagueCode/cache

💡 Single League Examples:
   • http://localhost:${PORT}/api/standings/ita.1       (Serie A)
   • http://localhost:${PORT}/api/standings/fra.1       (Ligue 1)
   • http://localhost:${PORT}/api/standings/eng.1       (Premier League)
   • http://localhost:${PORT}/api/standings/esp.1       (La Liga)
   • http://localhost:${PORT}/api/standings/ger.1       (Bundesliga)

🎯 Combined Leagues Example:
   POST http://localhost:${PORT}/api/standings/combined
   Body: {
     "leagues": ["ita.1", "ger.1", "fra.1"],
     "showTeamsPerLeague": 5,
     "season": "2025"
   }
      `);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('🛑 SIGTERM signal received: closing HTTP server');
    await pool.end();
    process.exit(0);
});

process.on('SIGINT', async () => {
    console.log('🛑 SIGINT signal received: closing HTTP server');
    await pool.end();
    process.exit(0);
});

// Start the server
startServer();