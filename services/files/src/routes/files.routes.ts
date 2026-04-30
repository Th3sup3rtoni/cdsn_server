import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';
import * as q from '../db/files.queries';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

function buildContentDisposition(filename: string, dispositionType: 'attachment' | 'inline' = 'attachment') {
  // Prevent header injection and keep a safe ASCII fallback.
  const cleaned = filename.replace(/[\r\n"]/g, '_');
  const asciiFallback = cleaned.replace(/[^\x20-\x7E]/g, '_');
  const encoded = encodeURIComponent(cleaned);
  return `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export async function fileRoutes(app: FastifyInstance, pool: Pool) {
  app.post('/upload', async (req, reply) => {
    const parts = req.parts();
    let entity_type = '';
    let entity_id = '';
    let fileRow: any = null;

    for await (const part of parts) {
      if (part.type === 'field') {
        if (part.fieldname === 'entity_type') entity_type = part.value as string;
        if (part.fieldname === 'entity_id') entity_id = part.value as string;
      } else if (part.type === 'file') {
        if (!entity_type || !entity_id) {
          await part.toBuffer(); // drain
          return reply.status(400).send({ error: 'entity_type and entity_id must come before file field' });
        }
        const dir = path.join(UPLOAD_DIR, entity_type, entity_id);
        fs.mkdirSync(dir, { recursive: true });

        const ext = path.extname(part.filename);
        const storedName = `${Date.now()}${ext}`;
        const storedPath = path.join(dir, storedName);

        await pipeline(part.file, fs.createWriteStream(storedPath));

        const stat = fs.statSync(storedPath);
        fileRow = await q.saveFile(pool, {
          entity_type,
          entity_id,
          original_name: part.filename,
          stored_path: storedPath,
          mime_type: part.mimetype,
          size_bytes: stat.size,
        });
      }
    }

    if (!fileRow) return reply.status(400).send({ error: 'No file uploaded' });
    return reply.status(201).send(fileRow);
  });

  app.get('/list', async (req) => {
    const { entity_type, entity_id } = req.query as { entity_type: string; entity_id: string };
    return q.listFiles(pool, entity_type, entity_id);
  });

  app.get('/download/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { inline, preview } = req.query as { inline?: string; preview?: string };
    const file = await q.getFileById(pool, id);
    if (!file) return reply.status(404).send({ error: 'File not found' });

    if (!fs.existsSync(file.stored_path)) {
      return reply.status(404).send({ error: 'File missing on disk' });
    }

    const isInline = inline === '1' || inline === 'true' || preview === '1' || preview === 'true';
    reply.header('Content-Disposition', buildContentDisposition(file.original_name || 'file', isInline ? 'inline' : 'attachment'));
    reply.header('Content-Type', file.mime_type || 'application/octet-stream');
    return reply.send(fs.createReadStream(file.stored_path));
  });

  app.delete('/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const file = await q.deleteFile(pool, id);
    if (!file) return reply.status(404).send({ error: 'File not found' });

    if (fs.existsSync(file.stored_path)) {
      fs.unlinkSync(file.stored_path);
    }
    return reply.status(204).send();
  });
}
