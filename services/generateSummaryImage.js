const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

module.exports = async function generateSummaryImage(countries) {
  try {
    const total = countries.length;
    const top5 = [...countries]
      .filter(c => typeof c.estimated_gdp === 'number' && !isNaN(c.estimated_gdp))
      .sort((a, b) => b.estimated_gdp - a.estimated_gdp)
      .slice(0, 5);

    const lastRefreshedAt = new Date().toISOString();

    const summaryLines = [
      `Countries Summary`,
      `---------------------------`,
      `Total Countries: ${total}`,
      `Last Refreshed: ${lastRefreshedAt}`,
      ``,
      `Top 5 by Estimated GDP:`,
      ...top5.map((c, i) => `${i + 1}. ${c.name} (${c.currency_code || 'N/A'}) - ${c.estimated_gdp.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
    ];

    const svgImage = `
      <svg width="800" height="${100 + summaryLines.length * 30}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#0f172a"/>
        ${summaryLines.map((line, i) => `
          <text x="40" y="${60 + i * 30}" font-size="18" fill="#f8fafc" font-family="Arial">
            ${line}
          </text>
        `).join('')}
      </svg>
    `;

    const cacheDir = path.join(process.cwd(), 'cache');
    if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir);

    await sharp(Buffer.from(svgImage), { density: 300 })
      .png()
      .toFile(path.join(cacheDir, 'summary.png'));

    console.log('Summary image generated at cache/summary.png');

  } catch (error) {
    console.error('Error generating summary image:', error.message);
  }
};
