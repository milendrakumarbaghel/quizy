const OptionCard = ({ option, isSelected, onSelect, disabled = false }) => {
    const classes = [
        "w-full text-left rounded-xl border px-4 py-3 transition",
        "border-slate-600/60 bg-slate-900/60 hover:border-brand hover:bg-slate-900",
        isSelected ? "border-brand bg-brand/20 text-white" : "text-slate-200",
        disabled ? "opacity-60" : "",
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <button
            type="button"
            onClick={() => onSelect(option.id)}
            className={classes}
            disabled={disabled}
        >
            <span className="font-medium">{option.text}</span>
        </button>
    );
};

export default OptionCard;
