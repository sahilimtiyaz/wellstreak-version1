#!/usr/bin/env node
import crypto from "node:crypto";

const baseUrl = process.env.TEST_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const appSecret = process.env.META_APP_SECRET || process.env.FACEBOOK_APP_SECRET || "";

if (!appSecret) {
  console.error("Missing META_APP_SECRET or FACEBOOK_APP_SECRET.");
  process.exit(1);
}

const phoneNumberId = process.env.TEST_META_PHONE_NUMBER_ID || "1234567890";
const from = process.env.TEST_META_FROM || "919999999999";
const text = process.env.TEST_META_MESSAGE || "Hello from webhook test";
const eventId = process.env.TEST_META_EVENT_ID || `wamid.${Date.now()}`;
const wabaId = process.env.TEST_META_WABA_ID || "123456789012345";

const payload = {
  object: "whatsapp_business_account",
  entry: [
    {
      id: wabaId,
      changes: [
        {
          field: "messages",
          value: {
            messaging_product: "whatsapp",
            metadata: {
              phone_number_id: phoneNumberId,
            },
            messages: [
              {
                from,
                id: eventId,
                timestamp: `${Math.floor(Date.now() / 1000)}`,
                text: { body: text },
                type: "text",
              },
            ],
          },
        },
      ],
    },
  ],
};

const raw = JSON.stringify(payload);
const signature = `sha256=${crypto.createHmac("sha256", appSecret).update(raw).digest("hex")}`;

const response = await fetch(`${baseUrl}/api/meta/webhook`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-hub-signature-256": signature,
  },
  body: raw,
});

const body = await response.text();
console.log(`Status: ${response.status}`);
console.log(body);
