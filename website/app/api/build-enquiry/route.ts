import { NextResponse } from 'next/server';
import { enquiryText, parseEnquiry } from '@/utils/api/build-enquiry';

// Custom-build enquiries from the homepage, emailed through Resend.
// Needs RESEND_API_KEY, BUILD_ENQUIRY_TO and BUILD_ENQUIRY_FROM (a verified sender).
export async function POST(req: Request) {
  let enquiry;
  try {
    const body = await req.json();
    enquiry = parseEnquiry(body?.values);
  } catch {
    enquiry = null;
  }
  if (!enquiry) {
    return NextResponse.json({ error: 'Please give your name, a valid email and what you need.' }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  const to = process.env.BUILD_ENQUIRY_TO;
  const from = process.env.BUILD_ENQUIRY_FROM;
  if (!key || !to || !from) {
    if (process.env.NODE_ENV !== 'production') {
      console.log('[build-enquiry] (not emailed: Resend not configured)', enquiry);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Enquiries are not set up yet. Please email us instead.' }, { status: 503 });
  }

  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to,
      reply_to: enquiry.email,
      subject: `Custom build enquiry: ${enquiry.kind}, ${enquiry.name}`,
      text: enquiryText(enquiry),
    }),
  });
  if (!sent.ok) {
    return NextResponse.json({ error: 'Could not send right now. Please try again in a minute.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
