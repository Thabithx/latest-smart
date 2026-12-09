const axios = require('axios');

// Store email identity. Override any of these with Render env vars.
const STORE_INBOX = process.env.ADMIN_EMAIL || 'thabith2222@gmail.com';
const FROM_EMAIL = process.env.FROM_EMAIL || 'orders@latestsmartclothing.com';
const FROM_NAME = process.env.FROM_NAME || 'Latest Smart';
const REPLY_TO = process.env.REPLY_TO_EMAIL || STORE_INBOX;

/**
 * Sends email through the Resend HTTP API as "Latest Smart <orders@latestsmartclothing.com>".
 * Customer replies go to the store inbox. Without RESEND_API_KEY the email is only logged.
 */
const sendEmail = async (options) => {
   const resendApiKey = process.env.RESEND_API_KEY;

   if (resendApiKey) {
      try {
         const response = await axios.post('https://api.resend.com/emails', {
            from: `${FROM_NAME} <${FROM_EMAIL}>`,
            to: options.email,
            subject: options.subject,
            html: options.html,
            reply_to: REPLY_TO
         }, {
            headers: {
               Authorization: `Bearer ${resendApiKey}`,
               'Content-Type': 'application/json'
            },
            timeout: 15000
         });
         console.log(`[EMAIL] Sent via Resend: ${response.data.id} -> ${options.email}`);
         return response.data;
      } catch (err) {
         const errorMsg = err.response?.data?.message || err.message;
         console.error(`[EMAIL] Resend rejected request: ${errorMsg}`);
         if (/domain|verify/i.test(errorMsg)) {
            console.warn('[EMAIL] Verify latestsmartclothing.com in Resend (Domains) so emails can be sent from it.');
         }
      }
   } else {
      console.warn('[EMAIL] RESEND_API_KEY is not set; email was not sent.');
   }

   console.log(`[EMAIL NOT SENT] To: ${options.email} | Subject: ${options.subject}`);
   return { mock: true, messageId: 'mock-id' };
};

module.exports = sendEmail;
module.exports.STORE_INBOX = STORE_INBOX;
