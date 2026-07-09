import React from 'react';

const LoadingSpinner: React.FC<{ fullScreen?: boolean }> = ({ fullScreen = false }) => {
  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500 border-t-transparent"></div>
      <p className="text-xs text-slate-400 font-medium">Loading details...</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex h-screen items-center justify-center bg-dark-950">
        {spinner}
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-center py-12">
      {spinner}
    </div>
  );
};

export default LoadingSpinner;
