const FormField = ({ label, id, error, as: Control = 'input', children, ...inputProps }) => (
  <div className="mb-4">
    {label && (
      <label htmlFor={id} className="block text-sm font-medium mb-1 text-foreground">
        {label}
      </label>
    )}
    <Control
      id={id}
      {...inputProps}
      aria-invalid={Boolean(error)}
      className={`w-full p-2 border rounded-lg bg-elevated text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent dark:[color-scheme:dark] ${error ? 'border-red-500' : 'border-muted'}`}
    >
      {children}
    </Control>
    {error && <p className="text-red-600 dark:text-red-400 text-sm mt-1">{error}</p>}
  </div>
);

export default FormField;
