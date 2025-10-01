import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import Button from "../components/Button.jsx";
import { useQuiz } from "../context/QuizContext.jsx";

const createOptionTemplate = () => ({
    id: globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 10),
    text: "",
    isCorrect: false,
});

const ManageQuizPage = () => {
    const {
        quizzes,
        quizzesStatus,
        loadQuizzes,
        createQuiz,
        deleteQuiz,
        addQuestionToQuiz,
        fetchQuizDetails,
        activeQuizId,
        setActiveQuizId,
        QUESTION_TYPES,
    } = useQuiz();

    const [createForm, setCreateForm] = useState({ title: "", description: "" });
    const [createStatus, setCreateStatus] = useState("idle");
    const [createError, setCreateError] = useState(null);
    const [createSuccess, setCreateSuccess] = useState(false);

    const [deletingQuizId, setDeletingQuizId] = useState(null);
    const [deleteError, setDeleteError] = useState(null);
    const [deleteSuccess, setDeleteSuccess] = useState(false);

    const [selectedQuizId, setSelectedQuizId] = useState(activeQuizId ?? null);
    const [quizDetails, setQuizDetails] = useState(null);
    const [detailsStatus, setDetailsStatus] = useState("idle");
    const [detailsError, setDetailsError] = useState(null);

    const [questionForm, setQuestionForm] = useState({
        text: "",
        type: QUESTION_TYPES.SINGLE_CHOICE,
        options: [createOptionTemplate(), createOptionTemplate(), createOptionTemplate(), createOptionTemplate()],
        correctTextAnswer: "",
    });
    const [questionStatus, setQuestionStatus] = useState("idle");
    const [questionError, setQuestionError] = useState(null);
    const [questionSuccess, setQuestionSuccess] = useState(false);

    useEffect(() => {
        if (quizzesStatus === "idle") {
            loadQuizzes().catch((error) => {
                console.error(error);
            });
        }
    }, [quizzesStatus, loadQuizzes]);

    useEffect(() => {
        if (quizzesStatus === "success" && quizzes.length > 0 && !selectedQuizId) {
            setSelectedQuizId(activeQuizId ?? quizzes[0].id);
        }
    }, [activeQuizId, quizzes, quizzesStatus, selectedQuizId]);

    useEffect(() => {
        if (!selectedQuizId) {
            setQuizDetails(null);
            return;
        }

        setDetailsStatus("loading");
        setDetailsError(null);

        fetchQuizDetails(selectedQuizId)
            .then((data) => {
                setQuizDetails(data);
                setDetailsStatus("success");
            })
            .catch((error) => {
                console.error(error);
                setDetailsError(error.message ?? "Unable to load quiz details");
                setDetailsStatus("error");
            });
    }, [fetchQuizDetails, selectedQuizId]);

    useEffect(() => {
        setQuestionError(null);
        setQuestionSuccess(false);
        resetQuestionForm(QUESTION_TYPES.SINGLE_CHOICE);
    }, [QUESTION_TYPES.SINGLE_CHOICE, selectedQuizId]);

    useEffect(() => {
        if (!deleteSuccess) {
            return undefined;
        }

        const timeoutId = setTimeout(() => setDeleteSuccess(false), 4000);
        return () => clearTimeout(timeoutId);
    }, [deleteSuccess]);

    const selectedQuiz = useMemo(
        () => quizzes.find((quizItem) => quizItem.id === selectedQuizId) ?? null,
        [quizzes, selectedQuizId]
    );

    const resetQuestionForm = (type = QUESTION_TYPES.SINGLE_CHOICE) => {
        const optionsBase =
            type === QUESTION_TYPES.TEXT
                ? [createOptionTemplate(), createOptionTemplate()]
                : [
                    createOptionTemplate(),
                    createOptionTemplate(),
                    createOptionTemplate(),
                    createOptionTemplate(),
                ];

        setQuestionForm({
            text: "",
            type,
            options: optionsBase,
            correctTextAnswer: "",
        });
    };

    const handleCreateQuiz = async (event) => {
        event.preventDefault();
        setCreateError(null);
        setCreateSuccess(false);
        setCreateStatus("submitting");

        try {
            const payload = {
                title: createForm.title.trim(),
                description: createForm.description.trim() || undefined,
            };

            await createQuiz(payload);
            await loadQuizzes();
            setCreateSuccess(true);
            setCreateForm({ title: "", description: "" });
        } catch (error) {
            setCreateError(error.message ?? "Unable to create quiz");
        } finally {
            setCreateStatus("idle");
        }
    };

    const handleQuestionTypeChange = (event) => {
        const newType = event.target.value;

        setQuestionForm((prev) => {
            if (newType === QUESTION_TYPES.TEXT) {
                return {
                    ...prev,
                    type: newType,
                    correctTextAnswer: "",
                    options: [createOptionTemplate(), createOptionTemplate()],
                };
            }

            const options = prev.options.length >= 2 ? prev.options : [createOptionTemplate(), createOptionTemplate()];

            return {
                ...prev,
                type: newType,
                options,
                correctTextAnswer: "",
            };
        });
    };

    const handleOptionTextChange = (optionId, value) => {
        setQuestionForm((prev) => ({
            ...prev,
            options: prev.options.map((option) =>
                option.id === optionId
                    ? {
                        ...option,
                        text: value,
                    }
                    : option
            ),
        }));
    };

    const handleToggleCorrect = (optionId) => {
        setQuestionForm((prev) => ({
            ...prev,
            options: prev.options.map((option) => {
                if (option.id !== optionId) {
                    return prev.type === QUESTION_TYPES.SINGLE_CHOICE
                        ? { ...option, isCorrect: false }
                        : option;
                }

                if (prev.type === QUESTION_TYPES.SINGLE_CHOICE) {
                    return { ...option, isCorrect: true };
                }

                return { ...option, isCorrect: !option.isCorrect };
            }),
        }));
    };

    const handleAddOption = () => {
        setQuestionForm((prev) => ({
            ...prev,
            options: [...prev.options, createOptionTemplate()],
        }));
    };

    const handleRemoveOption = (optionId) => {
        setQuestionForm((prev) => ({
            ...prev,
            options: prev.options.filter((option) => option.id !== optionId),
        }));
    };

    const handleDeleteQuiz = async (quizId) => {
        if (!quizId) {
            return;
        }

        const quizToDelete = quizzes.find((quizItem) => quizItem.id === quizId);
        const promptMessage = `Delete "${quizToDelete?.title ?? "this quiz"}"? This will remove all its questions.`;
        if (typeof globalThis.confirm === "function") {
            const confirmed = globalThis.confirm(promptMessage);
            if (!confirmed) {
                return;
            }
        }

        setDeleteError(null);
        setDeleteSuccess(false);
        setDeletingQuizId(quizId);

        try {
            await deleteQuiz(quizId);
            if (selectedQuizId === quizId) {
                setSelectedQuizId(null);
                setQuizDetails(null);
            }
            await loadQuizzes();
            setDeleteSuccess(true);
        } catch (error) {
            console.error(error);
            setDeleteError(error.message ?? "Unable to delete quiz");
        } finally {
            setDeletingQuizId(null);
        }
    };

    const handleAddQuestion = async (event) => {
        event.preventDefault();
        if (!selectedQuizId) {
            return;
        }

        setQuestionError(null);
        setQuestionSuccess(false);
        setQuestionStatus("submitting");

        try {
            const payload = {
                text: questionForm.text.trim(),
                type: questionForm.type,
            };

            if (questionForm.type === QUESTION_TYPES.TEXT) {
                payload.correctTextAnswer = questionForm.correctTextAnswer.trim();
            } else {
                payload.options = questionForm.options.map((option) => ({
                    text: option.text.trim(),
                    isCorrect: option.isCorrect,
                }));
            }

            await addQuestionToQuiz(selectedQuizId, payload);
            const updated = await fetchQuizDetails(selectedQuizId);
            setQuizDetails(updated);
            await loadQuizzes();
            setQuestionSuccess(true);
            resetQuestionForm(questionForm.type);
        } catch (error) {
            setQuestionError(error.message ?? "Unable to add question");
        } finally {
            setQuestionStatus("idle");
        }
    };

    return (
        <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-10">
                <header className="flex flex-col gap-3">
                    <p className="text-sm uppercase tracking-[0.4em] text-slate-400">Quizy</p>
                    <h1 className="text-4xl font-bold text-white">Manage quizzes</h1>
                    <p className="text-lg text-slate-300">
                        Create new quizzes, add questions, and curate the experience your players will enjoy.
                    </p>
                    <Link to="/" className="text-sm font-semibold text-brand hover:text-brand-dark">
                        ← Back to start
                    </Link>
                </header>

                <section className="grid gap-6 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg md:grid-cols-2">
                    <div className="flex flex-col gap-4">
                        <h2 className="text-xl font-semibold text-white">Create a new quiz</h2>
                        <form className="flex flex-col gap-4" onSubmit={handleCreateQuiz}>
                            <label className="flex flex-col gap-1 text-sm font-medium text-slate-300">
                                Title
                                <input
                                    type="text"
                                    className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 focus:border-brand focus:outline-none"
                                    value={createForm.title}
                                    onChange={(event) => setCreateForm((prev) => ({ ...prev, title: event.target.value }))}
                                    required
                                />
                            </label>
                            <label className="flex flex-col gap-1 text-sm font-medium text-slate-300">
                                Description (optional)
                                <textarea
                                    className="min-h-[120px] rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 focus:border-brand focus:outline-none"
                                    value={createForm.description}
                                    onChange={(event) =>
                                        setCreateForm((prev) => ({ ...prev, description: event.target.value }))
                                    }
                                />
                            </label>
                            {createError && (
                                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                                    {createError}
                                </div>
                            )}
                            {createSuccess && (
                                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                                    Quiz created successfully!
                                </div>
                            )}
                            <Button type="submit" disabled={createStatus === "submitting"}>
                                {createStatus === "submitting" ? "Creating..." : "Create quiz"}
                            </Button>
                        </form>
                    </div>
                    <div className="flex flex-col gap-4">
                        <h2 className="text-xl font-semibold text-white">Existing quizzes</h2>
                        {quizzesStatus === "loading" && (
                            <div className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-300">
                                Loading quizzes...
                            </div>
                        )}
                        {quizzesStatus === "success" && quizzes.length === 0 && (
                            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                                No quizzes yet. Create one to get started.
                            </div>
                        )}
                        {deleteError && (
                            <div className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                                {deleteError}
                            </div>
                        )}
                        {deleteSuccess && (
                            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                                Quiz deleted.
                            </div>
                        )}
                        <div className="grid gap-3">
                            {quizzes.map((quizItem) => {
                                const isSelected = quizItem.id === selectedQuizId;
                                return (
                                    <div
                                        key={quizItem.id}
                                        className={`group rounded-2xl border px-4 py-4 transition ${isSelected
                                            ? "border-brand bg-brand/20 text-white"
                                            : "border-slate-700 bg-slate-900 text-slate-200 hover:border-brand/60 hover:bg-slate-900/80"
                                            }`}
                                    >
                                        <button
                                            type="button"
                                            className="w-full bg-transparent text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                            onClick={() => {
                                                setSelectedQuizId(quizItem.id);
                                                setActiveQuizId(quizItem.id);
                                                setDeleteError(null);
                                                setDeleteSuccess(false);
                                            }}
                                        >
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                                                {quizItem.questionCount} question{quizItem.questionCount === 1 ? "" : "s"}
                                            </p>
                                            <h3 className="mt-2 text-lg font-semibold text-white">{quizItem.title}</h3>
                                            {quizItem.description && (
                                                <p className="mt-1 text-sm text-slate-300 line-clamp-3">{quizItem.description}</p>
                                            )}
                                        </button>
                                        <div className="mt-4 flex justify-end">
                                            <Button
                                                type="button"
                                                variant="danger"
                                                className="text-sm"
                                                onClick={() => handleDeleteQuiz(quizItem.id)}
                                                disabled={deletingQuizId === quizItem.id}
                                            >
                                                {deletingQuizId === quizItem.id ? "Deleting..." : "Delete quiz"}
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg">
                    <header className="mb-4 flex flex-col gap-2">
                        <h2 className="text-xl font-semibold text-white">Add a question</h2>
                        {selectedQuiz && (
                            <p className="text-sm text-slate-400">
                                Adding to: <span className="font-semibold text-white">{selectedQuiz.title}</span>
                            </p>
                        )}
                    </header>

                    {!selectedQuizId && (
                        <div className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-300">
                            Select a quiz to manage its questions.
                        </div>
                    )}

                    {selectedQuizId && (
                        <form className="flex flex-col gap-4" onSubmit={handleAddQuestion}>
                            <label className="flex flex-col gap-1 text-sm font-medium text-slate-300">
                                Question text
                                <textarea
                                    className="min-h-[120px] rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 focus:border-brand focus:outline-none"
                                    value={questionForm.text}
                                    onChange={(event) =>
                                        setQuestionForm((prev) => ({ ...prev, text: event.target.value }))
                                    }
                                    required
                                />
                            </label>

                            <label className="flex flex-col gap-1 text-sm font-medium text-slate-300">
                                Question type
                                <select
                                    className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 focus:border-brand focus:outline-none"
                                    value={questionForm.type}
                                    onChange={handleQuestionTypeChange}
                                >
                                    <option value={QUESTION_TYPES.SINGLE_CHOICE}>Single choice</option>
                                    <option value={QUESTION_TYPES.MULTIPLE_CHOICE}>Multiple choice</option>
                                    <option value={QUESTION_TYPES.TEXT}>Text answer</option>
                                </select>
                            </label>

                            {questionForm.type === QUESTION_TYPES.TEXT ? (
                                <label className="flex flex-col gap-1 text-sm font-medium text-slate-300">
                                    Correct answer
                                    <input
                                        type="text"
                                        className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 focus:border-brand focus:outline-none"
                                        value={questionForm.correctTextAnswer}
                                        onChange={(event) =>
                                            setQuestionForm((prev) => ({
                                                ...prev,
                                                correctTextAnswer: event.target.value,
                                            }))
                                        }
                                        maxLength={300}
                                        required
                                    />
                                </label>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    <p className="text-sm text-slate-400">
                                        Mark the correct option{questionForm.type === QUESTION_TYPES.MULTIPLE_CHOICE ? "s" : ""}.
                                        Each option must have a label.
                                    </p>
                                    <div className="grid gap-3">
                                        {questionForm.options.map((option, index) => (
                                            <div
                                                key={option.id}
                                                className={`rounded-2xl border px-4 py-4 transition ${option.isCorrect ? "border-emerald-500/40 bg-emerald-500/10" : "border-slate-700 bg-slate-900"
                                                    }`}
                                            >
                                                <div className="flex flex-col gap-3">
                                                    <label className="flex flex-col gap-1 text-sm font-medium text-slate-300">
                                                        Option {index + 1}
                                                        <input
                                                            type="text"
                                                            className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 focus:border-brand focus:outline-none"
                                                            value={option.text}
                                                            onChange={(event) =>
                                                                handleOptionTextChange(option.id, event.target.value)
                                                            }
                                                            required
                                                        />
                                                    </label>
                                                    <div className="flex items-center justify-between gap-3">
                                                        <Button
                                                            type="button"
                                                            variant="secondary"
                                                            className="text-sm"
                                                            onClick={() => handleToggleCorrect(option.id)}
                                                        >
                                                            {option.isCorrect ? "Marked correct" : "Mark as correct"}
                                                        </Button>
                                                        {questionForm.options.length > 2 && (
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                className="text-sm"
                                                                onClick={() => handleRemoveOption(option.id)}
                                                            >
                                                                Remove
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <Button type="button" variant="ghost" onClick={handleAddOption}>
                                        Add another option
                                    </Button>
                                </div>
                            )}

                            {questionError && (
                                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                                    {questionError}
                                </div>
                            )}
                            {questionSuccess && (
                                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                                    Question added!
                                </div>
                            )}

                            <Button type="submit" disabled={questionStatus === "submitting"}>
                                {questionStatus === "submitting" ? "Saving..." : "Add question"}
                            </Button>
                        </form>
                    )}
                </section>

                <section className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg">
                    <header className="mb-4 flex items-center justify-between">
                        <h2 className="text-xl font-semibold text-white">Questions</h2>
                        {selectedQuiz && (
                            <span className="text-sm text-slate-400">
                                {quizDetails?.questions?.length ?? 0} question
                                {quizDetails?.questions?.length === 1 ? "" : "s"}
                            </span>
                        )}
                    </header>
                    {detailsStatus === "loading" && (
                        <div className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-300">
                            Loading questions...
                        </div>
                    )}
                    {detailsError && (
                        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                            {detailsError}
                        </div>
                    )}
                    {detailsStatus === "success" && quizDetails?.questions?.length === 0 && (
                        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                            No questions yet. Add one above to get started.
                        </div>
                    )}
                    <div className="grid gap-3">
                        {quizDetails?.questions?.map((questionItem, index) => (
                            <article
                                key={questionItem.id}
                                className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-4"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-xs uppercase tracking-[0.2em] text-slate-400">
                                        Question {index + 1}
                                    </span>
                                    <span className="rounded-full border border-brand/40 bg-brand/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand">
                                        {questionItem.type.replace("_", " ")}
                                    </span>
                                </div>
                                <p className="mt-2 text-lg font-semibold text-white">{questionItem.text}</p>
                                {questionItem.options.length > 0 && (
                                    <ul className="mt-3 space-y-2">
                                        {questionItem.options.map((option) => (
                                            <li
                                                key={option.id}
                                                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200"
                                            >
                                                {option.text}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </article>
                        ))}
                    </div>
                </section>
            </div>
        </main>
    );
};

export default ManageQuizPage;
