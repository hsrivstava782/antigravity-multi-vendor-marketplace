import React from 'react';
import { Link } from 'react-router-dom';
import { Home, SearchX } from 'lucide-react';

const NotFound: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-6">
    <div className="w-24 h-24 rounded-full bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-6 animate-float">
      <SearchX size={40} className="text-brand-400" />
    </div>
    <h1 className="text-6xl font-black text-white mb-3">404</h1>
    <h2 className="text-xl font-bold text-slate-300 mb-4">Page Not Found</h2>
    <p className="text-slate-500 text-sm max-w-sm mb-8">
      The page you're looking for doesn't exist or has been moved.
    </p>
    <Link to="/" className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-bold px-6 py-3 rounded-xl transition">
      <Home size={16} /> Go Home
    </Link>
  </div>
);

export default NotFound;
