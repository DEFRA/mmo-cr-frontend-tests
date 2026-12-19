/**
 * Assertions on artifacts the catch-recording service stores in S3 for each submission.
 *
 * @since 2026-12-19
 */
import { expect, type Download } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { type Document } from 'mongodb';

type StoredArtifact = { type: string; submissionNumber: number; contentLength: number; checksum: string };

/** The downloaded file is the PDF receipt stored for that submission, byte for byte. */
export async function expectStoredPdfReceipt(download: Download, record: Document | null, submissionNumber = 1) {
  const pdf = await readFile(await download.path());
  const stored = (record?.artifacts as StoredArtifact[] | undefined)?.find(
    (artifact) => artifact.type === 'PDF_RECEIPT' && artifact.submissionNumber === submissionNumber
  );
  expect(stored, `PDF receipt for submission ${submissionNumber}`).toBeDefined();
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  expect(pdf.length).toBe(stored?.contentLength);
  expect(createHash('sha256').update(pdf).digest('hex')).toBe(stored?.checksum);
}
