/**
 * Future Backend Boundary: Transactional Emails (Resend / Postmark)
 * No emails are dispatched during this frontend MVP phase.
 */
export const emailService = {
  async queueDemoNotificationLog(event: string, recipient: string): Promise<{ delivered: false; mode: "demo"; event: string; recipient: string }> {
    return {
      delivered: false,
      mode: "demo",
      event,
      recipient,
    };
  },
};
