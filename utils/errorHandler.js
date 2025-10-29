const handleExternalAPIError = (res, apiName) => {
    return res.status(503).json({
        error: "External data source unavailable",
        details: `Could not fetch data from ${apiName}`,
    });
}

const handleServerError = (res, err) => {
    return res.status(500).json({
        error: "Internal server error",
        details: err.message,
    });
}

module.exports = {
    handleExternalAPIError,
    handleServerError
}