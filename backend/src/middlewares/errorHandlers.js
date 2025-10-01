const AppError = require("../utils/AppError");

const notFoundHandler = (_req, res, _next) => {
    res.status(404).json({ message: "Route not found" });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
    const statusCode = err instanceof AppError && err.statusCode ? err.statusCode : 500;
    const message =
        err instanceof AppError ? err.message : "Something went wrong. Please try again later.";

    if (statusCode === 500) {
        console.error(err);
    }

    res.status(statusCode).json({ message });
};

module.exports = { notFoundHandler, errorHandler };
