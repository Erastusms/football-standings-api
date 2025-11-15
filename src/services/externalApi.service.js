const axios = require('axios');
const AppError = require('../utils/AppError');
require('dotenv').config();

class ExternalApiService {
    constructor() {
        this.baseUrl = process.env.EXTERNAL_API_URL;
        this.timeout = 10000;
    }

    /**
     * Fetch standings from external API
     * @param {string} leagueCode - League code (e.g., 'ita.1', 'fra.1')
     * @param {string} season - Season year (e.g., '2025')
     * @param {string} sort - Sort order ('asc' or 'desc')
     * @returns {Promise<Object>} - Standings data
     */
    async fetchStandings(leagueCode, season = '2025', sort = 'asc') {
        const url = `${this.baseUrl}/leagues/${leagueCode}/standings`;
        const params = { season, sort };

        console.log(`🔄 Fetching data from external API: ${url}`);

        try {
            const response = await axios.get(url, {
                params,
                timeout: this.timeout,
                headers: {
                    'Accept': 'application/json',
                    'User-Agent': 'Football-Standings-API/1.0'
                }
            });

            if (!response.data || !response.data.status) {
                throw AppError.internal('Invalid response from external API');
            }

            console.log(`✅ Successfully fetched data for ${leagueCode}`);
            return response.data;
        } catch (error) {
            console.error(`❌ Error fetching from external API:`, error.message);

            if (error.response) {
                throw AppError.badRequest(
                    `External API error: ${error.response.status} - ${error.response.statusText}`
                );
            } else if (error.request) {
                throw AppError.internal('No response from external API');
            } else {
                throw AppError.internal(`Request error: ${error.message}`);
            }
        }
    }

    /**
     * Get available league codes
     * @returns {Array<Object>} - List of supported leagues
     */
    getSupportedLeagues() {
        return [
            { code: 'ita.1', name: 'Serie A', country: 'Italy' },
            { code: 'fra.1', name: 'Ligue 1', country: 'France' },
            { code: 'eng.1', name: 'Premier League', country: 'England' },
            { code: 'esp.1', name: 'La Liga', country: 'Spain' },
            { code: 'ger.1', name: 'Bundesliga', country: 'Germany' }
        ];
    }
}

module.exports = new ExternalApiService();