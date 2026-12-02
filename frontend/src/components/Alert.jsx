const STYLES = {
    error: 'bg-elevated border-red-500 text-red-400',
    success: 'bg-elevated border-green-500 text-green-400',
};

const Alert = ({ type = 'error', children }) => (
  <div role="alert" className={`border rounded p-3 mb-4 ${STYLES[type]}`}>
    {children}
  </div>
);

export default Alert;
