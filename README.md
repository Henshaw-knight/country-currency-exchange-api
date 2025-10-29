Absolutely! Here’s a comprehensive **README** tailored for your Country Currency & Exchange API project. You can drop this in the root of your project as `README.md`:

---

# Country Currency & Exchange API

A RESTful API that fetches country data from external APIs, stores it in a MySQL database, and provides CRUD operations, including exchange rates, estimated GDP, and a summary image.

---

## 🌐 Features

* Fetch country data from [REST Countries API](https://restcountries.com/v2/all?fields=name,capital,region,population,flag,currencies)
* Fetch exchange rates from [Open Exchange Rates API](https://open.er-api.com/v6/latest/USD)
* Compute `estimated_gdp = population × random(1000–2000) ÷ exchange_rate`
* Store and update country data in MySQL
* Endpoints:

| Method | Endpoint             | Description                                                                           |
| ------ | -------------------- | ------------------------------------------------------------------------------------- |
| POST   | `/countries/refresh` | Fetches all countries and exchange rates, stores in database, generates summary image |
| GET    | `/countries`         | Retrieve all countries (supports filters and sorting)                                 |
| GET    | `/countries/:name`   | Get a single country by name                                                          |
| DELETE | `/countries/:name`   | Delete a country record                                                               |
| GET    | `/status`            | Get total countries and last refresh timestamp                                        |
| GET    | `/countries/image`   | Serve a summary image of total countries and top 5 estimated GDP                      |

---

## 🛠️ Tech Stack

* Node.js & Express.js
* MySQL (via `mysql2/promise`)
* Axios for API calls
* Sharp for image generation
* dotenv for environment configuration

---

## 📦 Installation

1. Clone the repository:

```bash
git clone git@github.com/Henshaw-knight/country-currency-exchange-api
cd country-currency-exchange-api
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the root:

```
PORT=5000
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=yourpassword
MYSQL_DATABASE=countries_exchange_db
```

4. Ensure MySQL server is running and accessible.

---

## 🚀 Running the API

Start the server:

```bash
npm start
```

The server will run on `http://localhost:5000` (or your configured `PORT`).

---

## 📌 Endpoints Details

### 1. **POST `/countries/refresh`**

Fetches data from external APIs, computes `estimated_gdp`, stores in DB, and generates `cache/summary.png`.

**Response**:

```json
{
  "status": "success",
  "message": "Countries data refreshed successfully"
}
```

---

### 2. **GET `/countries`**

Get all countries. Supports query parameters:

* `region` → Filter by region
* `currency` → Filter by currency code
* `sort` → Sorting, e.g., `gdp_desc` or `name_asc`

**Example**: `/countries?region=Africa&sort=gdp_desc`

---

### 3. **GET `/countries/:name`**

Get a single country by name.

**404 Response**:

```json
{
  "status": "error",
  "message": "Country not found"
}
```

---

### 4. **DELETE `/countries/:name`**

Deletes a country record by name.

**204 No Content** on success.

---

### 5. **GET `/status`**

Get the total countries in DB and last refresh timestamp.

**Response**:

```json
{
  "total_countries": 250,
  "last_refreshed_at": "2025-10-22T18:00:00Z"
}
```

---

### 6. **GET `/countries/image`**

Returns the cached summary image (`cache/summary.png`) showing:

* Total number of countries
* Top 5 countries by estimated GDP
* Last refreshed timestamp

**404 Response**:

```json
{
  "error": "Summary image not found"
}
```

---

## 💾 Database Schema

```sql
CREATE TABLE countries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  capital VARCHAR(100),
  region VARCHAR(100),
  population BIGINT NOT NULL,
  currency_code VARCHAR(50) NOT NULL,
  exchange_rate DECIMAL(10,4),
  estimated_gdp DECIMAL(15,2),
  flag_url VARCHAR(255),
  last_refreshed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

---

## ⚡ Notes

* Only updates DB on `/countries/refresh` call.
* If a country has no currency or exchange rate, `exchange_rate` and `estimated_gdp` are set to `null` or `0`.
* Validation rules: `name`, `population`, `currency_code` are required. Returns `400 Bad Request` for invalid data.
* Summary image is generated using **Sharp** in the `cache/` folder.

---

## 🔧 Development Tips

* Use `process.cwd()` for file paths to avoid relative path issues.
* Always check for `typeof estimated_gdp === 'number'` before using `.toFixed()`.
* Handle external API errors gracefully with 503 status.

---

