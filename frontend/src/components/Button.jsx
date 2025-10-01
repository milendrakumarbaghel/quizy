const baseClasses =
    "inline-flex items-center justify-center rounded-lg px-5 py-2 font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const variants = {
    primary: "bg-brand text-white hover:bg-brand-dark disabled:bg-slate-600",
    secondary: "bg-slate-800 text-white hover:bg-slate-700 disabled:bg-slate-700",
    ghost: "bg-transparent text-slate-100 hover:bg-slate-800/70",
    danger: "bg-red-600 text-white hover:bg-red-500 disabled:bg-red-900/60",
};

const Button = ({ type = "button", variant = "primary", className = "", disabled, ...props }) => {
    const classes = `${baseClasses} ${variants[variant]} ${className}`;

    return <button type={type} className={classes} disabled={disabled} {...props} />;
};

export default Button;
