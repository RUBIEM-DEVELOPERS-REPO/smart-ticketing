import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { saveUploadedFileMetadata } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const eventId = (formData.get('event_id') as string) || undefined;
    const uploadedBy = (formData.get('uploaded_by') as string) || undefined;

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file uploaded.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadsDir = path.join(process.cwd(), 'data', 'uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });

    const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const filename = `${Date.now()}-${safeName}`;
    const filepath = path.join(uploadsDir, filename);

    fs.writeFileSync(filepath, buffer);

    const meta = await saveUploadedFileMetadata({ filename: file.name, path: filepath, uploaded_by: uploadedBy, event_id: eventId });

    return NextResponse.json({ success: true, meta });
  } catch (err: any) {
    console.error('Upload API error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Upload failed.' }, { status: 500 });
  }
}
