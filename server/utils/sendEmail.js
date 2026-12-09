const axios = require('axios');

// Store email identity. Override any of these with Render env vars.
const STORE_INBOX = process.env.ADMIN_EMAIL || 'thabith2222@gmail.com';
const FROM_EMAIL = process.env.FROM_EMAIL || 'orders@latestsmartclothing.com';
const FROM_NAME = process.env.FROM_NAME || 'Latest Smart';
const REPLY_TO = process.env.REPLY_TO_EMAIL || STORE_INBOX;

/**
 * Sends email through the Brevo transactional API as "Latest Smart <orders@latestsmartclothing.com>".
 * Customer replies go to the store inbox. Without BREVO_API_KEY the email is only logged.
 */
const sendEmail = async (options) => {
   const brevoApiKey = process.env.BREVO_API_KEY;

   if (brevoApiKey) {
      try {
         const response = await axios.post('https://api.brevo.com/v3/smtp/email', {
            sender: { name: FROM_NAME, email: FROM_EMAIL },
            to: [{ email: options.email }],
            replyTo: { email: REPLY_TO, name: FROM_NAME },
            subject: options.subject,
            htmlContent: options.html
         }, {
            headers: {
               'api-key': brevoApiKey,
               accept: 'application/json',
               'content-type': 'application/json'
            },
            timeout: 15000
         });
         console.log(`[EMAIL] Sent via Brevo: ${response.data?.messageId} -> ${options.email}`);
         return response.data;
      } catch (err) {
         const errorMsg = err.response?.data?.message || err.message;
         console.error(`[EMAIL] Brevo rejected request: ${errorMsg}`);
         if (/sender|domain|valid/i.test(errorMsg)) {
            console.warn(`[EMAIL] Authenticate latestsmartclothing.com (or verify ${FROM_EMAIL}) under Brevo > Senders, Domains & Dedicated IPs.`);
         }
      }
   } else {
      console.warn('[EMAIL] BREVO_API_KEY is not set; email was not sent.');
   }

   console.log(`[EMAIL NOT SENT] To: ${options.email} | Subject: ${options.subject}`);
   return { mock: true, messageId: 'mock-id' };
};

module.exports = sendEmail;
module.exports.STORE_INBOX = STORE_INBOX;
