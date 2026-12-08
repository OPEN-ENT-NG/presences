import React, { StrictMode } from 'react';

import { EdificeThemeProvider } from '@edifice.io/react';
import * as ReactDOM from 'react-dom';
import { createRoot } from 'react-dom/client';

import { RouterProvider } from 'react-router-dom';
import './i18n';
import { Providers, queryClient } from './providers';
import { router } from './routes';

import '@edifice.io/bootstrap/dist/index.css';

const rootElement = document.getElementById('root');
const root = createRoot(rootElement!);

if (import.meta.env.DEV) {
  import('@axe-core/react').then((axe) => {
    axe.default(React, ReactDOM, 1000);
  });
}

/** Mock mode (`pnpm dev:mock`): the API is mocked by MSW before the first request. */
async function enableMocking() {
  if (import.meta.env.DEV && import.meta.env.VITE_MOCK === 'true') {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledRequest: 'bypass' });
  }
}

enableMocking().then(() => {
  root.render(
    <StrictMode>
      <Providers>
        <EdificeThemeProvider defaultTheme="neo">
          <RouterProvider router={router(queryClient)} />
        </EdificeThemeProvider>
      </Providers>
    </StrictMode>,
  );
});
