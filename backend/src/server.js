require("dotenv").config();

const app = require("./app");
const { prisma } = require("./services/prismaClient");

const PORT = process.env.PORT || 4000;

const server = app.listen(PORT, () => {
    console.log(`Quiz API listening on port ${PORT}`);
});

const shutdown = async (signal) => {
    console.log(`Received ${signal}. Gracefully shutting down...`);
    server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
    });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
