import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "../components/Button.jsx";
import OptionCard from "../components/OptionCard.jsx";
import Timer from "../components/Timer.jsx";
import { useQuiz } from "../context/QuizContext.jsx";

const QuizPage = () => {
    const navigate = useNavigate();
    const {
        quiz,
        answers,
        currentQuestionIndex,
        nextQuestion,
        previousQuestion,
        submitQuiz,
        updateAnswer,
        timerSeconds,
        timerDuration,
        autoSubmitted,
        status,
        QUESTION_TYPES,
    } = useQuiz();

    const [submitError, setSubmitError] = useState(null);

    if (!quiz) {
        return null;
    }

    const question = quiz.questions[currentQuestionIndex];
    const totalQuestions = quiz.questions.length;
    const currentAnswer = answers[question.id] ?? { optionIds: [], textAnswer: "" };

    const isChoiceQuestion =
        question.type === QUESTION_TYPES.SINGLE_CHOICE || question.type === QUESTION_TYPES.MULTIPLE_CHOICE;

    const answeredCount = useMemo(
        () =>
            quiz.questions.filter((q) => {
                const entry = answers[q.id];

                if (!entry) {
                    return false;
                }

                if (q.type === QUESTION_TYPES.TEXT) {
                    return Boolean(entry.textAnswer && entry.textAnswer.trim());
                }

                if (!Array.isArray(entry.optionIds) || entry.optionIds.length === 0) {
                    return false;
                }

                if (q.type === QUESTION_TYPES.SINGLE_CHOICE) {
                    return entry.optionIds.length === 1;
                }

                return entry.optionIds.length > 0;
            }).length,
        [QUESTION_TYPES.MULTIPLE_CHOICE, QUESTION_TYPES.SINGLE_CHOICE, QUESTION_TYPES.TEXT, answers, quiz.questions]
    );

    const canSubmit = answeredCount === totalQuestions;
    const isLastQuestion = currentQuestionIndex === totalQuestions - 1;

    const handleOptionSelect = (optionId) => {
        if (!question) {
            return;
        }

        if (question.type === QUESTION_TYPES.SINGLE_CHOICE) {
            updateAnswer(question.id, { optionIds: [optionId], textAnswer: currentAnswer.textAnswer });
            return;
        }

        if (question.type === QUESTION_TYPES.MULTIPLE_CHOICE) {
            const set = new Set(currentAnswer.optionIds ?? []);
            if (set.has(optionId)) {
                set.delete(optionId);
            } else {
                set.add(optionId);
            }

            updateAnswer(question.id, { optionIds: Array.from(set), textAnswer: currentAnswer.textAnswer });
        }
    };

    const handleTextChange = (event) => {
        updateAnswer(question.id, { optionIds: [], textAnswer: event.target.value });
    };

    const handleSubmit = async () => {
        setSubmitError(null);

        try {
            await submitQuiz();
            navigate("/results");
        } catch (error) {
            setSubmitError(error.message ?? "Submission failed");
        }
    };

    return (
        <main className="flex min-h-screen flex-col bg-slate-950 px-4 pb-16 text-slate-100">
            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 pt-8">
                <header className="flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="text-sm uppercase tracking-[0.35em] text-slate-400">Quiz in progress</p>
                        <h2 className="text-2xl font-bold text-white md:text-3xl">{quiz.title}</h2>
                        <p className="text-sm text-slate-400">
                            Question {currentQuestionIndex + 1} of {totalQuestions}
                        </p>
                    </div>
                    <Timer seconds={timerSeconds} duration={timerDuration} />
                </header>

                {autoSubmitted && (
                    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                        Time is up! We&apos;re submitting your answers and will take you to the results.
                    </div>
                )}

                <section className="flex flex-1 flex-col gap-6 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg">
                    <div className="flex flex-col gap-3">
                        <span className="text-xs font-semibold uppercase tracking-widest text-brand">Question</span>
                        <h3 className="text-2xl font-semibold text-white md:text-3xl">{question.text}</h3>
                        <span className="inline-flex w-fit items-center rounded-full border border-brand/40 bg-brand/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand">
                            {question.type.replace("_", " ")}
                        </span>
                    </div>
                    {isChoiceQuestion ? (
                        <div className="grid gap-4">
                            {question.options.map((option) => (
                                <OptionCard
                                    key={option.id}
                                    option={option}
                                    isSelected={currentAnswer.optionIds?.includes(option.id)}
                                    onSelect={handleOptionSelect}
                                    disabled={status === "submitting" || status === "auto-submitting"}
                                    multiSelect={question.type === QUESTION_TYPES.MULTIPLE_CHOICE}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col gap-2">
                            <label htmlFor="text-answer" className="text-sm font-medium text-slate-300">
                                Your answer
                            </label>
                            <textarea
                                id="text-answer"
                                className="min-h-[150px] rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 focus:border-brand focus:outline-none"
                                placeholder="Type your answer here (max 300 characters)"
                                maxLength={300}
                                value={currentAnswer.textAnswer ?? ""}
                                onChange={handleTextChange}
                                disabled={status === "submitting" || status === "auto-submitting"}
                            />
                        </div>
                    )}
                </section>

                {submitError && (
                    <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                        {submitError}
                    </div>
                )}

                <footer className="flex flex-col gap-3 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg md:flex-row md:items-center md:justify-between">
                    <p className="text-sm text-slate-400">
                        Answered {answeredCount} / {totalQuestions}
                    </p>
                    <div className="flex flex-col gap-3 md:flex-row">
                        <Button
                            variant="ghost"
                            onClick={previousQuestion}
                            disabled={currentQuestionIndex === 0 || status === "submitting"}
                        >
                            Previous
                        </Button>
                        {isLastQuestion ? (
                            <Button onClick={handleSubmit} disabled={!canSubmit || status === "submitting"}>
                                {status === "submitting" ? "Submitting..." : "Submit"}
                            </Button>
                        ) : (
                            <Button onClick={nextQuestion} disabled={status === "submitting"}>
                                Next
                            </Button>
                        )}
                    </div>
                </footer>
            </div>
        </main>
    );
};

export default QuizPage;
