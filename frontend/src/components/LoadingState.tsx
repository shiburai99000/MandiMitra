import { AlertCircle, Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading market data...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-stone-200 bg-white py-14 text-stone-600">
      <Loader2 className="h-6 w-6 animate-spin text-agri" />
      <p className="mt-2.5 text-sm font-medium">{message}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50/70 px-6 py-10 text-center">
      <AlertCircle className="h-6 w-6 text-red-700" />
      <p className="mt-2 text-sm font-medium text-red-900">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-md border border-red-300 bg-white px-3.5 py-1.5 text-xs font-medium text-red-800 hover:bg-red-50"
        >
          Retry
        </button>
      )}
    </div>
  );
}
