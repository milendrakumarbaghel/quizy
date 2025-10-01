const express = require("express");
const cors = require("cors");

const quizRouter = require("./routes/quizRoutes");
const { notFoundHandler, errorHandler } = require("./middlewares/errorHandlers");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
});

app.use("/api/quizzes", quizRouter);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
