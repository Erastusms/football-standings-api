const pool = require('../config/database');

const createTables = async () => {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // Create leagues table
        await client.query(`
      CREATE TABLE IF NOT EXISTS leagues (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        abbreviation VARCHAR(100),
        season VARCHAR(20),
        season_display VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

        // Create standings table
        await client.query(`
      CREATE TABLE IF NOT EXISTS standings (
        id SERIAL PRIMARY KEY,
        league_id INTEGER REFERENCES leagues(id) ON DELETE CASCADE,
        team_id VARCHAR(50) NOT NULL,
        team_name VARCHAR(255) NOT NULL,
        team_display_name VARCHAR(255),
        team_abbreviation VARCHAR(50),
        team_logo_url TEXT,
        rank INTEGER NOT NULL,
        games_played INTEGER DEFAULT 0,
        wins INTEGER DEFAULT 0,
        draws INTEGER DEFAULT 0,
        losses INTEGER DEFAULT 0,
        goals_for INTEGER DEFAULT 0,
        goals_against INTEGER DEFAULT 0,
        goal_difference INTEGER DEFAULT 0,
        points INTEGER DEFAULT 0,
        note_color VARCHAR(50),
        note_description TEXT,
        form VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(league_id, team_id)
      )
    `);

        // Create cache metadata table
        await client.query(`
      CREATE TABLE IF NOT EXISTS cache_metadata (
        id SERIAL PRIMARY KEY,
        league_code VARCHAR(50) UNIQUE NOT NULL,
        season VARCHAR(20) NOT NULL,
        last_fetched TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        cache_duration_hours INTEGER DEFAULT 24
      )
    `);

        // Create indexes for better performance
        await client.query(`
      CREATE INDEX IF NOT EXISTS idx_standings_league_id ON standings(league_id);
      CREATE INDEX IF NOT EXISTS idx_standings_rank ON standings(rank);
      CREATE INDEX IF NOT EXISTS idx_cache_league_code ON cache_metadata(league_code);
    `);

        await client.query('COMMIT');
        console.log('✅ Database tables created successfully');
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Error creating tables:', error);
        throw error;
    } finally {
        client.release();
    }
};

// Run migration
createTables()
    .then(() => {
        console.log('Migration completed');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Migration failed:', error);
        process.exit(1);
    });