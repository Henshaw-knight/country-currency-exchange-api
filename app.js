const axios = require('axios');
const cors = require('cors');
const dotenv = require('dotenv');
const express = require('express');
const fs = require('fs');
const path =require('path');
const mysql = require('mysql2/promise');
const getCountriesData = require('./services/getCountriesData');
const getExchangeRates = require('./services/getExchangeRates');
const { handleExternalAPIError, handleServerError } = require('./utils/errorHandler');
const generateSummaryImage = require('./services/generateSummaryImage');

dotenv.config();

const app = express();

app.use(express.json());
app.use(cors());


const countriesAPI = 'https://restcountries.com/v2/all?fields=name,capital,region,population,flag,currencies';
const exchangeRateAPI = 'https://open.er-api.com/v6/latest/USD';

const pool = mysql.createPool({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
});

// Create table if not exists
(async () => {
    let conn;
    try {
        conn = await pool.getConnection();
        await conn.query(`
            CREATE TABLE IF NOT EXISTS countries (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) UNIQUE,
                capital VARCHAR(100),
                region VARCHAR(100),
                population BIGINT,
                currency_code VARCHAR(50),
                exchange_rate DECIMAL(10,4),
                estimated_gdp DECIMAL(15,2),
                flag_url VARCHAR(255),
                last_refreshed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
        console.log("Table 'countries' checked/created successfully");
    } catch (error) {
        console.error("Error creating table: ", error.message);
    } finally {
        if (conn) conn.release();
    }
})();


app.post('/countries/refresh', async (req, res) => {
    try {
        const countriesList = await getCountriesData(countriesAPI);
        // console.log(countriesList);
        const exchangeRateData = await getExchangeRates(exchangeRateAPI);
        // console.log(exchangeRateData);
        
        for (let country of countriesList) {
            const randomFactor = Math.random() * (2000 - 1000) + 1000;
            const countryExchangeRate = exchangeRateData[country.currency_code];
            console.log(countryExchangeRate);
            const estimatedGDP = countryExchangeRate ? (country.population * randomFactor) / countryExchangeRate : 0
            country.exchange_rate = countryExchangeRate;
            country.estimated_gdp = estimatedGDP;

            const query = `
                INSERT INTO countries (name, capital, region, population, currency_code, exchange_rate, estimated_gdp, flag_url, last_refreshed_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
                ON DUPLICATE KEY UPDATE
                    capital = VALUES(capital),
                    region = VALUES(region),
                    population = VALUES(population),
                    currency_code = VALUES(currency_code),
                    exchange_rate = VALUES(exchange_rate),
                    estimated_gdp = VALUES(estimated_gdp),
                    flag_url = VALUES(flag_url),
                    last_refreshed_at = NOW();    
            `;

            await pool.query(query, [
                country.name, country.capital, country.region, country.population, country.currency_code,
                country.exchange_rate, country.estimated_gdp, country.flag]
            );
        }

        const [rows] = await pool.query('SELECT * FROM countries');
        // console.log("Countries data refreshed and stored in MySQL.");
        await generateSummaryImage(rows);
        res.status(200).json({
            status: 'success',
            message: 'Countries data refreshed successfully'
        });

    } catch (err) {
        console.error(err.message);
        
        if (err.message.includes("REST Countries API")) {
            return handleExternalAPIError(res, "REST Countries API");
        }

        if (err.message.includes("Exchange Rate API")) {
            return handleExternalAPIError(res, "Exchange Rate API");
        }

        return handleServerError(res, err);
    }
});

app.get('/countries', async (req, res) => {
    try {
        const queries = req.query;
        let sql = 'SELECT * FROM countries';
        const conditions = [];
        const values = [];

        const fieldMap = {
            currency: 'currency_code',
            gdp: 'estimated_gdp'
        }

        const { sort, ...filters } = queries;

        for (const [key, value] of Object.entries(filters)) {            
            const dbField = fieldMap[key] || key;
            conditions.push(`${dbField} = ?`);
            values.push(value);
        }        

        if (conditions.length > 0) {
            sql += ' WHERE ' + conditions.join(' AND ');
        }

        if (sort) {
            const [field, order] = queries.sort.split('_');
            const dbSortField = fieldMap[field] || field;
            const allowedFields = ['estimated_gdp', 'name', 'region', 'population'];
            const dbField = allowedFields.includes(dbSortField) ? dbSortField : 'name';
            const sortOrder = order?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
            sql += ` ORDER BY ${dbField} ${sortOrder}`;

        }
        const [rows] = await pool.query(sql, values);
        res.status(200).json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ status: 'error', message: 'Database error' });

    }
    
});

app.get('/countries/image', (req, res) => {
  const imagePath = path.join(__dirname, 'cache', 'summary.png');
  if (!fs.existsSync(imagePath)) {
    return res.status(404).json({ error: 'Summary image not found' });
  }
  res.sendFile(imagePath);
});

app.get('/countries/:name', async(req, res) => {
    const countryName = req.params.name;
    try {
        // console.log(countryName);

        const sql = 'SELECT * FROM countries WHERE name = ?';
        const [rows] = await pool.query(sql, [countryName]);
        if (rows.length === 0) {
            return res.status(404).json({ status: 'error', message: 'Country not found' });
        }
        res.status(200).json(rows[0]);
    } catch (error) {
        console.error(err);
        res.status(500).json({ status: 'error', message: `Database error, unable to retrieve country ${countryName}`});
    }
});


app.delete('/countries/:name', async(req, res) => {
    const countryName = req.params.name;
    try {
        // console.log(countryName);
        const sql = 'DELETE FROM countries WHERE name = ?';
        const [row] = await pool.query(sql, [countryName]);
        // console.log(row);
        if (row.affectedRows === 0) {
            return res.status(404).json({ status: 'error', message: 'Country not found' });
        }
        res.status(204).end();
    } catch (error) {
        console.error(err);
        res.status(500).json({ status: 'error', message: `Database error, unable to delete country ${countryName}`});
    }
});

app.get('/status', async (req, res) => {
    try {
        const sql = 'SELECT * FROM countries';
        const [result] = await pool.query('SELECT COUNT(*) AS total_countries, MAX(last_refreshed_at) AS last_refreshed_at FROM countries');
        const { total_countries, last_refreshed_at } = result[0];
        res.status(200).json({
            total_countries,
            last_refreshed_at
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({status: 'error', message: `Database error`})
    }
});



const PORT = process.env.PORT || 5000;

app.listen(PORT, (err) => {
    if (err) {
        console.error(`Application error: `, err);
    }
    console.log(`Server running on port ${PORT}`);
});