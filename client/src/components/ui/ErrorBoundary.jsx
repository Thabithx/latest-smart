import React from 'react';

const isChunkLoadError = (error) =>
   /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\d]+ failed|ChunkLoadError/i.test(
      String(error?.message || error || '')
   );

export class ErrorBoundary extends React.Component {
   constructor(props) {
      super(props);
      this.state = { hasError: false, error: null, resetKey: props.resetKey };
   }

   static getDerivedStateFromError(error) {
      return { hasError: true, error };
   }

   // Navigating to another page clears a previous page's crash instead of trapping the visitor
   static getDerivedStateFromProps(props, state) {
      if (props.resetKey !== state.resetKey) {
         return { hasError: false, error: null, resetKey: props.resetKey };
      }
      return null;
   }

   componentDidCatch(error, info) {
      console.error('UI ErrorBoundary caught:', error, info);
      // The store was updated while this tab was open: refresh once, quietly. The button stays if that does not help.
      if (isChunkLoadError(error)) {
         try {
            const last = Number(sessionStorage.getItem('ls_chunk_reload') || 0);
            if (Date.now() - last > 60000) {
               sessionStorage.setItem('ls_chunk_reload', String(Date.now()));
               window.location.reload();
            }
         } catch {
            // Storage is blocked: leave the button
         }
      }
   }

   render() {
      if (this.state.hasError) {
         if (this.props.fallback) {
            return this.props.fallback;
         }
         const chunkError = isChunkLoadError(this.state.error);
         return (
            <div className="min-h-[50vh] flex flex-col items-center justify-center px-6 py-16 text-center space-y-4">
               <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E53935]">
                  {chunkError ? 'Update Available' : 'Display Recovery'}
               </p>
               <h2 className="text-xl font-bold">
                  {chunkError ? 'A newer version of the store is ready.' : 'Something interrupted this view.'}
               </h2>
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
