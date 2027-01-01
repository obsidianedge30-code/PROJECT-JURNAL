

import path from 'node:path';


import express, { type NextFunction, type Request, type Response } from 'express';






import { firebaseApp, PORT } from './server/config';
import { registerKaldikRoutes } from './server/routes/kaldik';
import { registerTextbookRoutes } from './server/routes/textbooks';
import { registerTextbookAnalysisRoutes } from './server/routes/textbookAnalysis';
import { registerLkpdRoutes } from './server/routes/lkpd';
import { registerModulAjarRoutes } from './server/routes/modulAjar';
import { registerExamGraderRoutes } from './server/routes/examGrader';

void firebaseApp;

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });


  registerKaldikRoutes(app);
  registerTextbookRoutes(app);
  registerTextbookAnalysisRoutes(app);
  registerLkpdRoutes(app);
  registerModulAjarRoutes(app);
  registerExamGraderRoutes(app);


  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const typedErr = err as { status?: number; type?: string; message?: string };
    const status = typedErr?.type === 'entity.too.large' ? 413 : typedErr?.status || 500;
    const message =
      status === 413
        ? 'Ukuran payload melebihi batas pengiriman server. Silakan gunakan unggah bertahap atau perkecil ukuran file.'
        : err instanceof Error
          ? err.message
          : 'Kesalahan server internal.';
    if (!res.headersSent) {
      res.status(status).json({ error: message });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server berjalan pada port ${PORT}`);
  });
}

void startServer();
