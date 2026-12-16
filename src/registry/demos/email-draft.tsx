import { EmailDraft } from "@/registry/ui/email-draft";

const to = "billing@example.com";
const subject = "Question about invoice #1042";

export default function EmailDraftDemo() {
  return (
    <EmailDraft
      className="max-w-lg"
      author="Inbox agent"
      onSend={() => new Promise((r) => setTimeout(r, 800))}
      drafts={{
        friendly: { to, subject, body: "Hi there,\n\nThanks for sending this over! I noticed invoice #1042 lists 12 seats, but we moved to 10 at the start of the month. Could you take a look and send an updated copy?\n\nThanks so much,\nsynccn" },
        formal: { to, subject, body: "Hello,\n\nInvoice #1042 lists 12 seats. Our plan was reduced to 10 seats on November 1. Please review the invoice and issue a corrected version.\n\nKind regards,\nsynccn" },
        short: { to, subject, body: "Hi, invoice #1042 shows 12 seats but we're on 10 since Nov 1. Can you send a corrected one? Thanks, synccn" },
      }}
    />
  );
}
