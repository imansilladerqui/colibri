import "server-only";

import { Resend } from "resend";

/**
 * Plain-text email to the studio inbox (LEADS_INBOX_EMAIL, else the public
 * contact address), replying to the lead. Never throws.
 */
export const emailStudioInbox = async ({
  subject,
  text,
  replyTo,
  tag,
}: {
  subject: string;
  text: string;
  replyTo: string;
  tag: string;
}): Promise<boolean> => {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.CONTACT_FROM_EMAIL?.trim();
  const inbox =
    process.env.LEADS_INBOX_EMAIL?.trim() ||
    process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  if (!apiKey || !from || !inbox) return false;

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to: inbox,
      replyTo,
      subject,
      text,
    });
    if (error) {
      console.error(tag, error);
      return false;
    }
    return true;
  } catch (error) {
    console.error(tag, error);
    return false;
  }
};
