import { NextResponse } from 'next/server';
import { getDb, rowToTask, rowToNote } from '@/lib/db';
import { getSessionUserId } from '@/lib/session';

/** GET /api/export?format=json|csv
 *  Exports all tasks (and notes for JSON) as a downloadable file.
 */
export async function GET(req: Request) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const format = searchParams.get('format') ?? 'json';
    const db = getDb();
    const tasks = (db.prepare('SELECT * FROM tasks ORDER BY sort_order ASC').all() as Record<string,unknown>[]).map(rowToTask);

    if (format === 'csv') {
      const headers = [
        'id','title','description','category','status','priority',
        'assigneeIds','dueDate','timeEstimate','recurring','tags',
        'createdAt','completedAt',
      ];
      const escape = (v: unknown) => {
        const s = v == null ? '' : String(v);
        return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g,'""')}"` : s;
      };
      const rows = tasks.map(t => [
        t.id, t.title, t.description, t.category, t.status, t.priority,
        t.assigneeIds.join(';'), t.dueDate, t.timeEstimate ?? '', t.recurring,
        t.tags.join(';'), t.createdAt, t.completedAt ?? '',
      ].map(escape).join(','));
      const csv = [headers.join(','), ...rows].join('\r\n');
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="housekeeping-tasks.csv"',
        },
      });
    }

    // JSON export — include notes too
    const notes = (db.prepare('SELECT * FROM notes ORDER BY updated_at DESC').all() as Record<string,unknown>[]).map(rowToNote);
    const payload = JSON.stringify({ tasks, notes, exportedAt: new Date().toISOString() }, null, 2);
    return new NextResponse(payload, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': 'attachment; filename="housekeeping-backup.json"',
      },
    });
  } catch (err) {
    console.error('[GET /api/export]', err);
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}
