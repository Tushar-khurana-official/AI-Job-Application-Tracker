const twilio = require('twilio');

let client = null;
function getClient() {
  if (!client) {
    client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }
  return client;
}

/**
 * Sends a nudge message via SMS. To send via WhatsApp instead, prefix both
 * `from` and `to` with "whatsapp:" (and use a WhatsApp-enabled Twilio sender).
 */
async function sendNudge(toPhoneNumber, message) {
  const c = getClient();
  return c.messages.create({
    body: message,
    from: process.env.TWILIO_FROM_NUMBER,
    to: toPhoneNumber,
  });
}

module.exports = { sendNudge };
