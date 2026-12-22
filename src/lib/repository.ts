import { db } from './db';
import { embedTexts } from './ai';
import { embeddingProvider } from './providers';
import type { CodeChunk } from './chunk';
import { assertVectorDimensions, toVectorLiteral } from './vectors';
import { dedupeByKey, reciprocalRankFusion } from './ranking';

export type RetrievedChunk = {
  filePath: string;
  startLine: number;
  endLine: number;
  content: string;
  similarity: number | null;
};

const rangeKey = (r: { filePath: string; startLine: number; endLine: number }) =>
  `${r.filePath}:${r.startLine}-${r.endLine}`;

export async function storeChunks(
  owner: string,
  name: string,
  defaultBranch: string,
  chunks: CodeChunk[],
) {
  const pool = db();
  const dims = embeddingProvider().dimensions;
  const repoResult = await pool.query(
    `INSERT INTO repositories(owner,name,default_branch) VALUES($1,$2,$3)
     ON CONFLICT(owner,name) DO UPDATE SET default_branch=EXCLUDED.default_branch
     RETURNING id`,
    [owner, name, defaultBranch],
  );
  const repoId = Number(repoResult.rows[0].id);
  let inserted = 0;
  const batchSize = 32;
  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    const vectors = await embedTexts(batch.map((c) => `${c.filePath}\n${c.content}`));
    for (let j = 0; j < batch.length; j++) {
      const c = batch[j];
      assertVectorDimensions(vectors[j], dims);
      const result = await pool.query(
        `INSERT INTO code_chunks(repository_id,file_path,start_line,end_line,content,content_hash,embedding)
         VALUES($1,$2,$3,$4,$5,$6,$7::vector)
         ON CONFLICT DO NOTHING`,
        [repoId, c.filePath, c.startLine, c.endLine, c.content, c.contentHash, toVectorLiteral(vectors[j])],
      );
      inserted += result.rowCount ?? 0;
    }
  }
  await pool.query('UPDATE repositories SET last_indexed_at=now() WHERE id=$1', [repoId]);
  return { repositoryId: repoId, chunksProcessed: chunks.length, chunksInserted: inserted };
}

type Row = { file_path: string; start_line: number; end_line: number; content: string; similarity: number | null };

function toChunk(r: Row): RetrievedChunk {
  return {
    filePath: r.file_path,
    startLine: r.start_line,
    endLine: r.end_line,
    content: r.content,
    similarity: r.similarity == null ? null : Number(r.similarity),
  };
}

/**
 * Hybrid retrieval: vector similarity (pgvector cosine) fused with lexical
 * full-text ranking (Postgres websearch_to_tsquery) via Reciprocal Rank Fusion.
 * Lexical ranking uses an on-the-fly tsvector (no schema change); Phase 3 adds a
 * generated tsvector column + GIN index for performance. Returns up to topK
 * deduplicated chunks. similarity is populated from the vector ranker when known.
 */
export async function retrieve(owner: string, name: string, query: string, topK: number): Promise<RetrievedChunk[]> {
  const pool = db();
  const repo = await pool.query('SELECT id FROM repositories WHERE owner=$1 AND name=$2', [owner, name]);
  if (!repo.rowCount) return [];
  const repoId = repo.rows[0].id;
  const poolK = Math.max(topK * 3, topK);

  const [vector] = await embedTexts([query]);
  const vectorLiteral = toVectorLiteral(vector);

  const vectorQuery = pool.query(
    `SELECT file_path,start_line,end_line,content,
            1 - (embedding <=> $2::vector) AS similarity
       FROM code_chunks WHERE repository_id=$1
      ORDER BY embedding <=> $2::vector LIMIT $3`,
    [repoId, vectorLiteral, poolK],
  );

  // Lexical ranker; tolerate empty/odd queries by falling back to vector-only.
  const lexicalQuery = pool
    .query(
      `SELECT file_path,start_line,end_line,content, NULL::float8 AS similarity
         FROM code_chunks
        WHERE repository_id=$1
          AND to_tsvector('english', content) @@ websearch_to_tsquery('english', $2)
        ORDER BY ts_rank(to_tsvector('english', content), websearch_to_tsquery('english', $2)) DESC
        LIMIT $3`,
      [repoId, query, poolK],
    )
    .catch(() => ({ rows: [] as Row[] }));

  const [vectorRes, lexicalRes] = await Promise.all([vectorQuery, lexicalQuery]);
  const vectorChunks = (vectorRes.rows as Row[]).map(toChunk);
  const lexicalChunks = (lexicalRes.rows as Row[]).map(toChunk);

  // Fuse rankings; prefer the vector-ranked representative so similarity is kept.
  const fusedKeys = reciprocalRankFusion(
    [vectorChunks, lexicalChunks],
    rangeKey,
    60,
  );
  const byKey = new Map<string, RetrievedChunk>();
  for (const c of [...vectorChunks, ...lexicalChunks]) if (!byKey.has(rangeKey(c))) byKey.set(rangeKey(c), c);
  const ordered = fusedKeys.map((c) => byKey.get(rangeKey(c)) as RetrievedChunk);
  return dedupeByKey(ordered, rangeKey).slice(0, topK);
}
