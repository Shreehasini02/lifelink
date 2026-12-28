import { Router } from 'express';
import { createDemoWorkflow } from './demo-workflow.js';
export function demoRoutes() {
  const router = Router();
  const demo = createDemoWorkflow();
  router.get('/', (_req, res) => res.json(demo.snapshot()));
  function action(fn) {
    return (req, res) => {
      try { demo.tick(); fn(req); res.json(demo.snapshot()); }
      catch (error) { res.status(400).json({ error: error.message }); }
    };
  }
  router.post('/cases', action(req => demo.create(req.body)));
  router.post('/cases/:id/advance', action(req => demo.advance(req.params.id, req.body?.status)));
  router.post('/institutions/:id/decision', action(req => demo.verify(req.params.id, req.body?.status)));
  return router;
}
