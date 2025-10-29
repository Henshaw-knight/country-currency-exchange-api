const axios = require('axios');

const getExchangeRate = async (externalAPI) => {
     try {
            const exchangeRates = await axios.get(externalAPI);
            const exchangeRateData = exchangeRates.data.rates;
            return exchangeRateData;
        } catch (err) {
            throw new Error('Failed to fetch exchange rates successfully');
        }
};

module.exports = getExchangeRate;