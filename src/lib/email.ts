export interface SendEmailPayload {
    to: string;
    subject: string;
    html: string;
    text?: string;
}

export interface SendEmailResult {
    sent: boolean;
    preview: boolean;
}

export async function sendEmail(payload: SendEmailPayload): Promise<SendEmailResult> {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM || 'SkyPlay Cloud <noreply@skyplaycloud.id>';

    if (!apiKey) {
        console.info('[email:dev-preview]', {
            from,
            to: payload.to,
            subject: payload.subject,
            text: payload.text,
        });
        return { sent: false, preview: true };
    }

    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from,
            to: [payload.to],
            subject: payload.subject,
            html: payload.html,
            text: payload.text,
        }),
    });

    if (!response.ok) {
        const errorBody = await response.text();
        console.error('[email] Resend API error:', response.status, errorBody);
        return { sent: false, preview: false };
    }

    return { sent: true, preview: false };
}
