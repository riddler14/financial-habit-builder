export default function AuthWarningBanner({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="fixed top-4 right-4 z-50 max-w-md bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded shadow-lg animate-fade-in">
      <div className="flex items-start gap-3">
        <span className="text-yellow-600 text-xl">⚠️</span>
        <div className="flex-1">
          <p className="text-sm text-yellow-800 font-medium mb-1">Privacy Browser Detected</p>
          <p className="text-xs text-yellow-700 leading-relaxed">{message}</p>
        </div>
        <button 
          onClick={onDismiss}
          className="text-yellow-600 hover:text-yellow-900 text-lg leading-none"
          aria-label="Dismiss warning"
        >
          ×
        </button>
      </div>
    </div>
  );
}