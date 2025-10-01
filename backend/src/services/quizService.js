const AppError = require("../utils/AppError");
const { prisma } = require("./prismaClient");

const QUESTION_TYPES = {
    SINGLE_CHOICE: "SINGLE_CHOICE",
    MULTIPLE_CHOICE: "MULTIPLE_CHOICE",
    TEXT: "TEXT",
};

const sanitizeQuestion = (question) => {
    const base = {
        id: question.id,
        text: question.text,
        order: question.order,
        type: question.type,
    };

    if (question.type === QUESTION_TYPES.TEXT) {
        return { ...base, options: [] };
    }

    const options = question.options
        .slice()
        .sort((a, b) => {
            const aTime = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
            const bTime = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
            if (aTime !== bTime) {
                return aTime - bTime;
            }
            return a.text.localeCompare(b.text);
        })
        .map((option) => ({ id: option.id, text: option.text }));

    return { ...base, options };
};

const normalizeAnswer = (answer) => {
    if (!answer || typeof answer !== "object") {
        return null;
    }

    const optionIds = [];

    if (Array.isArray(answer.optionIds)) {
        for (const id of answer.optionIds) {
            if (typeof id === "string" && id.trim()) {
                optionIds.push(id.trim());
            }
        }
    } else if (typeof answer.optionId === "string" && answer.optionId.trim()) {
        optionIds.push(answer.optionId.trim());
    }

    const textAnswer = typeof answer.textAnswer === "string" ? answer.textAnswer.trim() : null;

    return {
        questionId: answer.questionId,
        optionIds,
        textAnswer,
    };
};

const calculateScore = (questions, answers) => {
    const answerMap = new Map(
        answers
            .map((answer) => {
                const normalized = normalizeAnswer(answer);
                if (!normalized || typeof normalized.questionId !== "string") {
                    return null;
                }
                return [normalized.questionId, normalized];
            })
            .filter(Boolean)
    );

    let score = 0;
    const breakdown = questions.map((question) => {
        const userAnswer = answerMap.get(question.id) || { optionIds: [], textAnswer: null };
        let isCorrect = false;
        let correctOptionIds = [];

        let correctOptionText = null;
        let selectedOptionText = null;

        if (question.type === QUESTION_TYPES.TEXT) {
            const expected = (question.correctTextAnswer || "").trim();
            const received = (userAnswer.textAnswer || "").trim();
            isCorrect = Boolean(expected) && expected.localeCompare(received, undefined, { sensitivity: "accent" }) === 0;
            correctOptionText = expected || null;
            selectedOptionText = received || null;
        } else {
            const correctOptions = question.options.filter((option) => option.isCorrect === true);
            correctOptionIds = correctOptions.map((option) => option.id);
            correctOptionText = correctOptions.map((option) => option.text).join(", ") || null;

            if (question.type === QUESTION_TYPES.SINGLE_CHOICE) {
                const selected = userAnswer.optionIds[0] || null;
                const correctOptionId =
                    question.correctOptionId ||
                    (correctOptions.length === 1 ? correctOptions[0].id : null);
                isCorrect = Boolean(selected && correctOptionId) && selected === correctOptionId;
            } else if (question.type === QUESTION_TYPES.MULTIPLE_CHOICE) {
                const selectedSet = new Set(userAnswer.optionIds);
                const correctSet = new Set(correctOptionIds);
                if (correctSet.size > 0 && selectedSet.size === correctSet.size) {
                    isCorrect = [...correctSet].every((id) => selectedSet.has(id));
                }
            }
        }

        if (isCorrect) {
            score += 1;
        }

        const selectedOptions = question.options.filter((option) => userAnswer.optionIds.includes(option.id));
        if (question.type !== QUESTION_TYPES.TEXT) {
            selectedOptionText = selectedOptions.map((option) => option.text).join(", ") || null;
        }

        return {
            questionId: question.id,
            questionText: question.text,
            type: question.type,
            selectedOptionIds: userAnswer.optionIds,
            selectedOptionText,
            textAnswer: question.type === QUESTION_TYPES.TEXT ? userAnswer.textAnswer : null,
            correctOptionIds,
            correctTextAnswer: question.type === QUESTION_TYPES.TEXT ? question.correctTextAnswer : null,
            correctOptionText,
            isCorrect,
        };
    });

    return { score, total: questions.length, breakdown };
};

const getQuizQuestions = async (quizId) => {
    const quiz = await prisma.quiz.findUnique({
        where: { id: quizId },
        include: {
            questions: {
                orderBy: { order: "asc" },
                include: { options: true },
            },
        },
    });

    if (!quiz) {
        throw new AppError("Quiz not found", 404);
    }

    return {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        questions: quiz.questions.map(sanitizeQuestion),
    };
};

const listQuizzes = async () => {
    const quizzes = await prisma.quiz.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            _count: { select: { questions: true } },
        },
    });

    return quizzes.map((quiz) => ({
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        questionCount: quiz._count.questions,
        createdAt: quiz.createdAt,
        updatedAt: quiz.updatedAt,
    }));
};

const createQuiz = async (payload) => {
    if (!payload || typeof payload !== "object") {
        throw new AppError("Request body is required", 400);
    }

    const title = typeof payload.title === "string" ? payload.title.trim() : "";
    const description = typeof payload.description === "string" ? payload.description.trim() : null;

    if (!title) {
        throw new AppError("Quiz title is required", 400);
    }

    const quiz = await prisma.quiz.create({
        data: {
            title,
            description,
        },
    });

    return quiz;
};

const deleteQuiz = async (quizId) => {
    if (typeof quizId !== "string" || !quizId.trim()) {
        throw new AppError("Quiz id is required", 400);
    }

    const quiz = await prisma.quiz.findUnique({
        where: { id: quizId },
        include: { _count: { select: { questions: true } } },
    });

    if (!quiz) {
        throw new AppError("Quiz not found", 404);
    }

    await prisma.$transaction([
        prisma.option.deleteMany({ where: { question: { quizId } } }),
        prisma.question.deleteMany({ where: { quizId } }),
        prisma.quiz.delete({ where: { id: quizId } }),
    ]);

    return {
        id: quiz.id,
        title: quiz.title,
        removedQuestions: quiz._count.questions,
    };
};

const validateQuestionPayload = (payload) => {
    if (!payload || typeof payload !== "object") {
        throw new AppError("Question payload is required", 400);
    }

    const text = typeof payload.text === "string" ? payload.text.trim() : "";
    if (!text) {
        throw new AppError("Question text is required", 400);
    }
    if (text.length > 500) {
        throw new AppError("Question text must be 500 characters or fewer", 400);
    }

    const type = Object.values(QUESTION_TYPES).includes(payload.type)
        ? payload.type
        : QUESTION_TYPES.SINGLE_CHOICE;

    const base = {
        text,
        type,
    };

    if (type === QUESTION_TYPES.TEXT) {
        const correctTextAnswer = typeof payload.correctTextAnswer === "string" ? payload.correctTextAnswer.trim() : "";
        if (!correctTextAnswer) {
            throw new AppError("Text questions require a correctTextAnswer", 400);
        }
        if (correctTextAnswer.length > 300) {
            throw new AppError("Text answers must be at most 300 characters", 400);
        }

        return {
            ...base,
            correctTextAnswer,
            options: [],
        };
    }

    if (!Array.isArray(payload.options) || payload.options.length < 2) {
        throw new AppError("Choice questions require at least two options", 400);
    }

    const options = payload.options.map((option, index) => {
        const optionText = typeof option.text === "string" ? option.text.trim() : "";
        if (!optionText) {
            throw new AppError(`Option ${index + 1} text is required`, 400);
        }
        return {
            text: optionText,
            isCorrect: option.isCorrect === true,
        };
    });

    const correctCount = options.filter((option) => option.isCorrect).length;

    if (type === QUESTION_TYPES.SINGLE_CHOICE && correctCount !== 1) {
        throw new AppError("Single choice questions require exactly one correct option", 400);
    }

    if (type === QUESTION_TYPES.MULTIPLE_CHOICE && correctCount === 0) {
        throw new AppError("Multiple choice questions require at least one correct option", 400);
    }

    return {
        ...base,
        options,
    };
};

const addQuestionToQuiz = async (quizId, payload) => {
    const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });

    if (!quiz) {
        throw new AppError("Quiz not found", 404);
    }

    const normalized = validateQuestionPayload(payload);

    const questionCount = await prisma.question.count({ where: { quizId } });

    const createdQuestion = await prisma.question.create({
        data: {
            text: normalized.text,
            quizId,
            order: questionCount + 1,
            type: normalized.type,
            correctTextAnswer: normalized.type === QUESTION_TYPES.TEXT ? normalized.correctTextAnswer : null,
            options:
                normalized.type === QUESTION_TYPES.TEXT
                    ? undefined
                    : {
                        create: normalized.options.map((option) => ({
                            text: option.text,
                            isCorrect: option.isCorrect,
                        })),
                    },
        },
        include: { options: true },
    });

    if (createdQuestion.type === QUESTION_TYPES.SINGLE_CHOICE) {
        const correctOption = createdQuestion.options.find((option) => option.isCorrect);
        if (!correctOption) {
            throw new AppError("Single choice question must have a correct option", 500);
        }

        await prisma.question.update({
            where: { id: createdQuestion.id },
            data: { correctOptionId: correctOption.id },
        });
        createdQuestion.correctOptionId = correctOption.id;
    }

    return sanitizeQuestion(createdQuestion);
};

const validateAnswers = (questions, answers) => {
    if (!Array.isArray(answers)) {
        throw new AppError("Answers array is required", 400);
    }

    const questionMap = new Map(questions.map((question) => [question.id, question]));

    const answeredQuestionIds = new Set();

    for (const answer of answers) {
        const normalized = normalizeAnswer(answer);

        if (!normalized || typeof normalized.questionId !== "string") {
            throw new AppError("Each answer must include a questionId", 400);
        }

        const question = questionMap.get(normalized.questionId);

        if (!question) {
            throw new AppError("Answer references an unknown question", 400);
        }

        answeredQuestionIds.add(question.id);

        if (question.type === QUESTION_TYPES.TEXT) {
            if (!normalized.textAnswer) {
                throw new AppError("Text questions require a textAnswer", 400);
            }
            if (normalized.textAnswer.length > 300) {
                throw new AppError("Text answers must be at most 300 characters", 400);
            }
            continue;
        }

        if (normalized.optionIds.length === 0) {
            throw new AppError("Choice questions require selected optionIds", 400);
        }

        const optionIds = new Set(question.options.map((option) => option.id));
        for (const optionId of normalized.optionIds) {
            if (!optionIds.has(optionId)) {
                throw new AppError("Answer references an invalid option", 400);
            }
        }

        if (question.type === QUESTION_TYPES.SINGLE_CHOICE && normalized.optionIds.length !== 1) {
            throw new AppError("Single choice questions require exactly one selected option", 400);
        }
    }

    if (answeredQuestionIds.size !== questions.length) {
        throw new AppError("All questions must be answered", 400);
    }
};

const gradeQuiz = async (quizId, answers) => {
    const quiz = await prisma.quiz.findUnique({
        where: { id: quizId },
        include: {
            questions: {
                orderBy: { order: "asc" },
                include: { options: true },
            },
        },
    });

    if (!quiz) {
        throw new AppError("Quiz not found", 404);
    }

    validateAnswers(quiz.questions, answers);

    const scoreResult = calculateScore(quiz.questions, answers);

    return {
        quizId: quiz.id,
        title: quiz.title,
        score: scoreResult.score,
        total: scoreResult.total,
        breakdown: scoreResult.breakdown,
    };
};

module.exports = {
    QUESTION_TYPES,
    sanitizeQuestion,
    calculateScore,
    getQuizQuestions,
    listQuizzes,
    createQuiz,
    deleteQuiz,
    addQuestionToQuiz,
    gradeQuiz,
    validateQuestionPayload,
};
