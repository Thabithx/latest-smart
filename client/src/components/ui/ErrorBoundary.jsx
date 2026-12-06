import React from 'react';

export class ErrorBoundary extends React.Component {
   constructor(props) {
      super(props);
      this.state = { hasError: false };
   }

   static getDerivedStateFromError() {
      return { hasError: true };
   }

   componentDidCatch(error, info) {
      console.error('UI ErrorBoundary caught:', error, info);
   }

   render() {
      if (this.state.hasError) {
         if (this.props.fallback) {
            return this.props.fallback;
         }
         return (
            <div className="min-h-[50vh] flex flex-col items-center justify-center px-6 py-16 text-center space-y-4">
               <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E53935]">Display Recovery</p>
               <h2 className="text-xl font-bold">Something interrupted this view.</h2>
               <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="btn-brand"
               >
                  Reload Page
               </button>
            </div>
         );
      }
      return this.props.children;
   }
}
