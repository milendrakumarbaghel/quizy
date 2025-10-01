const { calculateScore, QUESTION_TYPES } = require("../src/services/quizService");

describe("calculateScore", () => {
    const now = new Date();
    const sampleQuestions = [
        {
            id: "q1",
            text: "What is 2 + 2?",
            type: QUESTION_TYPES.SINGLE_CHOICE,
            options: [
                { id: "o1", text: "3", isCorrect: false, createdAt: now },
                { id: "o2", text: "4", isCorrect: true, createdAt: now },
            ],
            correctOptionId: "o2",
        },
        {
            id: "q2",
            text: "Select the primary colors.",
            type: QUESTION_TYPES.MULTIPLE_CHOICE,
            options: [
                { id: "o3", text: "Red", isCorrect: true, createdAt: now },
                { id: "o4", text: "Blue", isCorrect: true, createdAt: now },
                { id: "o5", text: "Green", isCorrect: false, createdAt: now },
                { id: "o6", text: "Yellow", isCorrect: true, createdAt: now },
            ],
        },
        {
            id: "q3",
            text: "Name the process plants use to make food.",
            type: QUESTION_TYPES.TEXT,
            options: [],
            correctTextAnswer: "photosynthesis",
        },
    ];

    it("scores single, multiple, and text questions correctly", () => {
        const answers = [
            { questionId: "q1", optionIds: ["o2"] },
            { questionId: "q2", optionIds: ["o3", "o4", "o6"] },
            { questionId: "q3", textAnswer: "Photosynthesis" },
        ];

        const result = calculateScore(sampleQuestions, answers);

        expect(result.score).toBe(3);
        expect(result.total).toBe(3);
        expect(result.breakdown).toEqual([
            expect.objectContaining({
                questionId: "q1",
                isCorrect: true,
                selectedOptionIds: ["o2"],
                correctOptionIds: ["o2"],
                selectedOptionText: "4",
                correctOptionText: "4",
            }),
            expect.objectContaining({
                questionId: "q2",
                isCorrect: true,
                selectedOptionIds: expect.arrayContaining(["o3", "o4", "o6"]),
                correctOptionIds: expect.arrayContaining(["o3", "o4", "o6"]),
                correctOptionText: expect.stringContaining("Red"),
            }),
            expect.objectContaining({
                questionId: "q3",
                isCorrect: true,
                textAnswer: "Photosynthesis",
                correctTextAnswer: "photosynthesis",
                selectedOptionText: "Photosynthesis",
                correctOptionText: "photosynthesis",
            }),
        ]);
    });

    it("marks incorrect selections and text answers", () => {
        const answers = [
            { questionId: "q1", optionIds: ["o1"] },
            { questionId: "q2", optionIds: ["o3", "o5"] },
            { questionId: "q3", textAnswer: "respiration" },
        ];

        const result = calculateScore(sampleQuestions, answers);

        expect(result.score).toBe(0);
        expect(result.breakdown).toEqual([
            expect.objectContaining({
                questionId: "q1",
                isCorrect: false,
                selectedOptionIds: ["o1"],
                correctOptionIds: ["o2"],
                selectedOptionText: "3",
                correctOptionText: "4",
            }),
            expect.objectContaining({
                questionId: "q2",
                isCorrect: false,
                selectedOptionIds: ["o3", "o5"],
                correctOptionIds: expect.arrayContaining(["o3", "o4", "o6"]),
                selectedOptionText: "Red, Green",
            }),
            expect.objectContaining({
                questionId: "q3",
                isCorrect: false,
                textAnswer: "respiration",
                correctTextAnswer: "photosynthesis",
                selectedOptionText: "respiration",
            }),
        ]);
    });
});
