const axios = require('axios');

const getCountriesData = async (externalAPI) => {
    try {
            const response = await axios.get(externalAPI);
            const data = response.data;
            const countriesList = data.map((country) => {
                return {
                    name: country.name,
                    capital: country?.capital || null,
                    region: country.region,
                    population: country.population,
                    currency_code: country.currencies?.[0]?.code || null,
                    flag: country.flag
                }
            });
            return countriesList;
            // console.log(countriesList);
        } catch (err) {
            throw new Error('Failed to fetch data successfully');
        }
}

module.exports = getCountriesData;