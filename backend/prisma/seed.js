const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const quizSeed = {
    title: "General Knowledge Quiz",
    description: "A quick five-question general knowledge challenge.",
    questions: [
        {
            order: 1,
            text: "What is the capital city of France?",
            type: "SINGLE_CHOICE",
            options: [
                { text: "Berlin" },
                { text: "Madrid" },
                { text: "Paris", isCorrect: true },
                { text: "Rome" },
            ],
        },
        {
            order: 2,
            text: "Which planet is known as the Red Planet?",
            type: "SINGLE_CHOICE",
            options: [
                { text: "Earth" },
                { text: "Mars", isCorrect: true },
                { text: "Jupiter" },
                { text: "Venus" },
            ],
        },
        {
            order: 3,
            text: "Who painted the Mona Lisa?",
            type: "SINGLE_CHOICE",
            options: [
                { text: "Leonardo da Vinci", isCorrect: true },
                { text: "Vincent van Gogh" },
                { text: "Pablo Picasso" },
                { text: "Claude Monet" },
            ],
        },
        {
            order: 4,
            text: "Who wrote the play 'Romeo and Juliet'?",
            type: "SINGLE_CHOICE",
            options: [
                { text: "William Shakespeare", isCorrect: true },
                { text: "Charles Dickens" },
                { text: "Jane Austen" },
                { text: "Mark Twain" },
            ],
        },
        {
            order: 5,
            text: "Which gas do plants absorb from the atmosphere?",
            type: "SINGLE_CHOICE",
            options: [
                { text: "Oxygen" },
                { text: "Carbon dioxide", isCorrect: true },
                { text: "Hydrogen" },
                { text: "Nitrogen" },
            ],
        },
    ],
};

async function main() {
    await prisma.option.deleteMany();
    await prisma.question.deleteMany();
    await prisma.quiz.deleteMany();

    const quiz = await prisma.quiz.create({
        data: {
            id: "general-knowledge",
            title: quizSeed.title,
            description: quizSeed.description,
        },
    });

    for (const questionSeed of quizSeed.questions) {
        const createdQuestion = await prisma.question.create({
            data: {
                text: questionSeed.text,
                order: questionSeed.order,
                type: questionSeed.type,
                quizId: quiz.id,
                correctTextAnswer: questionSeed.correctTextAnswer ?? null,
                options:
                    questionSeed.type === "TEXT"
                        ? undefined
                        : {
                            create: questionSeed.options.map((optionSeed) => ({
                                text: optionSeed.text,
                                isCorrect: optionSeed.isCorrect === true,
                            })),
                        },
            },
            include: { options: true },
        });

        if (createdQuestion.type === "TEXT") {
            if (!createdQuestion.correctTextAnswer) {
                throw new Error(`Text question missing correct answer: ${questionSeed.text}`);
            }
            continue;
        }

        const correctOptions = createdQuestion.options.filter((option) => option.isCorrect);

        if (correctOptions.length === 0) {
            throw new Error(`No correct option defined for question: ${questionSeed.text}`);
        }

        if (createdQuestion.type === "SINGLE_CHOICE" && correctOptions.length !== 1) {
            throw new Error(`Single choice question must have exactly one correct option: ${questionSeed.text}`);
        }

        if (createdQuestion.type === "SINGLE_CHOICE") {
            await prisma.question.update({
                where: { id: createdQuestion.id },
                data: { correctOptionId: correctOptions[0].id },
            });
        }
    }

    console.log("Database seeded successfully.");
}

main()
    .catch((error) => {
        console.error("Seed failed", error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
